import { useEffect, useState } from "react";
import { textStyle, useAppFonts } from "../theme/typography";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppState, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { dayColors, nightColors, NightModeContext } from "../theme/colors";

function isNightTime() {
  //현재 시를 기준으로 밤인지 판단
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
}

export default function RootLayout() {
  useAppFonts();
  const [isNight, setIsNight] = useState(isNightTime);
  const colors = isNight ? nightColors : dayColors;
  const { bottom: bottomInset } = useSafeAreaInsets(); //하단 안전영역 계산

  //30초마다, 그리고 앱으로 돌아올 때의 현재 시간에 맞춰 테마 갱신.
  useEffect(() => {
    const updateTheme = () => setIsNight(isNightTime());
    const timer = setInterval(updateTheme, 30_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        updateTheme();
      }
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return (
    <NightModeContext.Provider value={isNight}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.letterAccent,
          tabBarLabelStyle: textStyle("captionBold"),
          tabBarStyle: {
            height: 65 + bottomInset,
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "#ffffff",
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            borderTopWidth: 0,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "기록",
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="calendar-clear-outline"
                color={color}
                size={size}
              />
            ),
            tabBarItemStyle: { paddingTop: 6 },
          }}
        />
        <Tabs.Screen
          name="diary"
          options={{
            tabBarLabel: () => null,
            tabBarIcon: () => (
              <View
                style={{
                  width: 65,
                  height: 65,
                  borderRadius: 100,
                  backgroundColor: colors.writeButtonBackground,
                  alignItems: "center",
                  justifyContent: "center",
                  transform: [{ translateY: -12 }],
                  boxShadow: `0px 0px 14px 2px ${colors.writeButtonShadow}`,
                }}
              >
                <Ionicons name="add" color={colors.writeButtonIcon} size={26} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="stats"
          options={{
            title: "통계",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="stats-chart-outline" color={color} size={size} />
            ),
            tabBarItemStyle: { paddingTop: 6 },
          }}
        />
      </Tabs>
    </NightModeContext.Provider>
  );
}
