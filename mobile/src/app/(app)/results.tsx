import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  MapPin,
  Quote,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, asApiError } from "@/lib/api/api";
import {
  useLoadingStage,
  useIsOffline,
  useBackendWakeUp,
} from "@/lib/useConnectionState";
import { ErrorState, OfflineBanner } from "@/components/DataStateView";
import { getSavedStories, toggleSavedStory } from "@/lib/localSavedStories";
import { addSearchHistoryItem } from "@/lib/localSearchHistory";
import {
  type SearchResult,
  type Story,
  type FictionalSearchResult,
} from "@/types";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { COLORS, FONTS, SHADOWS, RADII, CATEGORY_COLORS_EDITORIAL } from "@/lib/theme";
import { LinearGradient } from "expo-linear-gradient";
import { FictionalResultCard } from "@/components/FictionalResultCard";

type SortOption = "relevance" | "distance" | "popularity";

const CLIENT_TIMEOUT_MS = 90000; // 90s — show error if backend never responds

const LOADING_PHASES = [
  "Searching the archives…",
  "Scanning local records…",
  "Generating story narratives…",
  "Weaving together the lore…",
  "Almost there…",
];

const FICTIONAL_LOADING_PHASES = [
  "Consulting the ancient texts…",
  "Searching the mythic archives…",
  "Weaving together the legends…",
  "Almost there…",
];

// Maps sourceName to a short human label
const SOURCE_LABELS: Record<string, string> = {
  "Wikipedia": "Wikipedia",
  "Google Books": "Google Books",
  "Open Library": "Open Library",
  "Library of Congress": "Library of Congress",
  "Chronicling America": "Chronicling America",
  "DBpedia": "DBpedia",
};

function categoryDisplayLabel(cat: string): string {
  const labels: Record<string, string> = {
    all: "All",
    history: "History",
    folklore: "Folklore",
    true_crime: "True Crime",
    fiction: "Fiction",
    nonfiction: "Nonfiction",
    memoir: "Memoir",
    local_legends: "Local Legends",
  };
  return labels[cat] || cat.replace(/_/g, " ");
}

