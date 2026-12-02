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

      <Tabs.Screen
        name="diaryRedirect"
        listeners={{
          tabPress: (event) => {
            // 현재 탭을 유지한 채 바깥 Stack에 작성 화면 열기 위해 이벤트 리스터 사용
            event.preventDefault();
            router.push("/diary");
          },
        }}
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
  );
}
