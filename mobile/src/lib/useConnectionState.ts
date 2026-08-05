/**
 * Connection + backend-wake-up state for data-loading screens.
 *
 * Local Lore's backend is designed to run on a free host that sleeps when idle,
 * so "slow" is a normal state, not an error. These hooks give screens enough
 * information to say something honest while waiting — "waking the server up",
 * "still working", "you're offline" — instead of spinning silently.
 */
import { useEffect, useRef, useState } from "react";
import * as Network from "expo-network";
import { pingBackend } from "@/lib/api/api";

/** After this long, a pending request is very likely a cold start. */
const WAKING_AFTER_MS = 6_000;
/** After this long, reassure the user we're still going. */
const STILL_WORKING_AFTER_MS = 25_000;

export type LoadingStage = "idle" | "loading" | "waking" | "stillWorking";

/**
 * Tracks how long a load has been running and escalates the message.
 * Pass the query's `isLoading`/`isFetching` flag.
 */
export function useLoadingStage(isLoading: boolean): LoadingStage {
  const [stage, setStage] = useState<LoadingStage>(isLoading ? "loading" : "idle");

  useEffect(() => {
    if (!isLoading) {
      setStage("idle");
      return;
    }
    setStage("loading");
    const wakingTimer = setTimeout(() => setStage("waking"), WAKING_AFTER_MS);
    const stillTimer = setTimeout(
      () => setStage("stillWorking"),
      STILL_WORKING_AFTER_MS
    );
    return () => {
      clearTimeout(wakingTimer);
      clearTimeout(stillTimer);
    };
  }, [isLoading]);

  return stage;
}

/** Live online/offline flag. Defaults to online so we never block on an unknown. */
export function useIsOffline(): boolean {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const apply = (state: Network.NetworkState) => {
      if (cancelled) return;
      const unreachable =
        state.isInternetReachable === false || state.isConnected === false;
      setOffline(unreachable);
    };

    Network.getNetworkStateAsync().then(apply).catch(() => {});

    const sub = Network.addNetworkStateListener(apply);
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return offline;
}

/**
 * Wakes a sleeping backend by polling /health, then invokes `onAwake`.
 * Call this from an error state so "server was asleep" self-heals with one tap.
 */
export function useBackendWakeUp() {
  const [isWaking, setIsWaking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  /** Polls /health up to `maxAttempts` times. Resolves true once the server answers. */
  const wake = async (
    onAwake?: () => void,
    maxAttempts = 8
  ): Promise<boolean> => {
    setIsWaking(true);
    try {
      for (let i = 1; i <= maxAttempts; i++) {
        if (cancelledRef.current) return false;
        setAttempt(i);
        if (await pingBackend()) {
          onAwake?.();
          return true;
        }
        // Brief pause between probes; a Render cold start is ~30–60s total.
        await new Promise((r) => setTimeout(r, 3_000));
      }
      return false;
    } finally {
      if (!cancelledRef.current) {
        setIsWaking(false);
        setAttempt(0);
      }
    }
  };

  return { wake, isWaking, attempt };
}
