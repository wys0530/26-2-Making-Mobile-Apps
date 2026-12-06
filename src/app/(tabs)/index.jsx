import { useCallback, useContext, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Image, View, Pressable, ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { format, parseISO } from "date-fns";
import { loadDiary } from "../../storage/diaryStorage";
import { Ionicons } from "@expo/vector-icons";

import { AppText } from "../../components/AppText";
import { dayColors, nightColors, NightModeContext } from "../../theme/colors";
import { useAppFonts } from "../../theme/typography";
import DateSummary from "../../components/DateSummary";
import { MISSION_LABELS } from "../../storage/wakeMissionStorage";
import { hasUpcomingWakeAlarm } from "../../notifications/wakeNotifications";
import {
  formatWakeTime,
  formatRepeatDays,
  loadWakeSettings,
} from "../../storage/wakeSettingsStorage";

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

export default function Index() {
  const [fontsLoaded] = useAppFonts();
  const isNight = useContext(NightModeContext);
  const [selectedDate, setSelectedDate] = useState(() => new Date()); //선택한 날짜
  const [visibleMonth, setVisibleMonth] = useState(() =>
    //달력에서 보는 달
    format(selectedDate, "yyyy-MM-dd"),
  );

  //현재 시간에 따라 컬러 및 로고 설정
  const colors = isNight ? nightColors : dayColors;
  const logo = isNight
    ? require("../../../assets/logoNight.png")
    : require("../../../assets/logoDay.png");

  const today = new Date();
  const selectedKey = format(selectedDate, "yyyy-MM-dd");

  const [diaries, setDiaries] = useState(null);
  const [wakeMissions, setWakeMissions] = useState({});

  // 저장된 일기에서 점을 찍을 날짜와 선택한 날의 일기를 꺼냄
  const diaryDates = diaries === null ? [] : Object.keys(diaries); //일기가 있는 날짜만 저장
  const todayKey = format(today, "yyyy-MM-dd");
  const isFuture = selectedKey > todayKey;

  // 작성 화면에서 뒤로 가면 기존 기록 탭이 다시 보이므로 useEffect(..., [])로는 저장한 일기 날짜 다시 읽지 못함
  //만약 useEffect를 사용하고, 기존 수업 예제대로 refresh 등 더미 요소를 활용할 수 있지만, 이는 작성화면-기록 화면이 상태를 공유해야하여 구현이 더 복잡함
  // useFocusEffect로 기록 탭이 처음 열리거나 다시 활성화될 때 실행됨. 저장소에서 일기 날짜를 읽는다.
  // (useFocusEffect는 내비게이션에서 화면이 활성화될 때마다 지정한 함수를 실행하는 훅)
  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadSavedDiaries() {
        try {
          const saved = await loadDiary(); // 저장한 기록들 읽어오기

          if (active) {
            setDiaries(saved.diaries); //읽어온 것 중 읽기 저장
            setWakeMissions(saved.wakeMissions);
          }
        } catch {
          console.warn("저장한 일기 날짜 로드 실패");
        }
      }
      loadSavedDiaries();

      return () => {
        active = false;
      };
    }, []),
  );

  //알림 설정
  const [nextAlarmText, setNextAlarmText] =
    useState("설정을 불러오는 중이에요.");

  useFocusEffect(
    useCallback(() => {
      let active = true;

      // 알림 예약 상태를 불러와 표시
      async function loadNextAlarm() {
        try {
          const alarm = await loadWakeSettings();
          if (!active) return;

          if (alarm === null) {
            setNextAlarmText("기상 알림 설정하기");
            return;
          }

          const time = formatWakeTime(alarm);
          const repeat = formatRepeatDays(alarm.repeatDays);
          const status = hasUpcomingWakeAlarm(alarm)
            ? `${time} · ${repeat}`
            : alarm.enabled
              ? "예정된 알림 없음"
              : "꺼짐";
          setNextAlarmText(status);
        } catch {
          if (active) setNextAlarmText("알림 설정을 불러오지 못했어요.");
        }
      }

      loadNextAlarm();
      return () => {
        active = false;
      };
    }, []),
  );

  // 완료한 날짜에만 인증 점을 표시하고, 받은 편지가 있으면 편지 점도 표시
  const certificationDates = Object.keys(wakeMissions).filter(
    (date) => wakeMissions[date]?.status === "completed",
  );
  const receivedLetterDates = certificationDates.filter(
    (date) => wakeMissions[date].receivedLetter,
  );

  //선택한 날짜의 상세 카드에 표시할 인증 문구 준비
  const selectedWakeMission = wakeMissions[selectedKey];
  const wakeResult =
    selectedWakeMission?.status === "completed" ? selectedWakeMission : null;
  const certificationText = wakeResult
    ? `${format(new Date(wakeResult.completedAt), "HH시 mm분")}\t | \t ${MISSION_LABELS[wakeResult.mission]} 미션을 수행했어요`
    : undefined;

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

  //기록 종류별 점을 날짜마다 묶고, 선택한 날짜에는 강조 표시를 추가함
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
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 98,
      }}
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
          <Pressable onPress={() => router.push("/deviceTest")}>
            <Image
              source={logo}
              style={{ width: 180, height: 60 }}
              resizeMode="contain"
            />
          </Pressable>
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

      {/*알림 현황*/}
      <Pressable
        onPress={() => router.push("/wakeSettings")}
        style={{
          marginTop: 16,
          padding: 14,
          borderRadius: 10,
          backgroundColor: colors.cardBackground,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          <AppText variant="bodyMdBold" style={{ color: colors.text }}>
            다음 알림
          </AppText>
          <AppText variant="bodyMd" style={{ color: colors.text }}>
            {nextAlarmText}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.text} />
      </Pressable>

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
            key={`${isNight}-${fontsLoaded}`}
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
              ...(fontsLoaded
                ? {
                    textDayFontFamily: "Pretendard",
                    textMonthFontFamily: "Pretendard",
                    textDayHeaderFontFamily: "Pretendard",
                  }
                : {}),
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
              {" 받은 기상 메시지"}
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
            onPress={goToToday}
          >
            <AppText style={{ color: colors.text }} variant="bodySm">
              오늘
            </AppText>
          </Pressable>
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <AppText variant="bodyLg" style={{ color: colors.text }}>
          {selectedDate.getFullYear()}년 {selectedDate.getMonth() + 1}월{" "}
          {selectedDate.getDate()}일
        </AppText>
        {!isFuture && (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/dateDetail",
                params: { date: selectedKey },
              })
            }
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <AppText variant="bodySm" style={{ color: colors.text }}>
              자세히
            </AppText>
            <Ionicons name="chevron-forward" size={16} color={colors.text} />
          </Pressable>
        )}
      </View>

      {/* 일기 로딩이 끝나면 선택한 날짜의 요약 카드 표시 */}
      {diaries !== null && (
        <DateSummary
          diary={diaries[selectedKey]}
          receivedLetter={wakeResult?.receivedLetter || undefined}
          certificationText={certificationText}
          isFuture={isFuture}
          colors={colors}
        />
      )}
    </ScrollView>
  );
}
