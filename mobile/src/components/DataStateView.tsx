/**
 * Shared loading / offline / timeout / error presentation for data screens.
 *
 * The backend is built to run on a free host that sleeps when idle, so a slow
 * first request is expected rather than exceptional. This component keeps the
 * user informed through that wait and always offers a way forward, so the app
 * never just sits there looking frozen.
 */
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { CloudOff, RefreshCw, WifiOff, Clock } from "lucide-react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { COLORS, FONTS, SHADOWS, RADII } from "@/lib/theme";
import { type ApiError } from "@/lib/api/api";
import { type LoadingStage } from "@/lib/useConnectionState";

type Variant = "light" | "dark";

const PALETTE = {
  light: {
    title: COLORS.textPrimary,
    body: COLORS.textMuted,
    faint: COLORS.textFaint,
    spinner: COLORS.accentBrown,
    buttonBg: COLORS.accentBrown,
    buttonText: "#FAF6EE",
    icon: COLORS.accentBrown,
  },
  dark: {
    title: "#F0E8FF",
    body: "#9B7BCE",
    faint: "#6B5A8A",
    spinner: "#C9A227",
    buttonBg: "#2A1E4A",
    buttonText: "#C9A227",
    icon: "#C9A227",
  },
} as const;

const STAGE_COPY: Record<Exclude<LoadingStage, "idle">, string | null> = {
  loading: null,
  waking:
    "The story server is waking up — free hosting sleeps when idle. This can take up to a minute.",
  stillWorking: "Still working. Searching more archives than usual for this spot…",
};

export function LoadingState({
  title,
  detail,
  stage = "loading",
  variant = "light",
  testID = "loading-indicator",
}: {
  title: string;
  /** Screen-specific line shown while the request is still young. */
  detail?: string | null;
  stage?: LoadingStage;
  variant?: Variant;
  testID?: string;
}) {
  const c = PALETTE[variant];
  const stageNote = stage === "idle" ? null : STAGE_COPY[stage];
  const isSlow = stage === "waking" || stage === "stillWorking";

  return (
    <View
      testID={testID}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 40,
        gap: 22,
      }}
    >
      <ActivityIndicator color={c.spinner} size="large" />
      <View style={{ alignItems: "center", gap: 8 }}>
        <Text
          style={{
            fontFamily: FONTS.serif,
            fontSize: 22,
            color: c.title,
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        {detail ? (
          <Text
            style={{
              fontSize: 13,
              color: c.body,
              textAlign: "center",
              lineHeight: 22,
              fontStyle: "italic",
            }}
          >
            {detail}
          </Text>
        ) : null}
        {isSlow && stageNote ? (
          <Animated.View
            entering={FadeIn.duration(400)}
            testID="backend-waking-notice"
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: 8,
              marginTop: 10,
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderRadius: RADII.md,
              backgroundColor:
                variant === "dark" ? "#1A0F2E" : COLORS.bgDark,
              borderWidth: 1,
              borderColor: variant === "dark" ? "#C9A22740" : COLORS.border,
            }}
          >
            <Clock size={14} color={c.icon} style={{ marginTop: 1 }} />
            <Text
              style={{
                flex: 1,
                fontSize: 12,
                color: c.body,
                lineHeight: 18,
              }}
            >
              {stageNote}
            </Text>
          </Animated.View>
        ) : (
          <Text
            style={{
              fontSize: 11,
              color: c.faint,
              textAlign: "center",
              marginTop: 4,
            }}
          >
            First-time searches may take up to 30 seconds
          </Text>
        )}
      </View>
    </View>
  );
}

