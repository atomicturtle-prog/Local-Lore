import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogOut, Mail, Search, Bookmark, Info, User as UserIcon } from "lucide-react-native";
import { useSession, useInvalidateSession } from "@/lib/auth/use-session";
import { useQuery, useMutation } from "@tanstack/react-query";
import { authClient } from "@/lib/auth/auth-client";
import { api } from "@/lib/api/api";
import { type SavedStory, type SearchHistory } from "@/types";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Constants from "expo-constants";
import { COLORS, FONTS, SHADOWS, RADII } from "@/lib/theme";

export default function ProfileScreen() {
  const { data: session, isLoading: sessionLoading } = useSession();
  const invalidateSession = useInvalidateSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { data: savedStories } = useQuery({
    queryKey: ["saved"],
    queryFn: () => api.get<SavedStory[]>("/api/saved"),
    enabled: !!session?.user,
  });

  const { data: searches } = useQuery({
    queryKey: ["searches"],
    queryFn: () => api.get<SearchHistory[]>("/api/searches"),
    enabled: !!session?.user,
  });

  const signOut = useMutation({
    mutationFn: async () => {
      await authClient.signOut();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      invalidateSession();
    },
  });

  const version = Constants.expoConfig?.version ?? "1.0.0";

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
        <LinearGradient
          colors={[COLORS.bgDark, COLORS.bg]}
          style={{
            flex: 1,
            paddingTop: insets.top + 20,
            paddingHorizontal: 24,
            paddingBottom: insets.bottom + 20,
          }}
        >
          <Text style={{ fontFamily: FONTS.serif, fontSize: 28, color: COLORS.textPrimary, marginBottom: 32 }}>
            Profile
          </Text>

          {/* Guest card */}
          <Animated.View entering={FadeInDown.duration(600).delay(100)}>
            <View
              style={[
                {
                  backgroundColor: COLORS.card,
                  borderRadius: RADII.xl,
                  padding: 22,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  marginBottom: 16,
                },
                SHADOWS.card,
              ]}
            >
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  backgroundColor: `${COLORS.accentBrown}15`,
                  borderWidth: 1,
                  borderColor: `${COLORS.accentBrown}25`,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 14,
                }}
              >
                <UserIcon size={24} color={COLORS.accentBrown} />
              </View>
              <Text style={{ fontFamily: FONTS.serif, fontSize: 18, color: COLORS.textPrimary, marginBottom: 4 }}>
                Guest
              </Text>
              <Text style={{ fontSize: 13, color: COLORS.textMuted, fontStyle: "italic" }}>
                Browsing as guest
              </Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(600).delay(200)}>
            <View
              style={{
                backgroundColor: `${COLORS.accentGold}10`,
                borderRadius: RADII.lg,
                padding: 16,
                borderWidth: 1,
                borderColor: `${COLORS.accentGold}25`,
                marginBottom: 20,
              }}
            >
              <Text style={{ fontSize: 13, color: COLORS.textSecondary, lineHeight: 22, textAlign: "center", fontStyle: "italic" }}>
                Sign in to sync your saved stories and search history across devices.
              </Text>
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(600).delay(300)}>
            <Pressable
              testID="guest-profile-sign-in-button"
              onPress={() => router.push("/sign-in")}
              style={[{ borderRadius: RADII.lg, overflow: "hidden" }, SHADOWS.button]}
            >
              <LinearGradient
                colors={[COLORS.accentBrown, "#2A1508"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  paddingVertical: 18,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: RADII.lg,
                  gap: 10,
                }}
              >
                <UserIcon size={18} color="#FAF6EE" />
                <Text style={{ fontFamily: FONTS.serif, fontSize: 16, color: "#FAF6EE" }}>
                  Sign In
                </Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>

          <View style={{ flex: 1 }} />

          <Animated.View entering={FadeInDown.duration(600).delay(400)}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Info size={12} color={COLORS.textFaint} />
              <Text style={{ fontSize: 11, color: COLORS.textFaint }}>
                LocalLore v{version}
              </Text>
            </View>
          </Animated.View>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <LinearGradient
        colors={[COLORS.bgDark, COLORS.bg]}
        style={{
          flex: 1,
          paddingTop: insets.top + 20,
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 20,
        }}
      >
        {/* Header */}
        <Text style={{ fontFamily: FONTS.serif, fontSize: 28, color: COLORS.textPrimary, marginBottom: 28 }}>
          Profile
        </Text>

        {/* User Card */}
        <Animated.View entering={FadeInDown.duration(600).delay(100)}>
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
                width: 52,
                height: 52,
                borderRadius: 14,
                backgroundColor: `${COLORS.accentBrown}15`,
                borderWidth: 1,
                borderColor: `${COLORS.accentBrown}25`,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <Mail size={22} color={COLORS.accentBrown} />
            </View>
            <Text style={{ fontFamily: FONTS.serif, fontSize: 18, color: COLORS.textPrimary, marginBottom: 4 }}>
              {session?.user?.email ?? "Unknown"}
            </Text>
            <Text style={{ fontSize: 12, color: COLORS.textMuted, fontStyle: "italic" }}>
              LocalLore Explorer
            </Text>
          </View>
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.duration(600).delay(200)}>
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
              <Text style={{ fontFamily: FONTS.serif, fontSize: 26, color: COLORS.textPrimary, marginTop: 8 }}>
                {searches?.length ?? 0}
              </Text>
              <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2, fontStyle: "italic" }}>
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
              <Text style={{ fontFamily: FONTS.serif, fontSize: 26, color: COLORS.textPrimary, marginTop: 8 }}>
                {savedStories?.length ?? 0}
              </Text>
              <Text style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2, fontStyle: "italic" }}>
                Saved
              </Text>
            </View>
          </View>
        </Animated.View>

        <View style={{ flex: 1 }} />

        {/* Sign Out */}
        <Animated.View entering={FadeInDown.duration(600).delay(300)}>
          <Pressable
            testID="sign-out-button"
            onPress={() => signOut.mutate()}
            disabled={signOut.isPending}
            style={[
              {
                borderRadius: RADII.lg,
                overflow: "hidden",
                opacity: signOut.isPending ? 0.6 : 1,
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
              <LogOut size={18} color="#8B3A3A" />
              <Text style={{ fontSize: 15, fontWeight: "600", color: "#8B3A3A" }}>
                {signOut.isPending ? "Signing out…" : "Sign Out"}
              </Text>
            </View>
          </Pressable>
        </Animated.View>

        {/* Version */}
        <Animated.View entering={FadeInDown.duration(600).delay(400)}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 20, gap: 6 }}>
            <Info size={12} color={COLORS.textFaint} />
            <Text style={{ fontSize: 11, color: COLORS.textFaint }}>
              LocalLore v{version}
            </Text>
          </View>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}
