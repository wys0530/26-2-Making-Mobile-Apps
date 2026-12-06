// 입력 미션: 문구 똑같이 따라 쓰기
import { useState } from "react";
import { Pressable } from "react-native";

import { AppText, AppTextInput } from "../AppText";

const MISSION_SENTENCES = [
  "이제는 일어나야 할 시간!",
  "용기만 있다면 꿈은 이루어진다.",
  "기운과 끈기는 모든 것을 이겨낸다.",
  "행동은 모든 성공의 기초다.",
  "아침의 작은 긍정적인 생각 하나가 당신의 하루를 바꿀 수 있다.",
];

export default function TypingMission({ onPass, colors }) {
  // 글자를 입력할 때마다 문장이 바뀌지 않도록 처음에 한 번만 뽑음
  const [sentence] = useState(() => {
    const index = Math.floor(Math.random() * MISSION_SENTENCES.length);
    return MISSION_SENTENCES[index];
  });
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  function checkAnswer() {
    // 띄어쓰기와 문장부호까지 보이는 문장과 같은지 확인
    if (input === sentence) {
      onPass();
    } else {
      setError("띄어쓰기와 문장부호까지 맞춰 주세요.");
    }
  }

  return (
    <>
      <AppText variant="bodyLgBold" style={{ color: colors.text }}>
        {sentence}
      </AppText>
      <AppTextInput
        value={input}
        onChangeText={(text) => {
          setInput(text);
          setError("");
        }}
        placeholder="위 문장을 그대로 입력해 주세요"
        placeholderTextColor={colors.letterPlaceholder}
        autoCorrect={false}
        onSubmitEditing={checkAnswer}
        style={{
          minHeight: 48,
          paddingHorizontal: 12,
          borderRadius: 10,
          color: colors.text,
          backgroundColor: colors.background,
        }}
      />
      {error !== "" && (
        <AppText style={{ color: colors.text }}>{error}</AppText>
      )}
      <Pressable
        disabled={input === ""}
        onPress={checkAnswer}
        style={{
          height: 48,
          borderRadius: 50,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.accent,
          opacity: input.trim() === "" ? 0.6 : 1,
        }}
      >
        <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
          {"확인"}
        </AppText>
      </Pressable>
    </>
  );
}
