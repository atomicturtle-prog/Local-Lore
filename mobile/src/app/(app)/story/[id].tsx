import { View, Text, Pressable, ScrollView, ActivityIndicator, Linking, Alert, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  MapPin,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Sparkles,
  Calendar,
  BookOpen,
  User as UserIcon,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/api";
import { useSession } from "@/lib/auth/use-session";
import { type Story } from "@/types";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, FONTS, SHADOWS, RADII, CATEGORY_COLORS_EDITORIAL } from "@/lib/theme";

export default function StoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const { data: story, isLoading } = useQuery({
    queryKey: ["story", id],
    queryFn: () => api.get<Story>(`/api/stories/${id}`),
    enabled: !!id,
  });

  const { data: savedData } = useQuery({
    queryKey: ["saved-check", [id]],
    queryFn: () =>
      api.post<{ savedIds: string[] }>("/api/saved/check", { storyIds: [id] }),
    enabled: !!id && !!session?.user,
  });

  const isSaved = savedData?.savedIds?.includes(id!) ?? false;

  const toggleSave = useMutation({
    mutationFn: async () => {
      if (isSaved) {
        await api.delete(`/api/saved/${id}`);
      } else {
        await api.post("/api/saved", { storyId: id });
      }
    },
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      queryClient.invalidateQueries({ queryKey: ["saved-check"] });
      queryClient.invalidateQueries({ queryKey: ["saved"] });
    },
  });

  const handleSavePress = () => {
    if (!session?.user) {
      Alert.alert(
        "Save Stories",
        "Create a free account to save your stories across devices.",
        [
          { text: "Not Now", style: "cancel" },
          { text: "Sign In", onPress: () => router.push("/sign-in") },
        ]
      );
      return;
    }
    toggleSave.mutate();
  };

  if (isLoading || !story) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={COLORS.accentBrown} />
      </View>
    );
  }

  const catColor = CATEGORY_COLORS_EDITORIAL[story.category] || COLORS.textMuted;
  const categoryLabel = story.category.replace(/_/g, " ");

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Image Section */}
        {story.imageUrl ? (
          <View style={{ height: 280, backgroundColor: COLORS.bgDark }}>
            <Image
              source={{ uri: story.imageUrl }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["rgba(30,18,8,0.0)", "rgba(30,18,8,0.55)"]}
              style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 160 }}
            />
            {/* Back button on top of image */}
            <Pressable
              testID="story-back-button"
              onPress={() => router.back()}
              style={{
                position: "absolute",
                top: insets.top + 10,
                left: 20,
                width: 38,
                height: 38,
                borderRadius: RADII.md,
                backgroundColor: "rgba(250,246,238,0.9)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ArrowLeft size={18} color={COLORS.textPrimary} />
            </Pressable>
          </View>
        ) : (
          /* No image — decorative parchment header */
          <LinearGradient
            colors={[`${catColor}30`, COLORS.bgDark, COLORS.bg]}
            style={{
              paddingTop: insets.top + 10,
              paddingHorizontal: 20,
              paddingBottom: 8,
              minHeight: 120,
            }}
          >
            <Pressable
              testID="story-back-button"
              onPress={() => router.back()}
              style={[
                {
                  width: 38,
                  height: 38,
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.card,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 8,
                },
                SHADOWS.card,
              ]}
            >
              <ArrowLeft size={18} color={COLORS.textPrimary} />
            </Pressable>
          </LinearGradient>
        )}

        {/* Story Header — title, meta */}
        <Animated.View
          entering={FadeInUp.duration(500)}
          style={{
            paddingHorizontal: 22,
            paddingTop: story.imageUrl ? 18 : 0,
            paddingBottom: 4,
          }}
        >
          {/* Back button when there IS an image (already shown on image), show above title when no image */}
          {story.imageUrl ? null : null}

          {/* Category pill */}
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: RADII.pill,
              backgroundColor: catColor,
              alignSelf: "flex-start",
              marginBottom: 12,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: "#FAF6EE",
                textTransform: "uppercase",
                letterSpacing: 1.5,
              }}
            >
              {categoryLabel}
            </Text>
          </View>

          {/* Title — large serif */}
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontSize: 30,
              color: COLORS.textPrimary,
              lineHeight: 40,
              marginBottom: 14,
            }}
          >
            {story.title}
          </Text>

          {/* Meta fields */}
          <View style={{ gap: 6 }}>
            {story.author ? (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <UserIcon size={14} color={COLORS.textMuted} />
                <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginLeft: 8, fontStyle: "italic" }}>
                  {story.author}
                </Text>
              </View>
            ) : null}
            {story.yearPublished ? (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Calendar size={14} color={COLORS.textMuted} />
                <Text style={{ fontSize: 13, color: COLORS.textMuted, marginLeft: 8 }}>
                  {story.yearPublished}
                </Text>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <BookOpen size={14} color={COLORS.textMuted} />
              <Text style={{ fontSize: 13, color: COLORS.textMuted, marginLeft: 8 }}>
                {story.sourceType}
                {story.sourceName ? ` · via ${story.sourceName}` : null}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <MapPin size={14} color={COLORS.accentGold} />
              <Text style={{ fontSize: 13, color: COLORS.accentGold, marginLeft: 8, fontWeight: "600" }}>
                {story.placeName}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Divider */}
        <View style={{ height: 1, backgroundColor: COLORS.border, marginHorizontal: 22, marginTop: 20, marginBottom: 20 }} />

        {/* Why This Place */}
        <Animated.View
          entering={FadeInDown.duration(500).delay(150)}
          style={{ paddingHorizontal: 22 }}
        >
          <View
            style={[
              {
                backgroundColor: `${COLORS.accentGold}12`,
                borderRadius: RADII.lg,
                padding: 18,
                borderWidth: 1,
                borderColor: `${COLORS.accentGold}30`,
              },
              SHADOWS.card,
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
              <Sparkles size={16} color={COLORS.accentGold} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color: COLORS.accentGold,
                  marginLeft: 8,
                  textTransform: "uppercase",
                  letterSpacing: 2,
                }}
              >
                Why This Place
              </Text>
            </View>
            <Text
              style={{
                fontFamily: FONTS.serifItalic,
                fontSize: 15,
                color: COLORS.textSecondary,
                lineHeight: 24,
              }}
            >
              {story.whyMatches}
            </Text>
          </View>
        </Animated.View>

        {/* Summary */}
        <Animated.View
          entering={FadeInDown.duration(500).delay(250)}
          style={{ paddingHorizontal: 22, marginTop: 24 }}
        >
          <Text
            style={{
              fontSize: 10,
              fontWeight: "700",
              color: COLORS.textMuted,
              textTransform: "uppercase",
              letterSpacing: 2.5,
              marginBottom: 12,
            }}
          >
            Summary
          </Text>
          <Text
            style={{
              fontSize: 15,
              color: COLORS.textSecondary,
              lineHeight: 26,
            }}
          >
            {story.summary}
          </Text>
        </Animated.View>

        {/* Source Link */}
        {story.sourceLink ? (
          <Animated.View
            entering={FadeInDown.duration(500).delay(350)}
            style={{ paddingHorizontal: 22, marginTop: 28 }}
          >
            <Pressable
              testID="source-link-button"
              onPress={() => {
                if (story.sourceLink) Linking.openURL(story.sourceLink);
              }}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: COLORS.card,
                  borderRadius: RADII.lg,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                },
                SHADOWS.card,
              ]}
            >
              <ExternalLink size={18} color={COLORS.accentGold} />
              <View style={{ marginLeft: 14, flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "600", color: COLORS.textPrimary }}>
                  {story.sourceTitle || "Read Full Source →"}
                </Text>
                <Text style={{ fontSize: 11, color: COLORS.textFaint, marginTop: 2 }} numberOfLines={1}>
                  {story.sourceLink}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        ) : null}
      </ScrollView>

      {/* Floating Save / Read More Button */}
      <View
        style={{
          position: "absolute",
          bottom: insets.bottom + 16,
          left: 20,
          right: 20,
          gap: 0,
        }}
      >
        <Pressable
          testID="save-story-button"
          onPress={handleSavePress}
          disabled={toggleSave.isPending}
          style={[
            {
              borderRadius: RADII.lg,
              overflow: "hidden",
              opacity: toggleSave.isPending ? 0.7 : 1,
            },
            SHADOWS.button,
          ]}
        >
          <LinearGradient
            colors={isSaved ? [COLORS.bgDark, COLORS.surface] : [COLORS.accentBrown, "#2A1508"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              paddingVertical: 18,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: RADII.lg,
              borderWidth: isSaved ? 1.5 : 0,
              borderColor: isSaved ? COLORS.accentBrown : "transparent",
              gap: 10,
            }}
          >
            {isSaved ? (
              <BookmarkCheck size={20} color={COLORS.accentBrown} />
            ) : (
              <Bookmark size={20} color="#FAF6EE" />
            )}
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 17,
                color: isSaved ? COLORS.accentBrown : "#FAF6EE",
              }}
            >
              {isSaved ? "Saved to Your Library" : "Save This Story"}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}