/** Copy for each failure mode: what happened, and what to do about it. */
function describe(
  error: ApiError | null,
  offline: boolean,
  timedOut: boolean,
  fallbackTitle: string,
  fallbackBody: string
): { title: string; body: string; Icon: typeof CloudOff; canRetry: boolean } {
  if (offline || error?.kind === "offline") {
    return {
      title: "You're offline",
      body: "Check your connection and try again. Your saved stories are still available on this device.",
      Icon: WifiOff,
      canRetry: true,
    };
  }
  if (timedOut || error?.kind === "timeout") {
    return {
      title: "This is taking too long",
      body: "The server may be starting up after being idle. Give it another try — the second attempt is usually much faster.",
      Icon: Clock,
      canRetry: true,
    };
  }
  if (error?.kind === "unreachable") {
    return {
      title: "Can't reach the server",
      body: "The story server may be asleep. Tap below and we'll wake it up and retry.",
      Icon: CloudOff,
      canRetry: true,
    };
  }
  if (error?.kind === "http" && (error.status ?? 0) >= 500) {
    return {
      title: "The server hit a problem",
      body: error.message,
      Icon: CloudOff,
      canRetry: true,
    };
  }
  // 4xx — a genuine "not found" / bad input. Retrying won't help.
  return {
    title: fallbackTitle,
    body: error?.message ?? fallbackBody,
    Icon: CloudOff,
    canRetry: false,
  };
}

export function ErrorState({
  error,
  offline = false,
  timedOut = false,
  onRetry,
  isRetrying = false,
  retryLabel = "Try Again",
  secondaryLabel,
  onSecondary,
  fallbackTitle = "Something went wrong",
  fallbackBody = "Please try again.",
  variant = "light",
  testID = "error-state",
}: {
  error: ApiError | null;
  offline?: boolean;
  timedOut?: boolean;
  onRetry?: () => void;
  isRetrying?: boolean;
  retryLabel?: string;
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Used for non-retryable 4xx cases, e.g. "Location not found". */
  fallbackTitle?: string;
  fallbackBody?: string;
  variant?: Variant;
  testID?: string;
}) {
  const c = PALETTE[variant];
  const { title, body, Icon, canRetry } = describe(
    error,
    offline,
    timedOut,
    fallbackTitle,
    fallbackBody
  );
  const showRetry = canRetry && !!onRetry;

  return (
    <View
      testID={testID}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 40,
        gap: 14,
      }}
    >
      <Icon size={40} color={c.icon} />
      <Text
        style={{
          fontFamily: FONTS.serif,
          fontSize: 22,
          color: c.title,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: c.body,
          textAlign: "center",
          lineHeight: 21,
        }}
      >
        {body}
      </Text>

      {showRetry ? (
        <Pressable
          testID="retry-button"
          onPress={onRetry}
          disabled={isRetrying}
          style={[
            {
              marginTop: 10,
              flexDirection: "row",
              alignItems: "center",
              gap: 9,
              paddingHorizontal: 26,
              paddingVertical: 13,
              backgroundColor: c.buttonBg,
              borderRadius: RADII.lg,
              opacity: isRetrying ? 0.6 : 1,
            },
            SHADOWS.button,
          ]}
        >
          {isRetrying ? (
            <ActivityIndicator size="small" color={c.buttonText} />
          ) : (
            <RefreshCw size={15} color={c.buttonText} />
          )}
          <Text style={{ color: c.buttonText, fontWeight: "700", fontSize: 14 }}>
            {isRetrying ? "Reconnecting…" : retryLabel}
          </Text>
        </Pressable>
      ) : null}

      {onSecondary && secondaryLabel ? (
        <Pressable
          testID="error-secondary-action"
          onPress={onSecondary}
          style={{ marginTop: showRetry ? 4 : 10, paddingVertical: 10, paddingHorizontal: 20 }}
        >
          <Text
            style={{
              color: c.body,
              fontWeight: "600",
              fontSize: 13,
              textDecorationLine: "underline",
            }}
          >
            {secondaryLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Slim always-visible banner for when the device drops offline mid-session. */
export function OfflineBanner({ variant = "light" }: { variant?: Variant }) {
  const c = PALETTE[variant];
  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      testID="offline-banner"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 9,
        backgroundColor: variant === "dark" ? "#1A0F2E" : COLORS.bgDark,
        borderBottomWidth: 1,
        borderBottomColor: variant === "dark" ? "#C9A22740" : COLORS.border,
      }}
    >
      <WifiOff size={13} color={c.icon} />
      <Text style={{ flex: 1, fontSize: 12, color: c.body, fontWeight: "600" }}>
        You&apos;re offline — showing what&apos;s saved on this device
      </Text>
    </Animated.View>
  );
}
