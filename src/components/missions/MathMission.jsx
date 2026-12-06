//계산 미션
import { useState } from "react";
import { Pressable } from "react-native";

import { AppText, AppTextInput } from "../AppText";

// min과 max를 모두 포함해서 정수 하나를 뽑음
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomOperand() {
  // 한 자리와 두 자리 계산 중 먼저 고른 뒤, 해당 범위에서 숫자를 뽑음
  return Math.random() < 0.5 ? randomInt(1, 9) : randomInt(10, 99);
}

function makeProblem() {
  const operation = randomInt(0, 2); //0: 덧셈, 1: 뺄셈, 2:곱셈

  // 곱셈은 작은 구구단 문제로 제한
  if (operation === 2) {
    const a = randomInt(2, 9);
    const b = randomInt(2, 5);
    return { question: `${a} × ${b} = ?`, answer: a * b };
  }

  // 덧셈과 뺄셈은 숫자를 두 개 쓸지 세 개 쓸지 선택
  const threeTerms = Math.random() < 0.5;

  if (operation === 0) {
    const a = randomOperand();
    const b = randomOperand();

    if (!threeTerms) {
      return { question: `${a} + ${b} = ?`, answer: a + b };
    }

    const c = randomOperand();
    return { question: `${a} + ${b} + ${c} = ?`, answer: a + b + c };
  }

  // 세 항이면 마지막에 한 번 더 뺄 수 있도록 a - b를 최소 1로 만듦
  const a = Math.max(threeTerms ? 2 : 1, randomOperand());
  const b = randomInt(1, threeTerms ? a - 1 : a);

  if (!threeTerms) {
    return { question: `${a} − ${b} = ?`, answer: a - b };
  }

  // 남은 값만큼만 빼서 결과가 음수가 되지 않게 함
  const c = randomInt(1, a - b); //c 최대 a-b
  return { question: `${a} − ${b} − ${c} = ?`, answer: a - b - c };
}

export default function MathMission({ onPass, colors }) {
  // 답을 입력해도 문제가 바뀌지 않도록 처음에 한 번만 만듦
  const [problem] = useState(makeProblem);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  function checkAnswer() {
    //정답 확인
    const text = input.trim(); //공백 제거

    // 숫자만 입력했는지 확인한 뒤 문자열을 Number로 바꿔 정답과 비교
    if (/^\d+$/.test(text) && Number(text) === problem.answer) {
      onPass();
    } else {
      setError("다시 계산해 보세요.");
    }
  }

  return (
    <>
      <AppText variant="bodyLgBold" style={{ color: colors.text }}>
        {problem.question}
      </AppText>
      <AppTextInput
        value={input}
        onChangeText={(text) => {
          setInput(text);
          setError("");
        }}
        placeholder="정답 입력"
        placeholderTextColor={colors.letterPlaceholder}
        keyboardType="number-pad"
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
        disabled={input.trim() === ""}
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
