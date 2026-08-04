import { View, Text, Pressable } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Sparkles, Star, BookOpen, Globe } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { FONTS, RADII, SHADOWS } from "@/lib/theme";
import type { FictionalPlaceResult } from "@/types";

const CATEGORY_CONFIG: Record<FictionalPlaceResult["category"], { color: string; accent: string; icon: string }> = {
  "Mythology":      { color: "#C9A227", accent: "#7A5E0A", icon: "⚡" },
  "Fictional World":{ color: "#2A9D8F", accent: "#0D5E58", icon: "✦" },
  "Legend":         { color: "#C44E5A", accent: "#7A1C28", icon: "⚔" },
  "Folklore":       { color: "#6BA87A", accent: "#2F5E3A", icon: "🌿" },
  "Fan Favorite":   { color: "#9B5DCA", accent: "#4E1E7A", icon: "★" },
};

interface Props {
  place: FictionalPlaceResult;
  index: number;
  onSimilarPress?: (name: string) => void;
}

export function FictionalResultCard({ place, index, onSimilarPress }: Props) {
  const config = CATEGORY_CONFIG[place.category] ?? CATEGORY_CONFIG["Mythology"];
  const { color: catColor, accent: catAccent, icon: catIcon } = config;

  return (
    <Animated.View
      entering={FadeInDown.duration(550).delay(index * 90)}
      testID={`fictional-card-${place.id}`}
      style={{ marginBottom: 24 }}
    >
      <View
        style={[
          {
            borderRadius: RADII.xl,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: `${catColor}35`,
            backgroundColor: "#080D1A",
          },
          SHADOWS.cardMd,
        ]}
      >
        {/* Hero header strip */}
        <LinearGradient
          colors={[catAccent, `${catColor}55`, "#080D1A"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: 28 }}
        >
          {/* Decorative starfield */}
          {[
            { top: 6, right: 18, size: 3, op: 0.5 },
            { top: 20, right: 50, size: 2, op: 0.3 },
            { top: 10, right: 90, size: 1.5, op: 0.4 },
            { top: 30, right: 30, size: 2, op: 0.25 },
            { top: 4, right: 140, size: 2, op: 0.2 },
          ].map((s, i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                top: s.top,
                right: s.right,
                width: s.size,
                height: s.size,
                borderRadius: s.size / 2,
                backgroundColor: catColor,
                opacity: s.op,
              }}
            />
          ))}

          {/* Category pill */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}>
            <View
              testID={`fictional-card-category-${place.id}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 7,
                paddingHorizontal: 13,
                paddingVertical: 6,
                borderRadius: RADII.pill,
                backgroundColor: `${catColor}22`,
                borderWidth: 1,
                borderColor: `${catColor}60`,
              }}
            >
              <Text style={{ fontSize: 11 }}>{catIcon}</Text>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "800",
                  color: catColor,
                  textTransform: "uppercase",
                  letterSpacing: 2,
                }}
              >
                {place.category}
              </Text>
            </View>
          </View>

          {/* Place name — the hero element */}
          <Text
            testID={`fictional-card-title-${place.id}`}
            style={{
              fontFamily: FONTS.serif,
              fontSize: 32,
              color: "#F8F0FF",
              lineHeight: 38,
              letterSpacing: 0.3,
              marginBottom: 14,
            }}
          >
            {place.placeName}
          </Text>

          {/* Summary — storytelling focal point */}
          <Text
            style={{
              fontSize: 15,
              color: "#D8CCEE",
              lineHeight: 24,
              fontStyle: "italic",
            }}
          >
            {place.summary}
          </Text>
        </LinearGradient>

        {/* Thin accent line */}
        <View
          style={{
            height: 1,
            marginHorizontal: 0,
            backgroundColor: `${catColor}30`,
          }}
        />

        {/* Detail sections */}
        <View style={{ backgroundColor: "#0C1020", paddingHorizontal: 22, paddingTop: 20, paddingBottom: 20, gap: 18 }}>
          {place.origin ? (
            <View testID={`fictional-card-origin-${place.id}`} style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: `${catColor}18`,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: `${catColor}30`,
                  marginTop: 1,
                }}
              >
                <Globe size={13} color={catColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: "800",
                    color: catColor,
                    letterSpacing: 2.5,
                    textTransform: "uppercase",
                    marginBottom: 5,
                  }}
                >
                  Origin
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: "#B8ADCC",
                    lineHeight: 21,
                  }}
                >
                  {place.origin}
                </Text>
              </View>
            </View>
          ) : null}

          {place.culturalImportance ? (
            <View testID={`fictional-card-cultural-${place.id}`} style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: `${catColor}18`,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: `${catColor}30`,
                  marginTop: 1,
                }}
              >
                <Star size={13} color={catColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: "800",
                    color: catColor,
                    letterSpacing: 2.5,
                    textTransform: "uppercase",
                    marginBottom: 5,
                  }}
                >
                  Why It Matters
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: "#B8ADCC",
                    lineHeight: 21,
                  }}
                >
                  {place.culturalImportance}
                </Text>
              </View>
            </View>
          ) : null}

          {place.notableReferences ? (
            <View testID={`fictional-card-references-${place.id}`} style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: `${catColor}18`,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: `${catColor}30`,
                  marginTop: 1,
                }}
              >
                <BookOpen size={13} color={catColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: "800",
                    color: catColor,
                    letterSpacing: 2.5,
                    textTransform: "uppercase",
                    marginBottom: 5,
                  }}
                >
                  Appears In
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: "#B8ADCC",
                    lineHeight: 21,
                  }}
                >
                  {place.notableReferences}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Similar Places */}
        {place.similarPlaces.length > 0 ? (
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: `${catColor}20`,
              backgroundColor: "#080D1A",
              paddingHorizontal: 22,
              paddingTop: 16,
              paddingBottom: 20,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 }}>
              <Sparkles size={11} color={catColor} />
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: "800",
                  color: catColor,
                  letterSpacing: 2.5,
                  textTransform: "uppercase",
                }}
              >
                You May Also Like
              </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {place.similarPlaces.map((name, i) => (
                <Pressable
                  key={i}
                  testID={`similar-place-${place.id}-${i}`}
                  onPress={() => onSimilarPress?.(name)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: RADII.pill,
                    backgroundColor: `${catColor}15`,
                    borderWidth: 1,
                    borderColor: `${catColor}40`,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: catColor,
                      letterSpacing: 0.2,
                    }}
                  >
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}
