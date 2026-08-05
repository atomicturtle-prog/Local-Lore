import { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  BookOpen,
  ChevronRight,
  Navigation,
  Search,
  Feather,
  MapPin,
  Sparkles,
  RefreshCw,
} from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/api";
import {
  useLoadingStage,
  useIsOffline,
  useBackendWakeUp,
} from "@/lib/useConnectionState";
import { OfflineBanner } from "@/components/DataStateView";
import {
  CATEGORIES,
  type Category,
  type StoryTrail,
  type SearchMode,
} from "@/types";
import { CATEGORY_COLORS_EDITORIAL } from "@/lib/theme";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { COLORS, FONTS, SHADOWS, RADII } from "@/lib/theme";

export default function ExploreScreen() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationName, setLocationName] = useState<string>("");
  const [locationInput, setLocationInput] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("all");
  const [locationMode, setLocationMode] = useState<"gps" | "text" | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [searchMode, setSearchMode] = useState<SearchMode>("real");
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    data: trails,
    isLoading: trailsLoading,
    isError: trailsError,
    refetch: refetchTrails,
  } = useQuery({
    queryKey: ["trails"],
    queryFn: () => api.get<StoryTrail[]>("/api/trails"),
  });

  const trailsStage = useLoadingStage(trailsLoading);
  const isOffline = useIsOffline();
  const { wake: wakeForTrails, isWaking: wakingForTrails } = useBackendWakeUp();

  const handleRetryTrails = useCallback(() => {
    // The trails list is the first request the app makes, so it's usually the
    // one that pays for the backend's cold start. Wake it, then reload.
    void wakeForTrails(() => {
      void refetchTrails();
    }).then((awake) => {
      if (!awake) void refetchTrails();
    });
  }, [wakeForTrails, refetchTrails]);

  const handleUseMyLocation = useCallback(async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission needed",
          "Location permission is required to find stories near you."
        );
        setLocating(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      setCoords({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
      setLocationName("Your Location");
      setLocationInput("");
      setLocationMode("gps");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Could not get your location. Please try again.");
    } finally {
      setLocating(false);
    }
  }, []);

  const handleInputChange = useCallback((text: string) => {
    setLocationInput(text);
    if (text.trim().length > 0) {
      setCoords(null);
      setLocationName("");
      setLocationMode("text");
    } else {
      setLocationMode(null);
    }
  }, []);

  const isZipCode = (s: string) => /^\d{5}$/.test(s.trim());

  const canSearch =
    searchMode === "fictional"
      ? locationInput.trim().length >= 2
      : (locationMode === "gps" && coords !== null) ||
        (locationMode === "text" && locationInput.trim().length >= 3);

  const handleSurpriseMe = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const place = await api.get<{ id: string; placeName: string } | null>("/api/fictional/random");
      if (place?.placeName) {
        router.push({
          pathname: "/results",
          params: { fictionalQuery: place.placeName, searchMode: "fictional" },
        });
      }
    } catch {
      // silently ignore
    }
  }, [router]);

  const handleDiscover = useCallback(() => {
    if (!canSearch) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (searchMode === "fictional") {
      router.push({
        pathname: "/results",
        params: {
          fictionalQuery: locationInput.trim(),
          searchMode: "fictional",
        },
      });
      return;
    }

    if (locationMode === "gps" && coords) {
      router.push({
        pathname: "/results",
        params: {
          latitude: coords.lat.toString(),
          longitude: coords.lng.toString(),
          category: selectedCategory,
          locationName: locationName || "Your Location",
        },
      });
    } else if (locationMode === "text") {
      const trimmed = locationInput.trim();
      if (isZipCode(trimmed)) {
        router.push({
          pathname: "/results",
          params: {
            zipCode: trimmed,
            category: selectedCategory,
          },
        });
      } else {
        router.push({
          pathname: "/results",
          params: {
            query: trimmed,
            category: selectedCategory,
            locationName: trimmed,
          },
        });
      }
    }
  }, [canSearch, searchMode, locationMode, coords, locationInput, selectedCategory, locationName, router]);

  const handleTrailPress = useCallback(
    (trailId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: "/trail/[id]",
        params: { id: trailId },
      });
    },
    [router]
  );

  const handleLocalLore = useCallback(() => {
    if (!canSearch) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    let locationParam: string;
    if (locationMode === "gps" && coords) {
      locationParam = `${coords.lat},${coords.lng}`;
    } else {
      locationParam = locationInput.trim();
    }

    router.push({
      pathname: "/lore",
      params: { location: locationParam },
    });
  }, [canSearch, locationMode, coords, locationInput, router]);

  const handleModeSwitch = useCallback((mode: SearchMode) => {
    Haptics.selectionAsync();
    setSearchMode(mode);
    // Reset input state when switching modes
    setLocationInput("");
    setLocationMode(null);
    setCoords(null);
    setLocationName("");
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
      >
        {/* Hero Header */}
        <LinearGradient
          colors={["#EDE0C4", "#F4ECD8", "#F4ECD8"]}
          style={{
            paddingTop: insets.top + 24,
            paddingHorizontal: 24,
            paddingBottom: 28,
          }}
        >
          {/* Masthead */}
          <Animated.View entering={FadeInDown.duration(700).delay(80)}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 10,
                gap: 10,
              }}
            >
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderDark }} />
              <BookOpen size={14} color={COLORS.accentGold} />
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderDark }} />
            </View>

            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 42,
                color: COLORS.textPrimary,
                textAlign: "center",
                letterSpacing: 2,
                lineHeight: 50,
              }}
            >
              LocalLore
            </Text>

            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color: COLORS.accentGold,
                textAlign: "center",
                letterSpacing: 4,
                textTransform: "uppercase",
                marginTop: 4,
                marginBottom: 10,
              }}
            >
              Stories Hiding in Plain Sight
            </Text>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
            </View>
          </Animated.View>

          {/* Tagline */}
          <Animated.View entering={FadeInDown.duration(700).delay(160)}>
            <Text
              style={{
                fontFamily: FONTS.serifItalic,
                fontSize: 17,
                color: COLORS.textSecondary,
                textAlign: "center",
                marginTop: 16,
                lineHeight: 26,
                paddingHorizontal: 12,
              }}
            >
              {"Every place has a story.\nMost go untold."}
            </Text>
          </Animated.View>

          {/* Location label */}
          <Animated.View entering={FadeInDown.duration(700).delay(220)}>
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: COLORS.textMuted,
                marginTop: 28,
                marginBottom: 8,
                letterSpacing: 2.5,
                textTransform: "uppercase",
              }}
            >
              {searchMode === "fictional" ? "Which World Do You Seek?" : "Where Should We Look?"}
            </Text>
          </Animated.View>

          {/* Use My Location Button — hidden in fictional mode */}
          {searchMode === "real" ? (
            <Animated.View entering={FadeInDown.duration(700).delay(260)}>
              <Pressable
                testID="use-my-location-button"
                onPress={handleUseMyLocation}
                disabled={locating}
                style={[
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: locationMode === "gps" ? "#EDE4CE" : COLORS.card,
                    borderRadius: RADII.lg,
                    borderWidth: 1.5,
                    borderColor: locationMode === "gps" ? COLORS.accentBrown : COLORS.border,
                    paddingHorizontal: 18,
                    paddingVertical: 16,
                    gap: 14,
                  },
                  SHADOWS.card,
                ]}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    backgroundColor: locationMode === "gps" ? COLORS.accentBrown : COLORS.bgDark,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {locating ? (
                    <ActivityIndicator size="small" color={COLORS.accentBrown} />
                  ) : (
                    <Navigation
                      size={20}
                      color={locationMode === "gps" ? "#FAF6EE" : COLORS.accentBrown}
                    />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "700",
                      color: locationMode === "gps" ? COLORS.accentBrown : COLORS.textPrimary,
                    }}
                  >
                    {locationMode === "gps" ? "Location Detected" : "Use My Location"}
                  </Text>
                  <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 2 }}>
                    {locationMode === "gps"
                      ? "Stories near your GPS coordinates"
                      : "Find stories happening near you right now"}
                  </Text>
                </View>
                {locationMode === "gps" ? (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: COLORS.success,
                    }}
                  />
                ) : null}
              </Pressable>
            </Animated.View>
          ) : null}

          {/* OR divider — hidden in fictional mode */}
          {searchMode === "real" ? (
            <Animated.View
              entering={FadeInDown.duration(700).delay(300)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 16,
                marginBottom: 16,
                gap: 12,
              }}
            >
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
              <Text style={{ fontSize: 11, fontWeight: "700", color: COLORS.textMuted, letterSpacing: 2 }}>
                OR
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
            </Animated.View>
          ) : null}

          {/* City / Zip / Fictional Input */}
          <Animated.View entering={FadeInDown.duration(700).delay(340)}>
            <View
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor:
                    locationMode === "text" || searchMode === "fictional"
                      ? "#EDE4CE"
                      : COLORS.card,
                  borderRadius: RADII.lg,
                  borderWidth: 1.5,
                  borderColor:
                    locationMode === "text" || searchMode === "fictional"
                      ? COLORS.accentBrown
                      : COLORS.border,
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  gap: 12,
                },
                SHADOWS.card,
              ]}
            >
              <Search
                size={18}
                color={
                  locationMode === "text" || searchMode === "fictional"
                    ? COLORS.accentBrown
                    : COLORS.textMuted
                }
              />
              <TextInput
                testID="location-input"
                value={locationInput}
                onChangeText={handleInputChange}
                placeholder={
                  searchMode === "fictional"
                    ? 'e.g. "Atlantis", "Camelot", "Neverland"…'
                    : "City name or zip code…"
                }
                placeholderTextColor={searchMode === "fictional" ? COLORS.textFaint : COLORS.textFaint}
                keyboardType="default"
                returnKeyType="search"
                onSubmitEditing={handleDiscover}
                autoCorrect={false}
                style={{
                  flex: 1,
                  fontSize: 16,
                  color: COLORS.textPrimary,
                  fontWeight: locationInput.length > 0 ? "600" : "400",
                }}
              />
              {locationInput.length > 0 ? (
                <Pressable
                  testID="clear-location"
                  onPress={() => {
                    setLocationInput("");
                    setLocationMode(null);
                  }}
                  hitSlop={10}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      color: COLORS.textMuted,
                      fontWeight: "600",
                    }}
                  >
                    Clear
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Text
              style={{
                fontSize: 11,
                color: COLORS.textFaint,
                marginTop: 6,
                marginLeft: 4,
                fontStyle: "italic",
              }}
            >
              {searchMode === "fictional"
                ? "e.g. Atlantis, Stars Hollow, Wonderland, Arkham…"
                : 'e.g. "New Orleans", "Chicago", or "90210"'}
            </Text>
          </Animated.View>

          {/* Mode Toggle — Real vs Fictional */}
          <Animated.View
            entering={FadeInDown.duration(700).delay(370)}
            style={{ marginTop: 20 }}
          >
            <View
              style={{
                flexDirection: "row",
                backgroundColor: COLORS.bgDark,
                borderRadius: RADII.pill,
                borderWidth: 1.5,
                borderColor: COLORS.borderDark,
                padding: 4,
                gap: 4,
              }}
            >
              <Pressable
                testID="mode-real"
                onPress={() => handleModeSwitch("real")}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: RADII.pill,
                  backgroundColor: searchMode === "real" ? COLORS.accentBrown : "transparent",
                }}
              >
                <MapPin
                  size={13}
                  color={searchMode === "real" ? "#FAF6EE" : COLORS.textMuted}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: searchMode === "real" ? "#FAF6EE" : COLORS.textMuted,
                    letterSpacing: 0.3,
                  }}
                >
                  Real Places
                </Text>
              </Pressable>

              <Pressable
                testID="mode-fictional"
                onPress={() => handleModeSwitch("fictional")}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: RADII.pill,
                  backgroundColor: searchMode === "fictional" ? "#2A1E4A" : "transparent",
                }}
              >
                <Sparkles
                  size={13}
                  color={searchMode === "fictional" ? "#C9A227" : COLORS.textMuted}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: searchMode === "fictional" ? "#C9A227" : COLORS.textMuted,
                    letterSpacing: 0.3,
                  }}
                >
                  Fictional & Mythic
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </LinearGradient>

        {isOffline ? <OfflineBanner /> : null}

        {/* Surprise Me — fictional mode only */}
        {searchMode === "fictional" ? (
          <Animated.View
            entering={FadeInDown.duration(500).delay(100)}
            style={{ paddingHorizontal: 24, paddingTop: 20 }}
          >
            <Pressable
              testID="surprise-me-home-button"
              onPress={handleSurpriseMe}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 9,
                  paddingVertical: 14,
                  borderRadius: RADII.pill,
                  backgroundColor: "#1A0F2E",
                  borderWidth: 1.5,
                  borderColor: "#C9A22760",
                },
                SHADOWS.cardMd,
              ]}
            >
              <Sparkles size={15} color="#C9A227" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#C9A227",
                  letterSpacing: 0.4,
                }}
              >
                Surprise Me
              </Text>
            </Pressable>
            <Text
              style={{
                fontSize: 11,
                color: COLORS.textFaint,
                textAlign: "center",
                marginTop: 8,
                fontStyle: "italic",
              }}
            >
              Discover a random legendary place
            </Text>
          </Animated.View>
        ) : null}

        {/* Category Filter — hidden in fictional mode */}
        {searchMode === "real" ? (
          <Animated.View
            entering={FadeInDown.duration(700).delay(400)}
            style={{ paddingTop: 20, paddingBottom: 4 }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: COLORS.textMuted,
                marginLeft: 24,
                marginBottom: 10,
                letterSpacing: 2.5,
                textTransform: "uppercase",
              }}
            >
              Story Type
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
              style={{ flexGrow: 0 }}
            >
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.value;
                const catColor =
                  cat.value !== "all"
                    ? CATEGORY_COLORS_EDITORIAL[cat.value]
                    : COLORS.accentBrown;
                return (
                  <Pressable
                    key={cat.value}
                    testID={`category-${cat.value}`}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedCategory(cat.value);
                    }}
                    style={[
                      {
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        borderRadius: RADII.pill,
                        backgroundColor: isSelected ? catColor : COLORS.card,
                        borderWidth: 1,
                        borderColor: isSelected ? catColor : COLORS.border,
                      },
                      isSelected ? {} : SHADOWS.card,
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color: isSelected ? "#FAF6EE" : COLORS.textSecondary,
                      }}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Animated.View>
        ) : null}

        {/* Find Stories / Explore the Lore Button */}
        <Animated.View
          entering={FadeInDown.duration(700).delay(460)}
          style={{ paddingHorizontal: 24, marginTop: 20 }}
        >
          <Pressable
            testID="discover-button"
            onPress={handleDiscover}
            disabled={!canSearch}
            style={[
              {
                borderRadius: RADII.lg,
                overflow: "hidden",
                opacity: canSearch ? 1 : 0.45,
              },
              canSearch ? SHADOWS.button : {},
            ]}
          >
            <LinearGradient
              colors={
                canSearch
                  ? searchMode === "fictional"
                    ? ["#2A1E4A", "#4A2080"]
                    : [COLORS.accentBrown, "#2A1508"]
                  : [COLORS.surface, COLORS.surface]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                paddingVertical: 18,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: RADII.lg,
                borderWidth: canSearch ? 0 : 1,
                borderColor: COLORS.border,
                flexDirection: "row",
                gap: 10,
              }}
            >
              {searchMode === "fictional" ? (
                <Sparkles size={18} color={canSearch ? "#C9A227" : COLORS.textMuted} />
              ) : (
                <Feather size={18} color={canSearch ? COLORS.accentGoldLight : COLORS.textMuted} />
              )}
              <Text
                style={{
                  fontFamily: FONTS.serif,
                  fontSize: 17,
                  color: canSearch ? "#FAF6EE" : COLORS.textMuted,
                  letterSpacing: 0.5,
                }}
              >
                {canSearch
                  ? searchMode === "fictional"
                    ? "Explore the Lore"
                    : "Find Stories"
                  : "Choose a location above"}
              </Text>
            </LinearGradient>
          </Pressable>
          {canSearch ? (
            <Text
              style={{
                color: COLORS.textMuted,
                fontSize: 11,
                textAlign: "center",
                marginTop: 8,
                letterSpacing: 0.5,
                fontStyle: "italic",
              }}
            >
              {searchMode === "fictional"
                ? "Explore myths, legends, and beloved fictional worlds"
                : "We'll find the closest real stories automatically"}
            </Text>
          ) : null}
        </Animated.View>

        {/* Local Lore Button — real mode + canSearch only */}
        {searchMode === "real" && canSearch ? (
          <Animated.View
            entering={FadeInDown.duration(700).delay(490)}
            style={{ paddingHorizontal: 24, marginTop: 12 }}
          >
            <Text
              style={{
                fontSize: 12,
                color: COLORS.textMuted,
                textAlign: "center",
                marginBottom: 12,
                fontStyle: "italic",
                letterSpacing: 0.5,
              }}
            >
              {"— or —"}
            </Text>
            <Pressable
              testID="local-lore-button"
              onPress={handleLocalLore}
              style={[
                {
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 9,
                  paddingVertical: 16,
                  borderRadius: RADII.lg,
                  backgroundColor: COLORS.card,
                  borderWidth: 1.5,
                  borderColor: COLORS.accentBrown,
                },
                SHADOWS.card,
              ]}
            >
              <BookOpen size={17} color={COLORS.accentBrown} />
              <Text
                style={{
                  fontFamily: FONTS.serif,
                  fontSize: 16,
                  color: COLORS.accentBrown,
                  letterSpacing: 0.4,
                }}
              >
                Uncover Local Lore
              </Text>
            </Pressable>
          </Animated.View>
        ) : null}

        {/* Story Trails Section */}
        <Animated.View entering={FadeInDown.duration(700).delay(520)}>
          <View style={{ marginHorizontal: 24, marginTop: 36, marginBottom: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: "700",
                  color: COLORS.textMuted,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                }}
              >
                Curated Collections
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
            </View>
            <Text
              style={{
                fontFamily: FONTS.serif,
                fontSize: 24,
                color: COLORS.textPrimary,
                letterSpacing: 0.5,
              }}
            >
              Story Trails
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 2, fontStyle: "italic" }}>
              Themed journeys across America
            </Text>
          </View>

          {trailsLoading ? (
            <View style={{ paddingVertical: 40, alignItems: "center", gap: 14 }}>
              <ActivityIndicator color={COLORS.accentBrown} />
              {trailsStage === "waking" || trailsStage === "stillWorking" ? (
                <Text
                  testID="trails-waking-notice"
                  style={{
                    fontSize: 12,
                    color: COLORS.textMuted,
                    textAlign: "center",
                    paddingHorizontal: 44,
                    lineHeight: 18,
                  }}
                >
                  Waking up the story server — free hosting sleeps when idle, so
                  the first load can take up to a minute.
                </Text>
              ) : null}
            </View>
          ) : trailsError ? (
            <View
              testID="trails-error-state"
              style={{
                marginHorizontal: 24,
                paddingVertical: 24,
                paddingHorizontal: 20,
                alignItems: "center",
                gap: 12,
                backgroundColor: COLORS.card,
                borderRadius: RADII.lg,
                borderWidth: 1,
                borderColor: COLORS.border,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  color: COLORS.textSecondary,
                  textAlign: "center",
                  lineHeight: 19,
                }}
              >
                {isOffline
                  ? "You're offline, so trails can't load. Your saved stories are still available."
                  : "Couldn't load Story Trails. The server may be waking up."}
              </Text>
              <Pressable
                testID="trails-retry-button"
                onPress={handleRetryTrails}
                disabled={wakingForTrails}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: RADII.pill,
                  backgroundColor: COLORS.accentBrown,
                  opacity: wakingForTrails ? 0.6 : 1,
                }}
              >
                {wakingForTrails ? (
                  <ActivityIndicator size="small" color="#FAF6EE" />
                ) : (
                  <RefreshCw size={13} color="#FAF6EE" />
                )}
                <Text style={{ color: "#FAF6EE", fontWeight: "700", fontSize: 13 }}>
                  {wakingForTrails ? "Reconnecting…" : "Retry"}
                </Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 24, gap: 16 }}
              style={{ flexGrow: 0 }}
            >
              {(trails ?? []).map((trail) => (
                <Pressable
                  key={trail.id}
                  testID={`trail-card-${trail.id}`}
                  onPress={() => handleTrailPress(trail.id)}
                  style={[
                    { width: 200, borderRadius: RADII.xl, overflow: "hidden" },
                    SHADOWS.cardMd,
                  ]}
                >
                  <LinearGradient
                    colors={[
                      trail.color || COLORS.accentBrown,
                      `${trail.color || COLORS.accentBrown}CC`,
                      "#1E120880",
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.3, y: 1 }}
                    style={{ padding: 20, height: 190, justifyContent: "space-between" }}
                  >
                    <View
                      style={{
                        position: "absolute",
                        top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: "rgba(0,0,0,0.22)",
                      }}
                    />
                    <View>
                      <Text style={{ fontSize: 32, marginBottom: 10 }}>{trail.icon || "📖"}</Text>
                      <Text
                        style={{
                          fontFamily: FONTS.serif,
                          fontSize: 18,
                          color: "#FFFFFF",
                          lineHeight: 24,
                        }}
                        numberOfLines={2}
                      >
                        {trail.title}
                      </Text>
                      {trail.description ? (
                        <Text
                          style={{
                            fontSize: 11,
                            color: "#FFFFFFAA",
                            marginTop: 4,
                            lineHeight: 15,
                          }}
                          numberOfLines={2}
                        >
                          {trail.description}
                        </Text>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <MapPin size={11} color="#FFFFFFCC" />
                        <Text style={{ fontSize: 12, color: "#FFFFFFCC", fontWeight: "600", letterSpacing: 0.5 }}>
                          {trail.items.length} {trail.items.length === 1 ? "story" : "stories"}
                        </Text>
                      </View>
                      <ChevronRight size={16} color="#FFFFFFCC" />
                    </View>
                  </LinearGradient>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {!trailsLoading && !trailsError && (trails ?? []).length === 0 ? (
            <View style={{ paddingVertical: 40, alignItems: "center" }}>
              <Text style={{ fontSize: 14, color: COLORS.textMuted, fontStyle: "italic" }}>
                No trails available yet
              </Text>
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>
    </View>
  );
}
