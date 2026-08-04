import { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, CheckCircle } from "lucide-react-native";
import { useMutation } from "@tanstack/react-query";
import { authClient } from "@/lib/auth/auth-client";
import { useInvalidateSession } from "@/lib/auth/use-session";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

export default function VerifyOtpScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otp, setOtp] = useState<string>("");
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const invalidateSession = useInvalidateSession();
  const inputRef = useRef<TextInput>(null);

  const verifyOtp = useMutation({
    mutationFn: async () => {
      const result = await authClient.signIn.emailOtp({ email: email!, otp });
      if (result.error) throw new Error(result.error.message);
      return result;
    },
    onSuccess: () => {
      invalidateSession();
    },
  });

  const resendOtp = useMutation({
    mutationFn: async () => {
      await authClient.emailOtp.sendVerificationOtp({ email: email!, type: "sign-in" });
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: "#1A1714" }}>
      <LinearGradient
        colors={["#2A231C", "#1A1714", "#1A1714"]}
        style={{ flex: 1 }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View
            style={{
              flex: 1,
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 20,
              paddingHorizontal: 28,
            }}
          >
            {/* Back Button */}
            <Pressable
              testID="back-button"
              onPress={() => router.back()}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: "#252118",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ArrowLeft size={22} color="#F5F0E8" />
            </Pressable>

            <View style={{ flex: 1, justifyContent: "center" }}>
              <Animated.View entering={FadeInUp.duration(600)}>
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 20,
                    backgroundColor: "#C4956A15",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 24,
                  }}
                >
                  <CheckCircle size={32} color="#C4956A" />
                </View>

                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: "800",
                    color: "#F5F0E8",
                    marginBottom: 8,
                  }}
                >
                  Check your email
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    color: "#A89B8C",
                    lineHeight: 22,
                    marginBottom: 36,
                  }}
                >
                  We sent a verification code to{"\n"}
                  <Text style={{ color: "#C4956A", fontWeight: "600" }}>
                    {email}
                  </Text>
                </Text>
              </Animated.View>

              <Animated.View entering={FadeInDown.duration(600).delay(200)}>
                <View
                  style={{
                    backgroundColor: "#252118",
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: "#3A3228",
                    paddingHorizontal: 18,
                    paddingVertical: Platform.OS === "ios" ? 18 : 4,
                  }}
                >
                  <TextInput
                    ref={inputRef}
                    testID="otp-input"
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="Enter 6-digit code"
                    placeholderTextColor="#6B5E50"
                    keyboardType="number-pad"
                    maxLength={6}
                    autoFocus
                    style={{
                      fontSize: 22,
                      color: "#F5F0E8",
                      textAlign: "center",
                      letterSpacing: 8,
                      fontWeight: "700",
                    }}
                  />
                </View>

                <Pressable
                  testID="verify-button"
                  onPress={() => verifyOtp.mutate()}
                  disabled={otp.length < 6 || verifyOtp.isPending}
                  style={{
                    marginTop: 16,
                    borderRadius: 16,
                    overflow: "hidden",
                    opacity:
                      otp.length < 6 || verifyOtp.isPending ? 0.5 : 1,
                  }}
                >
                  <LinearGradient
                    colors={["#C4956A", "#A87D55"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                      paddingVertical: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 16,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 17,
                        fontWeight: "700",
                        color: "#1A1714",
                      }}
                    >
                      {verifyOtp.isPending ? "Verifying..." : "Verify Code"}
                    </Text>
                  </LinearGradient>
                </Pressable>

                {verifyOtp.isError ? (
                  <Text
                    style={{
                      color: "#E74C3C",
                      fontSize: 14,
                      marginTop: 12,
                      textAlign: "center",
                    }}
                  >
                    Invalid code. Please try again.
                  </Text>
                ) : null}

                <Pressable
                  testID="resend-button"
                  onPress={() => resendOtp.mutate()}
                  disabled={resendOtp.isPending}
                  style={{ marginTop: 24, alignItems: "center" }}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      color: resendOtp.isPending ? "#6B5E50" : "#C4956A",
                      fontWeight: "600",
                    }}
                  >
                    {resendOtp.isPending
                      ? "Sending..."
                      : resendOtp.isSuccess
                        ? "Code resent!"
                        : "Resend code"}
                  </Text>
                </Pressable>
              </Animated.View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}
