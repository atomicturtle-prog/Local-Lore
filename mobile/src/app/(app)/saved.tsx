import { View, Text, Pressable, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  MapPin,
  Trash2,
  Bookmark,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/api";
import { useSession } from "@/lib/auth/use-session";
import { type SavedStory } from "@/types";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, FONTS, SHADOWS, RADII, CATEGORY_COLORS_EDITORIAL } from "@/lib/theme";

export default function SavedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const { data: session, isLoading: sessionLoading } = useSession();

  const { data: savedStories, isLoading } = useQuery({
    queryKey: ["saved"],
    queryFn: () => api.get<SavedStory[]>("/api/saved"),
    enabled: !!session?.user,
  });

  const removeSave = useMutation({
    mutationFn: async (storyId: string) => {
      await api.delete(`/api/saved/${storyId}`);
    },
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      queryClient.invalidateQueries({ queryKey: ["saved"] });
      queryClient.invalidateQueries({ queryKey: ["saved-check"] });
    },
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["saved"] });
    setRefreshing(false);
  };

  const stories = savedStories ?? [];

  if (sessionLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={COLORS.accentBrown} />
      </View>
    );
  }

  if (!session?.user) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
        {/* Header */}
        <LinearGradient
          colors={[COLORS.bgDark, COLORS.bg]}
          style={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 20 }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
          </View>
          <Text style={{ fontFamily: FONTS.serif, fontSize: 28, color: COLORS.textPrimary }}>
            Your Library
          </Text>
          <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 3, fontStyle: "italic" }}>
            Stories you've collected
          </Text>
        </LinearGradient>

        {/* Guest upsell */}
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 20 }}>
          <View
            style={[
              {
                width: 76,
                height: 76,
                borderRadius: 24,
                backgroundColor: `${COLORS.accentBrown}15`,
                borderWidth: 1,
                borderColor: `${COLORS.accentBrown}30`,
                alignItems: "center",
                justifyContent: "center",
              },
              SHADOWS.card,
            ]}
          >
            <Bookmark size={34} color={COLORS.accentBrown} />
          </View>
          <View style={{ alignItems: "center", gap: 10 }}>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 22,
                color: COLORS.textPrimary,
                textAlign: "center",
              }}
            >
              Build Your Library
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: COLORS.textMuted,
                textAlign: "center",
                lineHeight: 22,
                fontStyle: "italic",
              }}
            >
              Create a free account to save stories and carry your reading list everywhere.
            </Text>
          </View>
          <Pressable
            testID="guest-saved-sign-in-button"
            onPress={() => router.push("/sign-in")}
            style={[
              {
                backgroundColor: COLORS.accentBrown,
                paddingVertical: 15,
                paddingHorizontal: 44,
                borderRadius: RADII.lg,
                marginTop: 4,
              },
              SHADOWS.button,
            ]}
          >
            <Text style={{ fontFamily: FONTS.serif, fontSize: 16, color: "#FAF6EE" }}>
              Sign In
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <LinearGradient
        colors={[COLORS.bgDark, COLORS.bg]}
        style={{
          paddingTop: insets.top + 20,
          paddingHorizontal: 24,
          paddingBottom: 16,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
        }}
      >
        <Text style={{ fontFamily: FONTS.serif, fontSize: 28, color: COLORS.textPrimary }}>
          Your Library
        </Text>
        <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 3, fontStyle: "italic" }}>
          {stories.length} {stories.length === 1 ? "story" : "stories"} saved
        </Text>
      </LinearGradient>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={COLORS.accentBrown} />
        </View>
      ) : stories.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 16 }}>
          <Text style={{ fontSize: 40 }}>🔖</Text>
          <Text style={{ fontFamily: FONTS.serif, fontSize: 22, color: COLORS.textPrimary, textAlign: "center" }}>
            Your library is empty
          </Text>
          <Text style={{ fontSize: 13, color: COLORS.textMuted, textAlign: "center", lineHeight: 22, fontStyle: "italic" }}>
            Save stories as you discover them and they'll appear here, ready to revisit anytime.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.accentBrown}
            />
          }
        >
          {stories.map((saved, index) => {
            const catColor = CATEGORY_COLORS_EDITORIAL[saved.story.category] || COLORS.textMuted;
            const categoryLabel = saved.story.category.replace(/_/g, " ");
            return (
              <Animated.View
                key={saved.id}
                entering={FadeInDown.duration(400).delay(index * 60)}
              >
                <Pressable
                  testID={`saved-story-${saved.story.id}`}
                  onPress={() =>
                    router.push({
                      pathname: "/story/[id]",
                      params: { id: saved.story.id },
                    })
                  }
                  style={[
                    {
                      backgroundColor: COLORS.card,
                      borderRadius: RADII.xl,
                      padding: 18,
                      marginBottom: 14,
                      borderWidth: 1,
                      borderColor: COLORS.border,
                    },
                    SHADOWS.card,
                  ]}
                >
                  {/* Top row */}
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 10,
                    }}
                  >
                    <View
                      style={{
                        paddingHorizontal: 11,
                        paddingVertical: 4,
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
                      testID={`remove-saved-${saved.story.id}`}
                      onPress={() => removeSave.mutate(saved.storyId)}
                      hitSlop={12}
                    >
                      <Trash2 size={17} color={COLORS.textFaint} />
                    </Pressable>
                  </View>

                  {/* Title */}
                  <Text
                    style={{
                      fontFamily: FONTS.serif,
                      fontSize: 18,
                      color: COLORS.textPrimary,
                      marginBottom: 6,
                      lineHeight: 26,
                    }}
                    numberOfLines={2}
                  >
                    {saved.story.title}
                  </Text>

                  {saved.story.author ? (
                    <Text
                      style={{
                        fontSize: 12,
                        color: COLORS.textMuted,
                        marginBottom: 8,
                        fontStyle: "italic",
                      }}
                    >
                      by {saved.story.author}
                    </Text>
                  ) : null}

                  {/* Location */}
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <MapPin size={12} color={COLORS.textMuted} />
                    <Text
                      style={{
                        fontSize: 12,
                        color: COLORS.textMuted,
                        marginLeft: 5,
                        flex: 1,
                      }}
                      numberOfLines={1}
                    >
                      {saved.story.placeName}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
