import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Search,
  Trash2,
  ChevronRight,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getSearchHistory,
  removeSearchHistoryItem,
} from "@/lib/localSearchHistory";
import { type SearchHistory } from "@/types";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { formatDistanceToNow } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, FONTS, SHADOWS, RADII, CATEGORY_COLORS_EDITORIAL } from "@/lib/theme";

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  // Search history lives on this device only.
  const { data: searches, isLoading } = useQuery({
    queryKey: ["searches"],
    queryFn: getSearchHistory,
  });

  const deleteSearch = useMutation({
    mutationFn: (searchId: string) => removeSearchHistoryItem(searchId),
    onSuccess: () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      queryClient.invalidateQueries({ queryKey: ["searches"] });
    },
  });

  const handleRerunSearch = (search: SearchHistory) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/results",
      params: {
        latitude: search.latitude.toString(),
        longitude: search.longitude.toString(),
        category: search.category || "all",
        locationName: search.query,
      },
    });
  };

  const history = searches ?? [];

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
          Explorations
        </Text>
        <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 3, fontStyle: "italic" }}>
          Your recent searches
        </Text>
      </LinearGradient>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={COLORS.accentBrown} />
        </View>
      ) : history.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, gap: 16 }}>
          <Text style={{ fontSize: 40 }}>🧭</Text>
          <Text style={{ fontFamily: FONTS.serif, fontSize: 22, color: COLORS.textPrimary, textAlign: "center" }}>
            No explorations yet
          </Text>
          <Text style={{ fontSize: 13, color: COLORS.textMuted, textAlign: "center", lineHeight: 22, fontStyle: "italic" }}>
            Start exploring to see your search history here. Every place you visit will be saved for quick re-discovery.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {history.map((search, index) => (
            <Animated.View
              key={search.id}
              entering={FadeInDown.duration(400).delay(index * 50)}
            >
              <Pressable
                testID={`search-history-${search.id}`}
                onPress={() => handleRerunSearch(search)}
                style={[
                  {
                    backgroundColor: COLORS.card,
                    borderRadius: RADII.xl,
                    padding: 16,
                    marginBottom: 10,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    flexDirection: "row",
                    alignItems: "center",
                  },
                  SHADOWS.card,
                ]}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: RADII.md,
                    backgroundColor: `${COLORS.accentBrown}15`,
                    borderWidth: 1,
                    borderColor: `${COLORS.accentBrown}25`,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 14,
                  }}
                >
                  <Search size={18} color={COLORS.accentBrown} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: FONTS.serif,
                      fontSize: 16,
                      color: COLORS.textPrimary,
                      marginBottom: 5,
                    }}
                    numberOfLines={1}
                  >
                    {search.query}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    {search.category && search.category !== "all" ? (
                      <View
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: RADII.pill,
                          backgroundColor: CATEGORY_COLORS_EDITORIAL[search.category] || COLORS.accentBrown,
                        }}
                      >
                        <Text style={{ fontSize: 10, color: "#FAF6EE", fontWeight: "700", textTransform: "capitalize", letterSpacing: 0.5 }}>
                          {search.category.replace("_", " ")}
                        </Text>
                      </View>
                    ) : null}
                    <Text style={{ fontSize: 11, color: COLORS.textMuted }}>
                      {search.resultCount} {search.resultCount === 1 ? "story" : "stories"}
                    </Text>
                    <Text style={{ fontSize: 11, color: COLORS.textFaint, fontStyle: "italic" }}>
                      {formatDistanceToNow(new Date(search.createdAt), { addSuffix: true })}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Pressable
                    testID={`delete-search-${search.id}`}
                    onPress={(e) => {
                      e.stopPropagation();
                      deleteSearch.mutate(search.id);
                    }}
                    hitSlop={12}
                  >
                    <Trash2 size={16} color={COLORS.textFaint} />
                  </Pressable>
                  <ChevronRight size={16} color={COLORS.textFaint} />
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
