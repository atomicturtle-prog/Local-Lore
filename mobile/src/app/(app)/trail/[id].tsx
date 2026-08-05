import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  MapPin,
  ChevronRight,
} from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import { api, asApiError } from "@/lib/api/api";
import {
  useLoadingStage,
  useIsOffline,
  useBackendWakeUp,
} from "@/lib/useConnectionState";
import { LoadingState, ErrorState } from "@/components/DataStateView";
import { type StoryTrail } from "@/types";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, FONTS, SHADOWS, RADII, CATEGORY_COLORS_EDITORIAL } from "@/lib/theme";

export default function TrailDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { data: trail, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["trail", id],
    queryFn: () => api.get<StoryTrail>(`/api/trails/${id}`),
    enabled: !!id,
    retry: false,
  });

  const stage = useLoadingStage(isLoading);
  const isOffline = useIsOffline();
  const { wake, isWaking } = useBackendWakeUp();

  const handleRetry = () => {
    void wake(() => {
      void refetch();
    }).then((awake) => {
      if (!awake) void refetch();
    });
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
        <LoadingState
          testID="trail-loading"
          title="Opening the trail…"
          stage={stage}
        />
      </View>
    );
  }

  // A failed request and a genuinely missing trail need different messages —
  // the old code showed a spinner forever for both.
  if (isError || !trail) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
        <ErrorState
          testID="trail-error-state"
          error={asApiError(error)}
          offline={isOffline}
          onRetry={handleRetry}
          isRetrying={isWaking}
          secondaryLabel="Go Back"
          onSecondary={() => router.back()}
          fallbackTitle="Trail not found"
          fallbackBody="This trail isn't available. Try another from the home screen."
        />
      </View>
    );
  }

  const trailAccent = trail.color || COLORS.accentBrown;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Header — rich gradient with title */}
        <LinearGradient
          colors={[trailAccent, `${trailAccent}CC`, COLORS.bgDark]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={{
            paddingTop: insets.top + 10,
            paddingHorizontal: 22,
            paddingBottom: 36,
          }}
        >
          {/* Semi-transparent texture overlay */}
          <View
            style={{
              position: "absolute",
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: "rgba(0,0,0,0.15)",
            }}
          />

          {/* Back button */}
          <Pressable
            testID="trail-back-button"
            onPress={() => router.back()}
            style={{
              width: 38,
              height: 38,
              borderRadius: RADII.md,
              backgroundColor: "rgba(250,246,238,0.2)",
              borderWidth: 1,
              borderColor: "rgba(250,246,238,0.3)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 28,
            }}
          >
            <ArrowLeft size={18} color="#FAF6EE" />
          </Pressable>

          {/* Icon */}
          <Text style={{ fontSize: 38, marginBottom: 14 }}>
            {trail.icon || "📖"}
          </Text>

          {/* Trail title — serif */}
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontSize: 30,
              color: "#FAF6EE",
              lineHeight: 38,
              marginBottom: 10,
            }}
          >
            {trail.title}
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: "rgba(250,246,238,0.85)",
              lineHeight: 22,
              fontStyle: "italic",
            }}
          >
            {trail.description}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              marginTop: 14,
            }}
          >
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: RADII.pill,
                backgroundColor: "rgba(250,246,238,0.2)",
                borderWidth: 1,
                borderColor: "rgba(250,246,238,0.3)",
              }}
            >
              <Text style={{ fontSize: 12, color: "#FAF6EE", fontWeight: "600", letterSpacing: 0.5 }}>
                {trail.items.length} {trail.items.length === 1 ? "story" : "stories"}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Section label */}
        <View style={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 12 }}>
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              color: COLORS.textMuted,
              letterSpacing: 2.5,
              textTransform: "uppercase",
            }}
          >
            Stories in this trail
          </Text>
        </View>

        {/* Story List */}
        <View style={{ paddingHorizontal: 20 }}>
          {trail.items
            .sort((a, b) => a.order - b.order)
            .map((item, index) => {
              const catColor = CATEGORY_COLORS_EDITORIAL[item.story.category] || COLORS.textMuted;
              const categoryLabel = item.story.category.replace(/_/g, " ");

              return (
                <Animated.View
                  key={item.id}
                  entering={FadeInDown.duration(400).delay(index * 80)}
                >
                  <Pressable
                    testID={`trail-story-${item.story.id}`}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({
                        pathname: "/story/[id]",
                        params: { id: item.story.id },
                      });
                    }}
                    style={[
                      {
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: COLORS.card,
                        borderRadius: RADII.xl,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: COLORS.border,
                      },
                      SHADOWS.card,
                    ]}
                  >
                    {/* Order badge */}
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        backgroundColor: `${trailAccent}20`,
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 14,
                        borderWidth: 1,
                        borderColor: `${trailAccent}40`,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: FONTS.serif,
                          fontSize: 16,
                          color: trailAccent,
                        }}
                      >
                        {index + 1}
                      </Text>
                    </View>

                    {/* Content */}
                    <View style={{ flex: 1 }}>
                      {/* Category pill */}
                      <View
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 3,
                          borderRadius: RADII.pill,
                          backgroundColor: catColor,
                          alignSelf: "flex-start",
                          marginBottom: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 9,
                            fontWeight: "700",
                            color: "#FAF6EE",
                            textTransform: "uppercase",
                            letterSpacing: 0.8,
                          }}
                        >
                          {categoryLabel}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontFamily: FONTS.serif,
                          fontSize: 16,
                          color: COLORS.textPrimary,
                          lineHeight: 22,
                          marginBottom: 5,
                        }}
                        numberOfLines={2}
                      >
                        {item.story.title}
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <MapPin size={11} color={COLORS.textFaint} />
                        <Text
                          style={{
                            fontSize: 11,
                            color: COLORS.textMuted,
                            marginLeft: 4,
                          }}
                          numberOfLines={1}
                        >
                          {item.story.placeName}
                        </Text>
                      </View>
                    </View>

                    <ChevronRight size={16} color={COLORS.textFaint} />
                  </Pressable>
                </Animated.View>
              );
            })}
        </View>
      </ScrollView>
    </View>
  );
}
