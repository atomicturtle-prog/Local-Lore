import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, MapPin } from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import { COLORS, FONTS, SHADOWS, RADII } from "@/lib/theme";
import { api, asApiError } from "@/lib/api/api";
import { useLoadingStage, useIsOffline, useBackendWakeUp } from "@/lib/useConnectionState";
import { ErrorState, OfflineBanner } from "@/components/DataStateView";
import { type LoreEntry } from "@/types";

const LOADING_PHRASES = [
  "Unearthing hidden stories…",
  "Consulting the local archives…",
  "Weaving together the lore…",
  "Listening to the whispers of the past…",
  "Tracing the legend's trail…",
];

const TYPE_COLORS: Record<LoreEntry["type"], string> = {
  "Local Legend": "#8B5E2A",
  "Hidden History": "#8B6914",
  "Urban Myth": "#7B4F8A",
  "Fictional World": "#2A1E4A",
};

async function fetchLoreEntries(location: string): Promise<LoreEntry[]> {
  // Goes through the shared client so timeouts, offline detection and the
  // { data } envelope are handled the same way as every other screen.
  const entries = await api.post<LoreEntry[]>("/api/lore", { location });
  return Array.isArray(entries) ? entries : [];
}

/**
 * The AI sometimes prefixes the payoff with its own "Why this is cool:" label,
 * which would render twice next to the label in the card.
 */
function stripPayoffPrefix(payoff: string): string {
  return payoff.replace(/^\s*why\s+this\s+is\s+\w+\s*:\s*/i, "").trim();
}