function StoryCard({
  story,
  isSaved,
  onPress,
  onToggleSave,
  index,
}: {
  story: Story;
  isSaved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
  index: number;
}) {
  const catColor = (story.category ? CATEGORY_COLORS_EDITORIAL[story.category] : undefined) || COLORS.textMuted;
  const categoryLabel = categoryDisplayLabel(story.category);
  const sourceLabel = (story.sourceName ? SOURCE_LABELS[story.sourceName] : undefined) ?? story.sourceName;

  // Truncate summary more generously so it reads like a story
  const summaryPreview = story.summary
    ? story.summary.length > 240
      ? story.summary.substring(0, 237) + "…"
      : story.summary
    : null;

  // whyMatches as a pull-quote if available and different from summary
  const hasWhy = story.whyMatches &&
    story.whyMatches.length > 20 &&
    story.whyMatches !== story.summary;

  return (
    <Animated.View entering={FadeInDown.duration(400).delay(index * 60)}>
      <Pressable
        testID={`story-card-${story.id}`}
        onPress={onPress}
        style={[
          {
            backgroundColor: COLORS.card,
            borderRadius: RADII.xl,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: COLORS.border,
            overflow: "hidden",
          },
          SHADOWS.cardMd,
        ]}
      >
        {/* Hero Image */}
        {story.imageUrl ? (
          <View style={{ height: 180, backgroundColor: COLORS.bgDark }}>
            <Image
              source={{ uri: story.imageUrl }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", "rgba(30,18,8,0.65)"]}
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: 100,
              }}
            />
            {/* Category pill */}
            <View
              style={{
                position: "absolute",
                top: 12,
                left: 12,
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: RADII.pill,
                backgroundColor: catColor,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color: "#FAF6EE",
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                {categoryLabel}
              </Text>
            </View>
            {/* Save button */}
            <Pressable
              testID={`save-button-${story.id}`}
              onPress={(e) => { e.stopPropagation(); onToggleSave(); }}
              hitSlop={12}
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "rgba(250,246,238,0.92)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isSaved ? (
                <BookmarkCheck size={18} color={COLORS.accentBrown} fill={COLORS.accentBrown} />
              ) : (
                <Bookmark size={18} color={COLORS.textSecondary} />
              )}
            </Pressable>
            {/* Distance badge on image */}
            {story.distance != null ? (
              <View
                style={{
                  position: "absolute",
                  bottom: 12,
                  right: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: RADII.pill,
                  backgroundColor: "rgba(30,18,8,0.72)",
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#FAF6EE" }}>
                  {story.distance > 50
                    ? `${Math.round(story.distance)} mi`
                    : story.distance < 0.1
                    ? "< 0.1 mi"
                    : `${story.distance.toFixed(1)} mi`}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          /* No image — gradient bar with category + save */
          <LinearGradient
            colors={[`${catColor}30`, `${catColor}08`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              paddingHorizontal: 16,
              paddingTop: 14,
              paddingBottom: 12,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: RADII.pill,
                backgroundColor: catColor,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color: "#FAF6EE",
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                {categoryLabel}
              </Text>
            </View>
            <Pressable
              testID={`save-button-${story.id}`}
              onPress={(e) => { e.stopPropagation(); onToggleSave(); }}
              hitSlop={12}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "rgba(250,246,238,0.9)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isSaved ? (
                <BookmarkCheck size={18} color={COLORS.accentBrown} fill={COLORS.accentBrown} />
              ) : (
                <Bookmark size={18} color={COLORS.textSecondary} />
              )}
            </Pressable>
          </LinearGradient>
        )}

        {/* Card body */}
        <View style={{ padding: 18 }}>
          {/* Title — story headline */}
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontSize: 20,
              color: COLORS.textPrimary,
              lineHeight: 27,
              marginBottom: story.author ? 4 : 10,
            }}
            numberOfLines={3}
          >
            {story.title}
          </Text>

          {story.author ? (
            <Text
              style={{
                fontSize: 12,
                color: COLORS.textMuted,
                marginBottom: 10,
                fontStyle: "italic",
              }}
            >
              {story.author}{story.yearPublished ? ` · ${story.yearPublished}` : null}
            </Text>
          ) : story.yearPublished ? (
            <Text
              style={{
                fontSize: 12,
                color: COLORS.textMuted,
                marginBottom: 10,
                fontStyle: "italic",
              }}
            >
              {story.yearPublished}
            </Text>
          ) : null}

          {/* Narrative summary — the story itself */}
          {summaryPreview ? (
            <Text
              style={{
                fontSize: 14,
                color: COLORS.textSecondary,
                lineHeight: 22,
                marginBottom: hasWhy ? 12 : 0,
              }}
            >
              {summaryPreview}
            </Text>
          ) : null}

          {/* Why it connects — pull quote style */}
          {hasWhy ? (
            <View
              style={{
                borderLeftWidth: 3,
                borderLeftColor: catColor,
                paddingLeft: 12,
                marginBottom: 2,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: COLORS.textMuted,
                  lineHeight: 18,
                  fontStyle: "italic",
                }}
                numberOfLines={2}
              >
                {story.whyMatches}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Card footer */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 18,
            paddingBottom: 14,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 5 }}>
            <MapPin size={11} color={COLORS.textFaint} />
            <Text
              style={{ fontSize: 11, color: COLORS.textFaint }}
              numberOfLines={1}
            >
              {story.placeName}
            </Text>
          </View>
          {sourceLabel ? (
            <Text style={{ fontSize: 11, color: COLORS.textFaint, fontStyle: "italic" }}>
              via {sourceLabel}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function ResultsScreen() {
  const params = useLocalSearchParams<{
    latitude?: string;
    longitude?: string;
    zipCode?: string;
    query?: string;
    category?: string;
    locationName?: string;
    sort?: string;
    fictionalQuery?: string;
    searchMode?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [sortOption, setSortOption] = useState<SortOption>("relevance");
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isFictional = params.searchMode === "fictional";

  // Derive a readable location title
  const locationTitle = params.locationName
    ? params.locationName
    : params.query
    ? params.query
    : params.zipCode
    ? params.zipCode
    : "Nearby";

  const activeLoadingPhases = isFictional ? FICTIONAL_LOADING_PHASES : LOADING_PHASES;

  // Real-mode search payload
  const searchPayload = useMemo(() => {
    const payload: Record<string, unknown> = {
      category: params.category || "all",
      sort: sortOption,
    };
    if (params.latitude && params.longitude) {
      payload.latitude = parseFloat(params.latitude);
      payload.longitude = parseFloat(params.longitude);
    } else if (params.zipCode) {
      payload.zipCode = params.zipCode;
    } else if (params.query) {
      payload.query = params.query;
    }
    return payload;
  }, [params.latitude, params.longitude, params.zipCode, params.query, params.category, sortOption]);

  // Real mode query
  const realQuery = useQuery({
    queryKey: ["search", searchPayload],
    queryFn: () => api.post<SearchResult>("/api/search", searchPayload),
    retry: false,
    staleTime: 5 * 60 * 1000,
    enabled: !isFictional,
  });

  // Fictional mode query
  const fictionalQuery = useQuery({
    queryKey: ["fictional-search", params.fictionalQuery],
    queryFn: () =>
      api.post<FictionalSearchResult>("/api/fictional/search", {
        query: params.fictionalQuery ?? "",
      }),
    retry: false,
    staleTime: 5 * 60 * 1000,
    enabled: isFictional && !!params.fictionalQuery,
  });

  const { data, isLoading, isError, error, refetch } = isFictional
    ? fictionalQuery
    : realQuery;

  const stage = useLoadingStage(isLoading);
  const isOffline = useIsOffline();
  const { wake, isWaking } = useBackendWakeUp();

  const handleRetry = useCallback(() => {
    setHasTimedOut(false);
    // Wake a sleeping backend first so the retry hits a warm instance.
    void wake(() => {
      void refetch();
    }).then((awake) => {
      if (!awake) void refetch();
    });
  }, [wake, refetch]);

  // Client-side timeout: never spin forever
  useEffect(() => {
    if (!isLoading) {
      setHasTimedOut(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (phaseRef.current) clearInterval(phaseRef.current);
      return;
    }
    setLoadingPhase(0);
    timeoutRef.current = setTimeout(() => setHasTimedOut(true), CLIENT_TIMEOUT_MS);
    // Cycle through loading phases every 15s
    phaseRef.current = setInterval(() => {
      setLoadingPhase(p => Math.min(p + 1, activeLoadingPhases.length - 1));
    }, 15000);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (phaseRef.current) clearInterval(phaseRef.current);
    };
  }, [isLoading, activeLoadingPhases.length]);

  // Real mode: saved stories check
  const realData = isFictional ? null : (data as SearchResult | undefined);
  const fictionalData = isFictional ? (data as FictionalSearchResult | undefined) : null;

  const storyIds = (realData?.results ?? []).map((s) => s.id);

  // Saved state comes from this device, not from a server.
  const { data: savedEntries } = useQuery({
    queryKey: ["saved"],
    queryFn: getSavedStories,
    enabled: !isFictional,
  });

  const savedIds = new Set((savedEntries ?? []).map((entry) => entry.storyId));

  const toggleSave = useMutation({
    mutationFn: async (storyId: string) => {
      const story = (realData?.results ?? []).find((s) => s.id === storyId);
      if (!story) return;
      await toggleSavedStory(story);
    },
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      queryClient.invalidateQueries({ queryKey: ["saved-check"] });
      queryClient.invalidateQueries({ queryKey: ["saved"] });
    },
  });

  const handleToggleSave = (storyId: string) => {
    toggleSave.mutate(storyId);
  };

  // Record the search locally once results come back for a real-place search.
  const recordedSearchRef = useRef<string | null>(null);
  useEffect(() => {
    if (isFictional || !realData?.location) return;

    const historyKey = `${realData.location.latitude}:${realData.location.longitude}:${params.category || "all"}`;
    if (recordedSearchRef.current === historyKey) return;
    recordedSearchRef.current = historyKey;

    addSearchHistoryItem({
      query: realData.location.name || locationTitle,
      latitude: realData.location.latitude,
      longitude: realData.location.longitude,
      radius: realData.searchRadius,
      category: params.category || "all",
      resultCount: realData.results?.length ?? 0,
    })
      .then(() => queryClient.invalidateQueries({ queryKey: ["searches"] }))
      .catch(() => {
        // History is a convenience — never block the results screen on it.
      });
  }, [isFictional, realData, params.category, locationTitle, queryClient]);

  const sortedResults = useMemo(() => {
    return [...(realData?.results ?? [])].sort((a, b) => {
      if (sortOption === "distance") return (a.distance ?? 999) - (b.distance ?? 999);
      if (sortOption === "popularity") return b.popularity - a.popularity;
      return 0; // relevance order preserved from backend
    });
  }, [realData?.results, sortOption]);

  const handleSimilarPress = useCallback((name: string) => {
    Haptics.selectionAsync();
    router.replace({
      pathname: "/results",
      params: {
        fictionalQuery: name,
        searchMode: "fictional",
      },
    });
  }, [router]);

  const handleSurpriseMe = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const place = await api.get<{ id: string; placeName: string } | null>("/api/fictional/random");
      if (place?.placeName) {
        router.replace({
          pathname: "/results",
          params: { fictionalQuery: place.placeName, searchMode: "fictional" },
        });
      }
    } catch {
      // silently ignore
    }
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: isFictional ? "#0A0F1E" : COLORS.bg }}>
      {/* Header */}
      <LinearGradient
        colors={isFictional ? ["#0F1729", "#0A0F1E"] : [COLORS.bgDark, COLORS.bg]}
        style={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 20,
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: isFictional ? "#2A1E4A" : COLORS.border,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable
            testID="results-back-button"
            onPress={() => router.back()}
            style={[
              {
                width: 38,
                height: 38,
                borderRadius: RADII.md,
                backgroundColor: isFictional ? "#1A1035" : COLORS.card,
                borderWidth: 1,
                borderColor: isFictional ? "#3A2860" : COLORS.border,
                alignItems: "center",
                justifyContent: "center",
              },
              SHADOWS.card,
            ]}
          >
            <ArrowLeft size={18} color={isFictional ? "#C8BAD8" : COLORS.textPrimary} />
          </Pressable>
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 21,
                color: isFictional ? "#F0E8FF" : COLORS.textPrimary,
                lineHeight: 27,
              }}
              numberOfLines={1}
            >
              {isFictional
                ? `Lore & Legend: ${params.fictionalQuery ?? ""}`
                : `Stories in ${locationTitle}`}
            </Text>
            <Text
              style={{
                fontSize: 12,
                color: isFictional ? "#9B7BCE" : COLORS.textMuted,
                marginTop: 2,
                fontStyle: "italic",
              }}
            >
              {isLoading
                ? activeLoadingPhases[loadingPhase]
                : (isError || hasTimedOut)
                ? "Could not load"
                : isFictional
                ? `${fictionalData?.results.length ?? 0} ${(fictionalData?.results.length ?? 0) === 1 ? "place" : "places"} found`
                : `${sortedResults.length} ${sortedResults.length === 1 ? "story" : "stories"} found`}
            </Text>
          </View>
        </View>

        {/* Sort chips — only in real mode */}
        {!isFictional ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, marginTop: 12 }}
            style={{ flexGrow: 0 }}
          >
            {(
              [
                { key: "relevance", label: "Best Stories" },
                { key: "distance", label: "Closest First" },
                { key: "popularity", label: "Most Notable" },
              ] as const
            ).map((option) => (
              <Pressable
                key={option.key}
                testID={`sort-${option.key}`}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSortOption(option.key);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: RADII.pill,
                  backgroundColor:
                    sortOption === option.key ? COLORS.accentBrown : COLORS.card,
                  borderWidth: 1,
                  borderColor:
                    sortOption === option.key ? COLORS.accentBrown : COLORS.border,
                  gap: 5,
                }}
              >
                {sortOption === option.key ? (
                  <Sparkles size={11} color="#FAF6EE" />
                ) : null}
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: sortOption === option.key ? "#FAF6EE" : COLORS.textSecondary,
                  }}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </LinearGradient>

      {isOffline ? <OfflineBanner variant={isFictional ? "dark" : "light"} /> : null}

      {/* Expanded Search Banner — only in real mode */}
      {!isFictional && realData?.expandedSearch ? (
        <Animated.View entering={FadeIn.duration(400)}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginHorizontal: 16,
              marginTop: 10,
              paddingHorizontal: 14,
              paddingVertical: 10,
              backgroundColor: COLORS.card,
              borderRadius: RADII.md,
              borderWidth: 1,
              borderColor: COLORS.border,
              gap: 10,
            }}
          >
            <Quote size={14} color={COLORS.accentGold} />
            <Text style={{ color: COLORS.textMuted, fontSize: 12, lineHeight: 18, flex: 1, fontStyle: "italic" }}>
              We expanded the search area to find more stories nearby
            </Text>
          </View>
        </Animated.View>
      ) : null}

      {/* Results content */}
      {isLoading && !hasTimedOut ? (
        <View
          testID="loading-indicator"
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 40,
            gap: 24,
          }}
        >
          <ActivityIndicator color={isFictional ? "#C9A227" : COLORS.accentBrown} size="large" />
          <View style={{ alignItems: "center", gap: 8 }}>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 22,
                color: isFictional ? "#F0E8FF" : COLORS.textPrimary,
                textAlign: "center",
              }}
            >
              {isFictional
                ? `Searching for ${params.fictionalQuery ?? ""}…`
                : `Finding stories for ${locationTitle}`}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: isFictional ? "#9B7BCE" : COLORS.textMuted,
                textAlign: "center",
                lineHeight: 22,
                fontStyle: "italic",
              }}
            >
              {activeLoadingPhases[loadingPhase]}
            </Text>
            {stage === "waking" || stage === "stillWorking" ? (
              <Animated.View
                entering={FadeIn.duration(400)}
                testID="backend-waking-notice"
                style={{
                  marginTop: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 11,
                  borderRadius: RADII.md,
                  backgroundColor: isFictional ? "#1A0F2E" : COLORS.bgDark,
                  borderWidth: 1,
                  borderColor: isFictional ? "#C9A22740" : COLORS.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: isFictional ? "#9B7BCE" : COLORS.textMuted,
                    textAlign: "center",
                    lineHeight: 18,
                  }}
                >
                  {stage === "waking"
                    ? "The story server is waking up — free hosting sleeps when idle. This can take up to a minute."
                    : "Still working. Searching more archives than usual for this spot…"}
                </Text>
              </Animated.View>
            ) : (
              <Text
                style={{
                  fontSize: 11,
                  color: isFictional ? "#6B5A8A" : COLORS.textFaint,
                  textAlign: "center",
                  marginTop: 4,
                }}
              >
                First-time searches may take up to 30 seconds
              </Text>
            )}
          </View>
        </View>
      ) : (isError || hasTimedOut) ? (
        <ErrorState
          error={asApiError(error)}
          offline={isOffline}
          timedOut={hasTimedOut}
          onRetry={handleRetry}
          isRetrying={isWaking}
          retryLabel="Try Again"
          secondaryLabel={isFictional ? "Search Again" : "Try Another City"}
          onSecondary={() => router.back()}
          fallbackTitle={
            isFictional ? "Not found in our archives" : "Location not found"
          }
          fallbackBody={
            isFictional
              ? "We couldn't find this place in our mythic archives. Try another legendary location."
              : "Try a different city name or zip code."
          }
          variant={isFictional ? "dark" : "light"}
        />
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, paddingTop: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Fictional: noMatch banner */}
          {isFictional && fictionalData?.noMatch ? (
            <Animated.View entering={FadeIn.duration(400)}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  backgroundColor: "#1A0F2E",
                  borderRadius: RADII.md,
                  borderWidth: 1,
                  borderColor: "#C9A22740",
                  gap: 10,
                }}
              >
                <Sparkles size={14} color="#C9A227" />
                <Text
                  style={{
                    color: "#C8BAD8",
                    fontSize: 12,
                    lineHeight: 18,
                    flex: 1,
                    fontStyle: "italic",
                  }}
                >
                  {`No exact match for "${fictionalData.query}" — explore these legendary places instead`}
                </Text>
              </View>
            </Animated.View>
          ) : null}

          {/* Fictional results */}
          {isFictional ? (
            <>
              {(fictionalData?.results ?? []).length > 0 ? (
                <Animated.View entering={FadeInDown.duration(300)}>
                  <Text
                    style={{
                      color: "#9B7BCE",
                      fontSize: 10,
                      fontWeight: "700",
                      letterSpacing: 2.5,
                      textTransform: "uppercase",
                      marginBottom: 16,
                    }}
                  >
                    Myths, Legends & Fictional Worlds
                  </Text>
                </Animated.View>
              ) : null}

              {(fictionalData?.results ?? []).map((place, index) => (
                <FictionalResultCard
                  key={place.id}
                  place={place}
                  index={index}
                  onSimilarPress={handleSimilarPress}
                />
              ))}

              {/* Surprise Me button */}
              {(fictionalData?.results ?? []).length > 0 ? (
                <Animated.View entering={FadeInDown.duration(400).delay(200)} style={{ alignItems: "center", paddingVertical: 24 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      color: "#6B5A8A",
                      letterSpacing: 2,
                      textTransform: "uppercase",
                      fontWeight: "700",
                      marginBottom: 14,
                    }}
                  >
                    Looking for something else?
                  </Text>
                  <Pressable
                    testID="surprise-me-button"
                    onPress={handleSurpriseMe}
                    style={[
                      {
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        paddingHorizontal: 28,
                        paddingVertical: 14,
                        borderRadius: RADII.pill,
                        backgroundColor: "#1A0F2E",
                        borderWidth: 1.5,
                        borderColor: "#C9A22755",
                      },
                      SHADOWS.cardMd,
                    ]}
                  >
                    <Sparkles size={16} color="#C9A227" />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "700",
                        color: "#C9A227",
                        letterSpacing: 0.3,
                      }}
                    >
                      Surprise Me
                    </Text>
                  </Pressable>
                  <Text
                    style={{
                      fontSize: 11,
                      color: "#4A3570",
                      marginTop: 10,
                      fontStyle: "italic",
                    }}
                  >
                    Discover a random legendary place
                  </Text>
                </Animated.View>
              ) : null}

              {(fictionalData?.results ?? []).length === 0 ? (
                <View
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 40,
                    paddingVertical: 80,
                    gap: 16,
                  }}
                >
                  <Text style={{ fontSize: 44 }}>✦</Text>
                  <Text
                    style={{
                      fontFamily: FONTS.serif,
                      fontSize: 22,
                      color: "#F0E8FF",
                      textAlign: "center",
                    }}
                  >
                    Place not found in our mythic archives
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: "#9B7BCE",
                      textAlign: "center",
                      lineHeight: 22,
                      fontStyle: "italic",
                    }}
                  >
                    Try searching for another legendary location like Atlantis, Camelot, or El Dorado.
                  </Text>
                  <Pressable
                    onPress={() => router.back()}
                    style={[
                      {
                        marginTop: 4,
                        paddingHorizontal: 24,
                        paddingVertical: 12,
                        backgroundColor: "#2A1E4A",
                        borderRadius: RADII.lg,
                      },
                      SHADOWS.button,
                    ]}
                  >
                    <Text style={{ color: "#C9A227", fontWeight: "700", fontSize: 14 }}>
                      Search Again
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          ) : (
            /* Real mode results */
            <>
              {sortedResults.length > 0 ? (
                <Animated.View entering={FadeInDown.duration(300)}>
                  <Text
                    style={{
                      color: COLORS.textMuted,
                      fontSize: 10,
                      fontWeight: "700",
                      letterSpacing: 2.5,
                      textTransform: "uppercase",
                      marginBottom: 16,
                    }}
                  >
                    Local Stories & Lore
                  </Text>
                </Animated.View>
              ) : null}

              {sortedResults.map((story, index) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  isSaved={savedIds.has(story.id)}
                  index={index}
                  onPress={() =>
                    router.push({
                      pathname: "/story/[id]",
                      params: { id: story.id },
                    })
                  }
                  onToggleSave={() => handleToggleSave(story.id)}
                />
              ))}

              {sortedResults.length === 0 ? (
                <View
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 40,
                    paddingVertical: 80,
                    gap: 16,
                  }}
                >
                  <Text style={{ fontSize: 44 }}>📜</Text>
                  <Text
                    style={{
                      fontFamily: FONTS.serif,
                      fontSize: 22,
                      color: COLORS.textPrimary,
                      textAlign: "center",
                    }}
                  >
                    No stories found
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: COLORS.textMuted,
                      textAlign: "center",
                      lineHeight: 22,
                      fontStyle: "italic",
                    }}
                  >
                    This area doesn't have stories in our collection yet.{"\n"}Try a nearby city or a different story type.
                  </Text>
                  <Pressable
                    onPress={() => router.back()}
                    style={[
                      {
                        marginTop: 4,
                        paddingHorizontal: 24,
                        paddingVertical: 12,
                        backgroundColor: COLORS.accentBrown,
                        borderRadius: RADII.lg,
                      },
                      SHADOWS.button,
                    ]}
                  >
                    <Text style={{ color: "#FAF6EE", fontWeight: "700", fontSize: 14 }}>Search Elsewhere</Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}
