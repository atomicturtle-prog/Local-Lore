import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MapPin, BookOpen, ArrowRight } from "lucide-react-native";
import { useMutation } from "@tanstack/react-query";
import { authClient } from "@/lib/auth/auth-client";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { COLORS, FONTS, SHADOWS, RADII } from "@/lib/theme";

export default function SignInScreen() {
  const [email, setEmail] = useState<string>("");
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const sendOtp = useMutation({
    mutationFn: async () => {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
      if (result.error) throw new Error(result.error.message || "Failed to send code");
    },
    onSuccess: () => {
      router.push({
        pathname: "/verify-otp",
        params: { email: email.trim() },
      });
    },
  });

  const isValidEmail = email.includes("@") && email.includes(".");

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <LinearGradient
        colors={[COLORS.bgDark, COLORS.bg, COLORS.bg]}
        style={{ flex: 1 }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View
            style={{
              flex: 1,
              paddingTop: insets.top + 60,
              paddingBottom: insets.bottom + 20,
              paddingHorizontal: 28,
              justifyContent: "space-between",
            }}
          >
            {/* Branding */}
            <View>
              <Animated.View entering={FadeInUp.duration(800).delay(100)}>
                {/* Top rule */}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderDark }} />
                  <BookOpen size={14} color={COLORS.accentGold} />
                  <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderDark }} />
                </View>
                <Text
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 40,
                    color: COLORS.textPrimary,
                    textAlign: "center",
                    letterSpacing: 2,
                  }}
                >
                  LocalLore
                </Text>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: COLORS.accentGold,
                    textAlign: "center",
                    letterSpacing: 4,
                    textTransform: "uppercase",
                    marginTop: 6,
                  }}
                >
                  Stories Hiding in Plain Sight
                </Text>
              </Animated.View>

              <Animated.View
                entering={FadeInUp.duration(800).delay(250)}
              >
                <Text
                  style={{
                    fontFamily: FONTS.serifItalic,
                    fontSize: 16,
                    color: COLORS.textSecondary,
                    lineHeight: 26,
                    marginTop: 24,
                    textAlign: "center",
                  }}
                >
                  Discover stories hidden in every place around you.
                </Text>
              </Animated.View>

              <Animated.View
                entering={FadeInUp.duration(800).delay(400)}
                style={[
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    marginTop: 28,
                    backgroundColor: COLORS.card,
                    borderRadius: RADII.md,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                  },
                  SHADOWS.card,
                ]}
              >
                <MapPin size={16} color={COLORS.accentGold} />
                <Text
                  style={{
                    fontSize: 12,
                    color: COLORS.textMuted,
                    marginLeft: 10,
                    fontStyle: "italic",
                  }}
                >
                  Fiction, folklore, true crime, history and more…
                </Text>
              </Animated.View>
            </View>

            {/* Sign In Form */}
            <Animated.View entering={FadeInDown.duration(800).delay(300)}>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "600",
                  color: COLORS.textMuted,
                  marginBottom: 10,
                  letterSpacing: 0.5,
                  textAlign: "center",
                }}
              >
                Enter your email to get started
              </Text>

              <View
                style={[
                  {
                    backgroundColor: COLORS.card,
                    borderRadius: RADII.lg,
                    borderWidth: 1.5,
                    borderColor: COLORS.border,
                    paddingHorizontal: 18,
                    paddingVertical: Platform.OS === "ios" ? 18 : 4,
                  },
                  SHADOWS.card,
                ]}
              >
                <TextInput
                  testID="email-input"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="your@email.com"
                  placeholderTextColor={COLORS.textFaint}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={{
                    fontSize: 17,
                    color: COLORS.textPrimary,
                  }}
                />
              </View>

              <Pressable
                testID="sign-in-button"
                onPress={() => sendOtp.mutate()}
                disabled={!isValidEmail || sendOtp.isPending}
                style={[
                  {
                    marginTop: 14,
                    borderRadius: RADII.lg,
                    overflow: "hidden",
                    opacity: !isValidEmail || sendOtp.isPending ? 0.5 : 1,
                  },
                  isValidEmail && !sendOtp.isPending ? SHADOWS.button : {},
                ]}
              >
                <LinearGradient
                  colors={[COLORS.accentBrown, "#2A1508"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    paddingVertical: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    borderRadius: RADII.lg,
                    gap: 8,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONTS.serif,
                      fontSize: 17,
                      color: "#FAF6EE",
                    }}
                  >
                    {sendOtp.isPending ? "Sending…" : "Continue"}
                  </Text>
                  {!sendOtp.isPending ? (
                    <ArrowRight size={18} color="#FAF6EE" />
                  ) : null}
                </LinearGradient>
              </Pressable>

              {sendOtp.isError ? (
                <Text
                  style={{
                    color: "#8B3A3A",
                    fontSize: 13,
                    marginTop: 12,
                    textAlign: "center",
                    fontStyle: "italic",
                  }}
                >
                  Something went wrong. Please try again.
                </Text>
              ) : null}

              <Text
                style={{
                  fontSize: 11,
                  color: COLORS.textFaint,
                  textAlign: "center",
                  marginTop: 18,
                  lineHeight: 18,
                  fontStyle: "italic",
                }}
              >
                We'll send you a verification code.{"\n"}No password needed.
              </Text>
            </Animated.View>
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}
