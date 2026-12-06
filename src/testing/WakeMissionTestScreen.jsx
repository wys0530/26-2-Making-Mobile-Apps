import { useCallback, useContext, useEffect, useState } from "react";
import { Alert, AppState, Button, ScrollView, View } from "react-native";
import { useIsFocused } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { format, isValid, parseISO } from "date-fns";
import { loadDiary, saveDiary } from "../storage/diaryStorage";

import { AppText, AppTextInput } from "../components/AppText";
import MathMission from "../components/missions/MathMission";
import PhotoMission from "../components/missions/PhotoMission";
import ShakeMission from "../components/missions/ShakeMission";
import TypingMission from "../components/missions/TypingMission";
import { MISSION_LABELS } from "../storage/wakeMissionStorage";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";
import {
  clearTestWakeMissions,
  loadTestWakeMission,
  saveTestWakeMission,
} from "./wakeMissionTestStorage";

const MISSION_COMPONENTS = {
  shake: ShakeMission,
  math: MathMission,
  typing: TypingMission,
  photo: PhotoMission,
};

export default function WakeMissionTestScreen() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;
  const isFocused = useIsFocused();
  const { bottom } = useSafeAreaInsets();

  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [mission, setMission] = useState("shake");
  const [run, setRun] = useState(null);
  const [passed, setPassed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [appState, setAppState] = useState(AppState.currentState ?? "active");

  const parsedDate = parseISO(date);
  const validDate =
    isValid(parsedDate) && format(parsedDate, "yyyy-MM-dd") === date;
  const active = isFocused && appState === "active";
  const ink = { color: colors.text };

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!validDate || run) return;

    let current = true;

    async function loadResult() {
      try {
        const saved = await loadTestWakeMission(date);
        if (current) setResult(saved);
      } catch {
        if (current) setError("테스트 기록을 불러오지 못했어요.");
      }
    }

    loadResult();

    return () => {
      current = false;
    };
  }, [date, validDate, run]);

  function startTest() {
    if (!validDate) {
      setError("날짜를 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }

    // 테스트를 시작하면 그때 고른 날짜와 미션을 사용
    setRun({ date, mission });
    setPassed(false);
    setError("");
  }

  // 실제 미션 컴포넌트가 통과 조건을 만족했을 때 호출
  const handlePass = useCallback(() => setPassed(true), []);

  async function saveResult() {
    if (!run || !passed || saving) return;

    setSaving(true);
    setError("");

    try {
      await saveTestWakeMission(run.date, {
        mission: run.mission,
        status: "completed",
        completedAt: Date.now(),
      });

      setRun(null);
    } catch {
      setError("테스트 기록을 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  function confirmClear() {
    Alert.alert("테스트 기록 삭제", "모든 날짜의 테스트 기록을 지울까요?", [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: async () => {
          try {
            await clearTestWakeMissions();
            setResult(null);
            setError("");
          } catch {
            setError("테스트 기록을 삭제하지 못했어요.");
          }
        },
      },
    ]);
  }

  const Mission = run ? MISSION_COMPONENTS[run.mission] : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: 20,
        paddingBottom: bottom + 20,
        gap: 12,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {run ? (
        <>
          <AppText variant="bodyLgBold" style={ink}>
            {run.date} · {MISSION_LABELS[run.mission]}
          </AppText>

          {passed ? (
            <Button
              title={saving ? "저장 중…" : "테스트 기록 저장"}
              onPress={saveResult}
              disabled={saving}
            />
          ) : (
            (run.mission !== "photo" || active) && (
              <Mission active={active} onPass={handlePass} colors={colors} />
            )
          )}

          <Button
            title="테스트 닫기"
            disabled={saving}
            onPress={() => {
              setRun(null);
              setError("");
            }}
          />
        </>
      ) : (
        <>
          <AppText variant="bodyMdBold" style={ink}>
            테스트 기록 날짜
          </AppText>
          <AppTextInput
            value={date}
            onChangeText={(value) => {
              setDate(value);
              setResult(null);
              setError("");
            }}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.letterPlaceholder}
            maxLength={10}
            style={{
              padding: 10,
              borderRadius: 10,
              backgroundColor: colors.cardBackground,
              color: colors.text,
            }}
          />

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {Object.entries(MISSION_LABELS).map(([value, label]) => (
              <Button
                key={value}
                title={label}
                onPress={() => setMission(value)}
                color={
                  mission === value ? colors.letterAccent : colors.tabInactive
                }
              />
            ))}
          </View>

          <Button
            title={`${MISSION_LABELS[mission]} 테스트 시작`}
            onPress={startTest}
          />

          <AppText style={ink}>
            {result
              ? `저장된 테스트 · ${MISSION_LABELS[result.mission]} · ${format(
                  new Date(result.completedAt),
                  "HH:mm",
                )}`
              : "이 날짜의 테스트 기록이 없어요."}
          </AppText>

          <Button title="테스트 기록 모두 삭제" onPress={confirmClear} />
          <Button
            title="오늘 실제 기상 인증 삭제"
            onPress={() => {
              Alert.alert(
                "오늘 기상 인증 삭제",
                "오늘의 실제 인증과 받은 기상 메시지를 지울까요?",
                [
                  { text: "취소", style: "cancel" },
                  {
                    text: "삭제",
                    style: "destructive",
                    onPress: async () => {
                      try {
                        const today = format(new Date(), "yyyy-MM-dd");
                        const saved = await loadDiary();

                        // 날짜 입력칸과 상관없이 오늘의 실제 기상 기록만 지움
                        delete saved.wakeMissions[today];
                        await saveDiary(saved);

                        setError("");
                        Alert.alert("오늘 기상 기록을 초기화했어요.");
                      } catch {
                        setError("오늘 기상 인증을 지우지 못했어요.");
                      }
                    },
                  },
                ],
              );
            }}
          />
        </>
      )}

      {error !== "" && <AppText style={ink}>{error}</AppText>}
    </ScrollView>
  );
}
