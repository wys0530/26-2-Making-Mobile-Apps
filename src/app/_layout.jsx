import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { AppState } from "react-native";

import { textStyle, useAppFonts } from "../theme/typography";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";

function isNightTime() {
  //현재 시를 기준으로 밤인지 판단
  const hour = new Date().getHours();
  return hour < 16 || hour >= 18;
}

export default function RootLayout() {
  useAppFonts();
  const [isNight, setIsNight] = useState(isNightTime);
  const colors = isNight ? nightColors : dayColors;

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
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="diary"
          options={{
            title: "일기 & 기상 메시지",
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerTitleStyle: textStyle("bodyLgBold"),
            headerShadowVisible: false,
          }}
        />
      </Stack>
    </NightModeContext.Provider>
  );
}
