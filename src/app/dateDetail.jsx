import { useContext, useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import {
  Stack,
  useLocalSearchParams,
  router,
  useFocusEffect,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { format, isValid, parseISO } from "date-fns";

import { AppText } from "../components/AppText";
import DateSummary from "../components/DateSummary";
import { loadDiary, saveDiary } from "../storage/diaryStorage";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";
import { textStyle } from "../theme/typography";

export default function DateDetailScreen() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;

  // 기록 탭에서 넘겨준 날짜로 일기를 찾는다.
  const { date } = useLocalSearchParams();
  const dateKey = typeof date === "string" ? date : "";
  const selectedDate = parseISO(dateKey);
  const validDate = isValid(selectedDate);
  const isFuture = dateKey > format(new Date(), "yyyy-MM-dd");

  const [diaries, setDiaries] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!validDate) return;

      let active = true;

      async function loadSavedDiaries() {
        try {
          const saved = await loadDiary();
          if (active) setDiaries(saved.diaries);
        } catch {
          if (active) setLoadFailed(true);
        }
      }

      loadSavedDiaries();

      return () => {
        active = false;
      };
    }, [validDate]),
  );

  async function deleteDiary() {
    try {
      const saved = await loadDiary();
      delete saved.diaries[dateKey];

      await saveDiary(saved);
      setDiaries(saved.diaries);
    } catch {
      Alert.alert("일기를 삭제하지 못했어요.", "다시 시도해 주세요.");
    }
  }

  function confirmDelete() {
    Alert.alert("일기 삭제", "이날의 일기를 삭제할까요?", [
      { text: "취소", style: "cancel" },
      { text: "삭제", style: "destructive", onPress: deleteDiary },
    ]);
  }

  let message = "";

  if (!validDate) {
    message = "선택한 날짜를 확인할 수 없어요.";
  } else if (loadFailed) {
    message = "기록을 불러오지 못했어요.";
  } else if (diaries === null) {
    message = "기록을 불러오는 중이에요.";
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "기록 자세히 보기",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: textStyle("bodyLgBold"),
          headerShadowVisible: false,
        }}
      />
      <StatusBar style={isNight ? "light" : "dark"} />

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {message ? (
          <AppText variant="bodySm" style={{ color: colors.text }}>
            {message}
          </AppText>
        ) : (
          <>
            <AppText variant="bodyLgBold" style={{ color: colors.text }}>
              {format(selectedDate, "yyyy년 M월 d일")}
            </AppText>

            <DateSummary
              diary={diaries[dateKey]}
              isFuture={isFuture}
              colors={colors}
              showFullText
              diaryActions={
                !isFuture && (
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "flex-end",
                      gap: 12,
                    }}
                  >
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: "/editDiary",
                          params: { date: dateKey },
                        })
                      }
                      style={{ padding: 8 }}
                    >
                      <AppText
                        variant="bodySmBold"
                        style={{ color: colors.text }}
                      >
                        수정
                      </AppText>
                    </Pressable>
                    {diaries[dateKey] && (
                      <Pressable onPress={confirmDelete} style={{ padding: 8 }}>
                        <AppText
                          variant="bodySmBold"
                          style={{ color: colors.text }}
                        >
                          삭제
                        </AppText>
                      </Pressable>
                    )}
                  </View>
                )
              }
            />
          </>
        )}
      </ScrollView>
    </>
  );
}
