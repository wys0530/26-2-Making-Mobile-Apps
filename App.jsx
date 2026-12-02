import { useEffect, useState } from "react";
import { AppState, StyleSheet, Image, View, Pressable } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { format, parseISO, subDays } from "date-fns";

import { AppText } from "./src/components/AppText";
import { dayColors, nightColors } from "./src/theme/colors";
import { useAppFonts } from "./src/theme/typography";

const months = [
  "1월",
  "2월",
  "3월",
  "4월",
  "5월",
  "6월",
  "7월",
  "8월",
  "9월",
  "10월",
  "11월",
  "12월",
];
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

LocaleConfig.locales.ko = {
  monthNames: months,
  monthNamesShort: months,
  dayNames: weekdays.map((day) => `${day}요일`),
  dayNamesShort: weekdays,
  today: "오늘",
};
LocaleConfig.defaultLocale = "ko";

function isNightTime() {
  //현재 시를 기준으로 밤인지 판단
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
}

export default function App() {
  useAppFonts();
  const [isNight, setIsNight] = useState(isNightTime);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [visibleMonth, setVisibleMonth] = useState(() =>
    format(selectedDate, "yyyy-MM-dd"),
  );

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

  //현재 시간에 따라 컬러 및 로고 설정
  const colors = isNight ? nightColors : dayColors;
  const logo = isNight
    ? require("./assets/logoNight.png")
    : require("./assets/logoDay.png");

  const today = new Date();
  const selectedKey = format(selectedDate, "yyyy-MM-dd");

  // 일기만, 편지만, 둘 다 있는 날짜를 확인하기 위한 임시 데이터
  const diaryDates = [
    format(subDays(today, 1), "yyyy-MM-dd"),
    format(subDays(today, 3), "yyyy-MM-dd"),
  ];

  const receivedLetterDates = [
    format(subDays(today, 2), "yyyy-MM-dd"),
    format(subDays(today, 3), "yyyy-MM-dd"),
  ];
  const certificationDates = [
    format(subDays(today, 1), "yyyy-MM-dd"),
    format(subDays(today, 3), "yyyy-MM-dd"),
  ];

  //범례 색지정
  const diaryDot = {
    key: "diary",
    color: isNight ? "#D8B4FE" : "#6D28A8",
    selectedDotColor: "#6D28A8",
  };
  const letterDot = {
    key: "letter",
    color: isNight ? "#7EE2C6" : "#08766A",
    selectedDotColor: "#08766A",
  };
  const certificationDot = {
    key: "certification",
    color: isNight ? "#FDBA74" : "#9A3412",
    selectedDotColor: "#9A3412",
  };

  const markedDates = {};

  for (const date of new Set([
    ...diaryDates,
    ...receivedLetterDates,
    ...certificationDates,
  ])) {
    const dots = [];
    if (diaryDates.includes(date)) dots.push(diaryDot);
    if (receivedLetterDates.includes(date)) dots.push(letterDot);
    if (certificationDates.includes(date)) dots.push(certificationDot);

    markedDates[date] = { dots };
  }

  markedDates[selectedKey] = {
    ...markedDates[selectedKey],
    selected: true,
    selectedColor: colors.accent,
    selectedTextColor: "#171717",
  };

  //오늘 날짜로 이동하는 함수
  function goToToday() {
    const today = new Date();
    setVisibleMonth(format(today, "yyyy-MM-dd"));
    setSelectedDate(today);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[styles.screen, { backgroundColor: colors.background }]}
      >
        <StatusBar style={isNight ? "light" : "dark"} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Image
              source={logo}
              style={{ width: 180, height: 60 }}
              resizeMode="contain"
            />
            <AppText
              variant="bodyMdBold"
              style={{ color: colors.text, marginLeft: 5 }}
            >
              {isNight
                ? "오늘의 내가, 내일의 나에게"
                : "어제의 내가, 오늘의 나에게"}
            </AppText>
          </View>
        </View>

        {/*달력 영역 */}
        <View
          style={{
            marginVertical: 20,
            backgroundColor: colors.cardBackground,
            padding: 10,
            borderRadius: 10,
            justifyContent: "space-between",
            minHeight: 436,
          }}
        >
          <View style={{ width: "100%" }}>
            <Calendar
              key={`${isNight}`}
              initialDate={visibleMonth}
              onMonthChange={({ dateString }) => setVisibleMonth(dateString)}
              onDayPress={({ dateString }) =>
                setSelectedDate(parseISO(dateString))
              }
              monthFormat="yyyy년 M월"
              hideExtraDays
              markingType="multi-dot"
              markedDates={markedDates}
              theme={{
                calendarBackground: colors.cardBackground,
                dayTextColor: colors.text,
                monthTextColor: colors.text,
                textSectionTitleColor: colors.text,
                arrowColor: colors.accent,
                todayTextColor: colors.text,
                todayBackgroundColor: `${colors.accent}26`,
                textDayFontFamily: "Pretendard",
                textMonthFontFamily: "Pretendard",
                textDayHeaderFontFamily: "Pretendard",
                textMonthFontSize: 18,
                textDayFontWeight: "400",
                textMonthFontWeight: "800",
                textDayHeaderFontWeight: "800",
              }}
              style={{ paddingLeft: 0, paddingRight: 0 }}
            />
          </View>

          {/* 범례 및 '오늘' 버튼*/}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
              paddingHorizontal: 15,
              paddingBottom: 10,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                gap: 15,
                paddingBottom: 5,
              }}
            >
              <AppText variant="bodyXs" style={{ color: colors.text }}>
                <AppText variant="caption" style={{ color: diaryDot.color }}>
                  ●
                </AppText>
                {" 일기"}
              </AppText>
              <AppText variant="bodyXs" style={{ color: colors.text }}>
                <AppText variant="caption" style={{ color: letterDot.color }}>
                  ●
                </AppText>
                {" 기상 메시지"}
              </AppText>
              <AppText variant="bodyXs" style={{ color: colors.text }}>
                <AppText
                  variant="caption"
                  style={{ color: certificationDot.color }}
                >
                  ●
                </AppText>
                {" 기상 인증"}
              </AppText>
            </View>

            {/* 글꼴 및 스타일 지정을 위해 button 대신 pressable을 사용했습니다. */}
            <Pressable
              style={{
                backgroundColor: `${colors.accent}26`,
                width: 44,
                height: 44,
                borderRadius: 100,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <AppText
                onPress={goToToday}
                style={{ color: colors.text }}
                variant="bodySm"
              >
                오늘
              </AppText>
            </Pressable>
          </View>
        </View>

        <AppText variant="bodyLg" style={{ color: colors.text }}>
          {selectedDate.getFullYear()}년 {selectedDate.getMonth() + 1}월{" "}
          {selectedDate.getDate()}일
        </AppText>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
});
