import { useContext, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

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

  const [mood, setMood] = useState(null);
  const [diary, setDiary] = useState("");
  const [letter, setLetter] = useState("");

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.background, paddingBottom: 50 }}
    >
      <StatusBar style={isNight ? "light" : "dark"} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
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
                onPress={() => setMood(label)}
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
          />
        </View>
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
          />

          <AppText variant="bodySm" style={{ color: colors.text }}>
            기상 미션을 완료하면 열리는 편지예요.
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled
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
            저장하기
          </AppText>
        </Pressable>
        <AppText
          variant="bodyXs"
          style={{ color: `${colors.text}B3`, textAlign: "center" }}
        >
          일기와 기상 메시지 두 가지 중 한 가지만 적어도 괜찮아요.
        </AppText>
      </ScrollView>
    </View>
  );
}