function LoreCard({ entry, index }: { entry: LoreEntry; index: number }) {
  const typeColor = TYPE_COLORS[entry.type] ?? COLORS.accentBrown;

  return (
    <Animated.View
      entering={FadeInDown.duration(500).delay(index * 80)}
      testID={`lore-card-${index}`}
      style={[
        {
          backgroundColor: COLORS.card,
          borderRadius: RADII.lg,
          marginHorizontal: 20,
          marginBottom: 16,
          overflow: "hidden",
        },
        SHADOWS.cardMd,
      ]}
    >
      {/* Type badge */}
      <View
        style={{
          backgroundColor: typeColor,
          paddingHorizontal: 14,
          paddingVertical: 7,
          alignSelf: "flex-start",
          borderBottomRightRadius: RADII.md,
        }}
      >
        <Text
          style={{
            fontSize: 10,
            fontWeight: "700",
            color: "#FAF6EE",
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          {entry.type}
        </Text>
      </View>

      <View style={{ padding: 18 }}>
        {/* Title */}
        <Text
          style={{
            fontFamily: FONTS.serif,
            fontSize: 20,
            color: COLORS.textPrimary,
            lineHeight: 26,
            marginBottom: 6,
          }}
        >
          {entry.title}
        </Text>

        {/* Location */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 14 }}>
          <MapPin size={12} color={COLORS.textMuted} />
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: COLORS.textMuted,
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            {entry.location}
          </Text>
        </View>

        {/* Separator */}
        <View
          style={{
            height: 1,
            backgroundColor: COLORS.border,
            marginBottom: 14,
          }}
        />

        {/* Hook */}
        <Text
          style={{
            fontFamily: FONTS.serifItalic,
            fontSize: 15,
            color: COLORS.textSecondary,
            lineHeight: 22,
            marginBottom: 10,
          }}
        >
          {entry.story.hook}
        </Text>

        {/* Lore */}
        <Text
          style={{
            fontSize: 14,
            color: COLORS.textPrimary,
            lineHeight: 21,
            marginTop: 2,
            marginBottom: 12,
          }}
        >
          {entry.story.lore}
        </Text>

        {/* Payoff */}
        <Text
          style={{
            fontSize: 13,
            color: COLORS.textSecondary,
            lineHeight: 19,
            fontStyle: "italic",
          }}
        >
          <Text
            style={{
              fontStyle: "normal",
              fontWeight: "700",
              color: COLORS.accentGold,
            }}
          >
            {"Why this is interesting: "}
          </Text>
          {stripPayoffPrefix(entry.story.payoff)}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function LoreScreen() {
  const { location } = useLocalSearchParams<{ location: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [loadingPhraseIndex, setLoadingPhraseIndex] = useState<number>(0);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["lore", location],
    queryFn: () => fetchLoreEntries(location ?? ""),
    enabled: !!location,
    retry: false,
  });

  const stage = useLoadingStage(isLoading);
  const isOffline = useIsOffline();
  const { wake, isWaking } = useBackendWakeUp();

  const handleRetry = useCallback(() => {
    // If the server is asleep, poll /health first so the retry lands on a warm
    // instance instead of failing again on the same cold start.
    void wake(() => {
      void refetch();
    }).then((awake) => {
      if (!awake) void refetch();
    });
  }, [wake, refetch]);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setLoadingPhraseIndex((prev) => (prev + 1) % LOADING_PHRASES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const entries = data ?? [];
  const isEmpty = !isLoading && !isError && entries.length === 0;

  return (
    <View testID="lore-screen" style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <LinearGradient
          colors={["#EDE0C4", "#F4ECD8"]}
          style={{
            paddingTop: insets.top + 12,
            paddingBottom: 24,
            paddingHorizontal: 20,
          }}
        >
          {/* Back button */}
          <Pressable
            testID="lore-back-button"
            onPress={handleBack}
            hitSlop={12}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              marginBottom: 20,
              alignSelf: "flex-start",
            }}
          >
            <ArrowLeft size={20} color={COLORS.accentBrown} />
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: COLORS.accentBrown,
              }}
            >
              Back
            </Text>
          </Pressable>

          {/* Title */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 10 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderDark }} />
          </View>

          <Text
            style={{
              fontFamily: FONTS.serif,
              fontSize: 34,
              color: COLORS.textPrimary,
              textAlign: "center",
              letterSpacing: 1.5,
              lineHeight: 40,
            }}
          >
            Local Lore
          </Text>

          {/* Subtitle / location */}
          <Text
            testID="lore-location-subtitle"
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: COLORS.accentGold,
              textAlign: "center",
              letterSpacing: 3,
              textTransform: "uppercase",
              marginTop: 6,
            }}
          >
            {location ?? ""}
          </Text>

          <View style={{ height: 1, backgroundColor: COLORS.border, marginTop: 16 }} />
        </LinearGradient>

        {isOffline ? <OfflineBanner /> : null}

        {/* Loading state */}
        {isLoading ? (
          <View
            testID="lore-loading"
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingTop: 80,
              paddingBottom: 40,
            }}
          >
            <ActivityIndicator size="large" color={COLORS.accentBrown} />
            <Text
              style={{
                fontFamily: FONTS.serifItalic,
                fontSize: 15,
                color: COLORS.textMuted,
                marginTop: 20,
                textAlign: "center",
                paddingHorizontal: 40,
                lineHeight: 22,
              }}
            >
              {LOADING_PHRASES[loadingPhraseIndex]}
            </Text>
            {stage === "waking" || stage === "stillWorking" ? (
              <Text
                testID="lore-waking-notice"
                style={{
                  fontSize: 12,
                  color: COLORS.textMuted,
                  marginTop: 18,
                  textAlign: "center",
                  paddingHorizontal: 44,
                  lineHeight: 19,
                }}
              >
                {stage === "waking"
                  ? "The story server is waking up — this can take up to a minute the first time."
                  : "Still working. Writing takes a moment longer than reading."}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Error state — always offers a way forward */}
        {isError && !isLoading ? (
          <View style={{ minHeight: 380 }}>
            <ErrorState
              testID="lore-error-state"
              error={asApiError(error)}
              offline={isOffline}
              onRetry={handleRetry}
              isRetrying={isWaking}
              secondaryLabel="Go Back"
              onSecondary={handleBack}
              fallbackTitle="Something Went Wrong"
              fallbackBody="Couldn't uncover any stories right now. Please try again."
            />
          </View>
        ) : null}

        {/* Empty state */}
        {isEmpty && !isLoading ? (
          <View
            testID="lore-empty-state"
            style={{
              alignItems: "center",
              justifyContent: "center",
              paddingTop: 80,
              paddingHorizontal: 40,
            }}
          >
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 20,
                color: COLORS.textPrimary,
                textAlign: "center",
                marginBottom: 12,
              }}
            >
              No Stories Found
            </Text>
            <Text
              style={{
                fontFamily: FONTS.serifItalic,
                fontSize: 15,
                color: COLORS.textMuted,
                textAlign: "center",
                lineHeight: 22,
              }}
            >
              Couldn&apos;t uncover any stories for this location. Try another city.
            </Text>
          </View>
        ) : null}

        {/* Lore cards */}
        {!isLoading && !isError && entries.length > 0 ? (
          <View testID="lore-entries-list" style={{ paddingTop: 24 }}>
            {entries.map((entry, index) => (
              <LoreCard key={`${entry.title}-${index}`} entry={entry} index={index} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
