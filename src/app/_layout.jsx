import { useEffect, useState } from "react";
import {
  Stack,
  router,
  useNavigationContainerRef,
  usePathname,
  useRootNavigationState,
} from "expo-router";
import { AppState } from "react-native";

import {
  getDueWakeDate,
  listenToWakeNotificationTap,
  showWakeNotificationsInForeground,
} from "../notifications/wakeNotifications";
import { loadDiary } from "../storage/diaryStorage";
import { loadWakeSettings } from "../storage/wakeSettingsStorage";

import { textStyle, useAppFonts } from "../theme/typography";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";

function isNightTime() {
  //현재 시를 기준으로 밤인지 판단
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
}

export default function RootLayout() {
  useAppFonts();
  const pathname = usePathname(); //현재 화면 주소
  const navigation = useNavigationContainerRef();
  const navigationKey = useRootNavigationState()?.key;
  const [isNight, setIsNight] = useState(isNightTime); //테마 결정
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

  // 기기 테스트 화면은 자체 알림 표시 방식 사용. 그 외 화면에서는 기상 알림 표시 설정
  useEffect(() => {
    if (pathname !== "/deviceTest") showWakeNotificationsInForeground();
  }, [pathname]);

  useEffect(() => {
    if (!navigationKey) return; //루트 내비게이션 키가 준비되면 미션 진입 확인 시작

    let mounted = true;
    let checking = false;

    //
    async function openWakeMission() {
      if (checking || navigation.getCurrentRoute()?.name === "wakeMission")
        return;

      checking = true;
      try {
        const settings = await loadWakeSettings();
        const date = getDueWakeDate(settings);
        if (!date) return; //오늘 기상 알림 예약 시간 지났으면

        const saved = await loadDiary(); //해당 날짜 미션 상태를 확인. (아직 미션 안 했는지)
        const status = saved.wakeMissions[date]?.status;
        if (status === "completed" || status === "skipped") return;

        // 값을 읽는 동안 홈으로 나가거나 날짜가 바뀌었으면 다음 진입 때 다시 확인
        if (
          !mounted ||
          (AppState.currentState != null &&
            AppState.currentState !== "active") ||
          !navigation.isReady() ||
          navigation.getCurrentRoute()?.name === "wakeMission" ||
          getDueWakeDate(settings) !== date
        ) {
          return;
        }

        //모든 조건을 통과했으면 기상 미션 화면으로 이동됨
        router.navigate("/wakeMission");
      } catch (error) {
        console.warn("기상 미션 진입 여부를 확인하지 못했어요.", error);
      } finally {
        checking = false;
      }
    }

    // 앱을 처음 열 때와 백그라운드에서 돌아올 때 같은 조건으로 미션 진입 조건을 확인
    openWakeMission();
    const appStateSubscription = AppState.addEventListener(
      "change",
      (state) => {
        if (state === "active") openWakeMission();
      },
    );
    const tapSubscription = listenToWakeNotificationTap(openWakeMission);

    return () => {
      mounted = false;
      appStateSubscription.remove();
      tapSubscription?.remove();
    };
  }, [navigation, navigationKey]);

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
