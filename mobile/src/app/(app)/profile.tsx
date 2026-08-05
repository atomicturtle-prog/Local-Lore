import { View, Text, Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Search,
  Bookmark,
  Info,
  Trash2,
  ShieldCheck,
  MapPin,
} from "lucide-react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getSavedStories, clearSavedStories } from "@/lib/localSavedStories";
import { getSearchHistory, clearSearchHistory } from "@/lib/localSearchHistory";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Constants from "expo-constants";
import { COLORS, FONTS, SHADOWS, RADII } from "@/lib/theme";

const PRIVACY_POINTS = [
  "No account is required — Local Lore never asks you to sign in.",
  "No email address is collected.",
  "Saved stories stay on your device.",
  "Search history stays on your device.",
  "Your precise location is used only to run the nearby search you asked for.",
  "Your precise location is never stored permanently on the server.",
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const { data: savedStories } = useQuery({
    queryKey: ["saved"],
    queryFn: getSavedStories,
  });

  const { data: searches } = useQuery({
    queryKey: ["searches"],
    queryFn: getSearchHistory,
  });

  const clearSaved = useMutation({
    mutationFn: clearSavedStories,
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["saved"] });
      queryClient.invalidateQueries({ queryKey: ["saved-check"] });
    },
  });

  const clearHistory = useMutation({
    mutationFn: clearSearchHistory,
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["searches"] });
    },
  });

  const version = Constants.expoConfig?.version ?? "1.0.0";
  const savedCount = savedStories?.length ?? 0;
  const historyCount = searches?.length ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <LinearGradient
        colors={[COLORS.bgDark, COLORS.bg]}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 24,
            paddingBottom: insets.bottom + 32,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Text
            style={{
              fontFamily: FONTS.serif,
              fontSize: 28,
              color: COLORS.textPrimary,
            }}
          >
            Settings
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: COLORS.textMuted,
              marginTop: 3,
              marginBottom: 26,
              fontStyle: "italic",
            }}
          >
            About Local Lore
          </Text>

          {/* Stats */}
          <Animated.View entering={FadeInDown.duration(600).delay(100)}>
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
              <View
                style={[
                  {
                    flex: 1,
                    backgroundColor: COLORS.card,
                    borderRadius: RADII.lg,
                    padding: 18,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    alignItems: "center",
                  },
                  SHADOWS.card,
                ]}
              >
                <Search size={20} color={COLORS.accentBrown} />
                <Text
                  testID="history-count"
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 26,
                    color: COLORS.textPrimary,
                    marginTop: 8,
                  }}
                >
                  {historyCount}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: COLORS.textMuted,
                    marginTop: 2,
                    fontStyle: "italic",
                  }}
                >
                  Explorations
                </Text>
              </View>
              <View
                style={[
                  {
                    flex: 1,
                    backgroundColor: COLORS.card,
                    borderRadius: RADII.lg,
                    padding: 18,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    alignItems: "center",
                  },
                  SHADOWS.card,
                ]}
              >
                <Bookmark size={20} color={COLORS.accentBrown} />
                <Text
                  testID="saved-count"
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 26,
                    color: COLORS.textPrimary,
                    marginTop: 8,
                  }}
                >
                  {savedCount}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: COLORS.textMuted,
                    marginTop: 2,
                    fontStyle: "italic",
                  }}
                >
                  Saved
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* About */}
          <Animated.View entering={FadeInDown.duration(600).delay(200)}>
            <View
              style={[
                {
                  backgroundColor: COLORS.card,
                  borderRadius: RADII.xl,
                  padding: 20,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  marginBottom: 16,
                },
                SHADOWS.card,
              ]}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <MapPin size={18} color={COLORS.accentBrown} />
                <Text
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 18,
                    color: COLORS.textPrimary,
                  }}
                >
                  About Local Lore
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 13,
                  color: COLORS.textSecondary,
                  lineHeight: 22,
                }}
              >
                Local Lore uncovers the stories hiding in the places around you —
                legends, hidden history, true crime, and the fictional worlds
                that feel real. Stories are drawn from free public archives and a
                hand-written collection bundled with the app.
              </Text>
            </View>
          </Animated.View>

          {/* Privacy */}
          <Animated.View entering={FadeInDown.duration(600).delay(300)}>
            <View
              style={[
                {
                  backgroundColor: COLORS.card,
                  borderRadius: RADII.xl,
                  padding: 20,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  marginBottom: 16,
                },
                SHADOWS.card,
              ]}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <ShieldCheck size={18} color={COLORS.accentBrown} />
                <Text
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 18,
                    color: COLORS.textPrimary,
                  }}
                >
                  Privacy
                </Text>
              </View>
              {PRIVACY_POINTS.map((point) => (
                <View
                  key={point}
                  style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}
                >
                  <Text style={{ fontSize: 13, color: COLORS.textFaint }}>•</Text>
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13,
                      color: COLORS.textSecondary,
                      lineHeight: 21,
                    }}
                  >
                    {point}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>

          {/* Data controls */}
          <Animated.View entering={FadeInDown.duration(600).delay(400)}>
            <Pressable
              testID="clear-saved-button"
              onPress={() => clearSaved.mutate()}
              disabled={clearSaved.isPending || savedCount === 0}
              style={[
                {
                  borderRadius: RADII.lg,
                  overflow: "hidden",
                  marginBottom: 12,
                  opacity: clearSaved.isPending || savedCount === 0 ? 0.5 : 1,
                },
                SHADOWS.card,
              ]}
            >
              <View
                style={{
                  paddingVertical: 17,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: RADII.lg,
                  gap: 10,
                  backgroundColor: COLORS.card,
                  borderWidth: 1.5,
                  borderColor: COLORS.border,
                }}
              >
                <Trash2 size={17} color="#8B3A3A" />
                <Text
                  style={{ fontSize: 15, fontWeight: "600", color: "#8B3A3A" }}
                >
                  {clearSaved.isPending ? "Clearing…" : "Clear Saved Stories"}
                </Text>
              </View>
            </Pressable>

            <Pressable
              testID="clear-history-button"
              onPress={() => clearHistory.mutate()}
              disabled={clearHistory.isPending || historyCount === 0}
              style={[
                {
                  borderRadius: RADII.lg,
                  overflow: "hidden",
                  opacity:
                    clearHistory.isPending || historyCount === 0 ? 0.5 : 1,
                },
                SHADOWS.card,
              ]}
            >
              <View
                style={{
                  paddingVertical: 17,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: RADII.lg,
                  gap: 10,
                  backgroundColor: COLORS.card,
                  borderWidth: 1.5,
                  borderColor: COLORS.border,
                }}
              >
                <Trash2 size={17} color="#8B3A3A" />
                <Text
                  style={{ fontSize: 15, fontWeight: "600", color: "#8B3A3A" }}
                >
                  {clearHistory.isPending ? "Clearing…" : "Clear Search History"}
                </Text>
              </View>
            </Pressable>
          </Animated.View>

          {/* Version */}
          <Animated.View entering={FadeInDown.duration(600).delay(500)}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                marginTop: 24,
                gap: 6,
              }}
            >
              <Info size={12} color={COLORS.textFaint} />
              <Text style={{ fontSize: 11, color: COLORS.textFaint }}>
                LocalLore v{version}
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </LinearGradient>
    </View>
  );
}
