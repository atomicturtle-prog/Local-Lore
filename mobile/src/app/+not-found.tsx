import { Stack } from "expo-router";
import { Text, View, Pressable } from "react-native";
import { useRouter } from "expo-router";

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <>
      <Stack.Screen options={{ title: "Oops!" }} />
      <View
        testID="not-found-screen"
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: "#1A1714" }}
      >
        <Text style={{ color: "#F5F0E8", fontSize: 20, fontWeight: "700" }}>
          This screen doesn't exist.
        </Text>
        <Pressable
          testID="go-home-link"
          onPress={() => router.dismiss()}
          className="mt-4 py-4"
        >
          <Text style={{ color: "#C4956A", fontSize: 14 }}>Go back</Text>
        </Pressable>
      </View>
    </>
  );
}
