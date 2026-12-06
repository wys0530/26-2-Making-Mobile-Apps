import { useContext } from "react";
import { Tabs, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { textStyle } from "../../theme/typography";
import { dayColors, nightColors, NightModeContext } from "../../theme/colors";

export default function TabLayout() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;
  const { bottom: bottomInset } = useSafeAreaInsets(); //하단 안전영역 계산

  return (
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
      screenLayout={({ children }) => (
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: colors.background,
          }}
        >
          {children}
        </SafeAreaView>
      )}
    >
      {/* 기록 탭(홈) */}
      <Tabs.Screen
        name="index"
        options={{
          title: "기록",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-clear-outline" color={color} size={size} />
          ),
          tabBarItemStyle: { paddingTop: 6 },
        }}
      />

      {/* 가운데 + 버튼 */}
      <Tabs.Screen
        name="diaryRedirect" // "/diary"는 (tabs) 바깥에 있어 name 등록 불가
        listeners={{
          tabPress: (event) => {
            event.preventDefault(); //기본 탭 전환 막기 (이동 전 보던 탭 유지)
            router.push("/diary"); //현재 화면 위에 작성 화면 열기(뒤로 가면 기존 탭 복귀)
          },
        }}
        options={{
          tabBarLabel: () => null,
          tabBarIcon: () => (
            //아이콘 자리에 디자인 버튼 추가(+)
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

      {/* 통계 탭 */}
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
  );
}
