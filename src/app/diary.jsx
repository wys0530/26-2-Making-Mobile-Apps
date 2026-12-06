import { useContext, useEffect, useState } from "react";
import { useHeaderHeight } from "expo-router/react-navigation";
import {
  Alert,
  Pressable,
  ScrollView,
  View,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { format } from "date-fns";

import { loadDiary, saveDiary } from "../storage/diaryStorage";
import { AppText, AppTextInput } from "../components/AppText";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";

const moods = [
  { emoji: "😄", label: "아주 좋음" },
  { emoji: "🙂", label: "좋음" },
  { emoji: "😐", label: "보통" },
  { emoji: "🙁", label: "나쁨" },
  { emoji: "😢", label: "아주 나쁨" },
];

export default function DiaryScreen() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;
  const headerHeight = useHeaderHeight();

  const [mood, setMood] = useState(null);
  const [moodEmoji, setMoodEmoji] = useState("");
  const [diary, setDiary] = useState("");
  const [letter, setLetter] = useState("");
  const [dateKey] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [loadedWriting, setLoadedWriting] = useState(null);
  const [saving, setSaving] = useState(false);

  //오늘 일기와 미개봉 기상메시지를 읽고, 저장 전 비교할 원본 보관
  useEffect(() => {
    let active = true;

    async function loadWriting() {
      try {
        const { diaries, pendingLetter } = await loadDiary();
        if (!active) return;

        const savedDiary = diaries[dateKey];
        const writing = {
          mood: savedDiary?.mood ?? null,
          emoji: savedDiary ? savedDiary.emoji : "",
          diary: savedDiary?.body ?? "",
          letter: pendingLetter,
        };

        setMood(writing.mood);
        setMoodEmoji(writing.emoji);
        setDiary(writing.diary);
        setLetter(writing.letter);
        setLoadedWriting(writing);
      } catch {
        if (active) {
          Alert.alert(
            "기록을 불러오지 못했어요",
            "작성 화면을 다시 열어 주세요.",
          );
        }
      }
    }
    loadWriting();

    return () => {
      active = false;
    };
  }, [dateKey]);

  //일기와 기상 메시지의 변경 여부를 따로 확인하고 변경된 항목만 저장
  async function handleSave() {
    if (!loadedWriting || saving) return;

    const body = diary.trim();
    const message = letter.trim();
    const diaryChanged =
      body !== "" &&
      (body !== loadedWriting.diary || mood !== loadedWriting.mood);
    const letterChanged = message !== loadedWriting.letter;

    if (diaryChanged && !mood) {
      Alert.alert("일기의 감정을 골라 주세요.");
      return;
    }

    if (!diaryChanged && !letterChanged) {
      Alert.alert("저장할 새 내용이 없어요.");
      return;
    }

    setSaving(true);

    try {
      const diaryData = await loadDiary();

      if (diaryChanged) {
        diaryData.diaries[dateKey] = { mood, emoji: moodEmoji, body };
      }

      if (letterChanged) {
        diaryData.pendingLetter = message;
      }

      await saveDiary(diaryData);
    } catch {
      Alert.alert("저장하지 못했어요", "다시 시도해 주세요.");
      return;
    } finally {
      setSaving(false);
    }

    router.back();
  }

  //키보드가 올라와도 입력 영역 가리지 않도록 KeyboardAoidingView를 사용
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar style={isNight ? "light" : "dark"} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 오늘의 일기: 감정 선택과 본문 입력 */}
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
              오늘의 일기
            </AppText>
            <AppText variant="bodySm" style={{ color: colors.text }}>
              오늘 하루, 나의 마음은 어땠나요?
            </AppText>
            <AppText variant="caption" style={{ color: colors.text }}>
              일기는 나중에 다시 작성하거나 수정할 수 있어요.
            </AppText>
          </View>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            {moods.map(({ emoji, label }) => (
              <Pressable
                key={label}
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
            placeholder="오늘 기억하고 싶은 일을 적어보세요."
            placeholderTextColor={`${colors.text}99`}
            value={diary}
            onChangeText={setDiary}
            style={{
              minHeight: 112,
              padding: 12,
              borderRadius: 12,
              textAlignVertical: "top",
              color: colors.text,
              backgroundColor: colors.background,
            }}
            editable={loadedWriting !== null && !saving}
          />
        </View>
        {/* 기상 메시지: 미개봉 메시지 작성·수정 */}ㄴ
        <View
          style={{
            borderRadius: 16,
            padding: 16,
            gap: 12,
            backgroundColor: colors.cardBackground,
          }}
        >
          <AppText variant="bodyLgBold" style={{ color: colors.text }}>
            내일의 나에게 전하는 기상 메시지
          </AppText>

          <AppTextInput
            multiline
            placeholder={
              "내일 아침에 읽고 싶은 말을 남겨보세요.\n친구를 응원하듯, 나 자신도 응원해주세요!"
            }
            placeholderTextColor={colors.letterPlaceholder}
            value={letter}
            onChangeText={setLetter}
            style={{
              minHeight: 112,
              padding: 12,
              borderRadius: 12,
              textAlignVertical: "top",
              backgroundColor: colors.letterBackground,
              color: colors.text,
            }}
            editable={loadedWriting !== null && !saving}
          />
          <AppText variant="bodySm" style={{ color: colors.text }}>
            기상 미션을 완료하면 열리는 편지예요.
          </AppText>
        </View>
        <Pressable
          disabled={!loadedWriting || saving}
          onPress={handleSave}
          style={{
            height: 48,
            borderRadius: 50,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.accent,
            marginTop: 15,
          }}
        >
          <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
            {loadedWriting?.diary ? "수정하기" : "저장하기"}
          </AppText>
        </Pressable>
        <AppText
          variant="bodyXs"
          style={{ color: `${colors.text}B3`, textAlign: "center" }}
        >
          일기와 기상 메시지 두 가지 중 한 가지만 적어도 괜찮아요.
        </AppText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
