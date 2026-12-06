import { useContext, useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { format, isValid, parseISO } from "date-fns";

import { AppText, AppTextInput } from "../components/AppText";
import { loadDiary, saveDiary } from "../storage/diaryStorage";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";
import { textStyle } from "../theme/typography";

const moods = [
  { emoji: "😄", label: "아주 좋음" },
  { emoji: "🙂", label: "좋음" },
  { emoji: "😐", label: "보통" },
  { emoji: "🙁", label: "나쁨" },
  { emoji: "😢", label: "아주 나쁨" },
];

export default function EditDiary() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;

  // 상세 화면에서 넘겨준 날짜로 수정할 일기를 찾음
  const { date } = useLocalSearchParams();
  const dateKey = typeof date === "string" ? date : "";
  const selectedDate = parseISO(dateKey);
  const canEdit = isValid(selectedDate);

  const [mood, setMood] = useState(null);
  const [moodEmoji, setMoodEmoji] = useState("");
  const [diary, setDiary] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  // 전달받은 날자의 일기를 읽어 입력 상태에 반영
  useEffect(() => {
    if (!canEdit) return;

    let active = true;

    async function loadSavedDiary() {
      try {
        const saved = await loadDiary();
        if (!active) return;

        const savedDiary = saved.diaries[dateKey];

        setMood(savedDiary?.mood ?? null);
        setMoodEmoji(savedDiary?.emoji ?? "");
        setDiary(savedDiary?.body ?? "");
        setLoaded(true);
      } catch {
        if (active) {
          Alert.alert("일기를 불러오지 못했어요.");
        }
      }
    }

    loadSavedDiary();

    return () => {
      active = false;
    };
  }, [canEdit, dateKey]);

  //감정과 일기 본문 확인 후 선택한 날짜의 일기만 저장
  async function handleSave() {
    if (!canEdit || !loaded || saving) return;

    const body = diary.trim();

    if (!mood || !body) {
      Alert.alert("감정을 고르고 일기 내용을 입력해 주세요.");
      return;
    }

    setSaving(true);

    try {
      const saved = await loadDiary();

      // 선택한 날짜의 일기만 덮어쓰기
      saved.diaries[dateKey] = { mood, emoji: moodEmoji, body };
      await saveDiary(saved);
    } catch {
      Alert.alert("일기를 수정하지 못했어요.", "다시 시도해 주세요.");
      return;
    } finally {
      setSaving(false);
    }

    router.back();
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.background, paddingBottom: 50 }}
    >
      <Stack.Screen
        options={{
          title: "일기 수정",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: textStyle("bodyLgBold"),
          headerShadowVisible: false,
        }}
      />
      <StatusBar style={isNight ? "light" : "dark"} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, padding: 20, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 날짜가 유효할 때만 감정·일기 입력 폼 표시 */}
        {canEdit && (
          <>
            <View
              style={{
                borderRadius: 16,
                padding: 16,
                gap: 15,
                backgroundColor: colors.cardBackground,
              }}
            >
              <View style={{ gap: 3 }}>
                <AppText variant="bodyLgBold" style={{ color: colors.text }}>
                  {format(selectedDate, "yyyy년 M월 d일")}
                </AppText>
                <AppText variant="bodySm" style={{ color: colors.text }}>
                  그날의 마음은 어땠나요?
                </AppText>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                {moods.map(({ emoji, label }) => (
                  <Pressable
                    key={label}
                    disabled={!loaded || saving}
                    onPress={() => {
                      setMood(label);
                      setMoodEmoji(emoji);
                    }}
                    style={{
                      minWidth: 56,
                      minHeight: 56,
                      borderRadius: 10,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor:
                        mood === label ? `${colors.accent}33` : undefined,
                    }}
                  >
                    <AppText variant="heading">{emoji}</AppText>
                    <AppText variant="bodyXs" style={{ color: colors.text }}>
                      {label}
                    </AppText>
                  </Pressable>
                ))}
              </View>

              <AppTextInput
                multiline
                placeholder="이날 기억하고 싶은 일을 적어보세요."
                placeholderTextColor={`${colors.text}99`}
                value={diary}
                onChangeText={setDiary}
                editable={loaded && !saving}
                style={{
                  minHeight: 112,
                  padding: 12,
                  borderRadius: 12,
                  textAlignVertical: "top",
                  color: colors.text,
                  backgroundColor: colors.background,
                }}
              />
            </View>

            <Pressable
              disabled={!loaded || saving}
              onPress={handleSave}
              style={{
                height: 48,
                borderRadius: 50,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.accent,
                marginTop: "auto",
              }}
            >
              <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
                수정하기
              </AppText>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}
