import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState, Pressable, ScrollView, View } from "react-native";
import { Stack, router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { format } from "date-fns";

import { AppText } from "../components/AppText";
import MathMission from "../components/missions/MathMission";
import PhotoMission from "../components/missions/PhotoMission";
import ShakeMission from "../components/missions/ShakeMission";
import TypingMission from "../components/missions/TypingMission";
import { loadWakeSettings } from "../storage/wakeSettingsStorage";
import {
  finishWakeMission,
  MISSION_LABELS,
  startWakeMission,
} from "../storage/wakeMissionStorage";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";
import { textStyle } from "../theme/typography";

// 편지가 없을 때 완료 화면에만 보여줄 문구
const ENCOURAGEMENT_MESSAGES = [
  "좋은 아침이에요. 오늘도 나만의 속도로 시작해요.",
  "오늘의 첫걸음을 내디뎠어요.",
  "새로운 하루를 가볍게 시작해 봐요.",
];

// 저장된 미션 종류에 따라 보여줄 컴포넌트
const MISSION_COMPONENTS = {
  shake: ShakeMission,
  math: MathMission,
  typing: TypingMission,
  photo: PhotoMission,
};

function MissionAction({ label, onPress, color, atBottom = false }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        height: 48,
        borderRadius: 50,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: color,
        marginTop: atBottom ? "auto" : 0,
      }}
    >
      <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function WakeMissionScreen() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;
  const isFocused = useIsFocused(); // 현재 미션 화면이 선택되어 있는지 확인. 아래 active 조건에 사용
  const { top, bottom } = useSafeAreaInsets(); // 완료 화면의 상단 제목과 스크롤 하단이 시스템 영역에 가리지 않도록 여백 조회

  const [date] = useState(() => format(new Date(), "yyyy-MM-dd")); //현재 날짜를 기록 키로 고정
  const [encouragement] = useState(() => {
    const index = Math.floor(Math.random() * ENCOURAGEMENT_MESSAGES.length);
    return ENCOURAGEMENT_MESSAGES[index];
  });
  const [run, setRun] = useState(null); //오늘 선택된 미션과 저장 상태
  const [error, setError] = useState("");
  const [passed, setPassed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState ?? "active");

  // 화면이 다시 그려지기 전에도 두 번째 저장 요청을 바로 막기 위해 사용
  const savingRef = useRef(false);
  const active = isFocused && appState === "active" && !saving;

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let mounted = true;

    async function prepareMission() {
      try {
        const settings = await loadWakeSettings();
        if (!mounted) return;

        // 오늘 미션 기록을 불러오고, 없으면 새로 선택해 저장
        const mission = await startWakeMission(date, settings?.mission);

        if (mounted) setRun(mission);
      } catch {
        if (mounted) setError("미션을 불러오지 못했어요.");
      }
    }

    prepareMission();

    return () => {
      mounted = false;
    };
  }, [date]);

  const leaveMission = useCallback(() => {
    router.dismissTo("/");
  }, []);

  // 진행 중인 미션의 완료·건너뛰기 결과를 저장하고 화면 상태 갱신
  const saveResult = useCallback(
    async (status) => {
      //진행중인 미션만 종료 처리. 이미 저장 중이면 중복 요청 중단
      if (run?.status !== "pending" || savingRef.current) return;

      savingRef.current = true;
      setSaving(true);
      setError("");

      try {
        const result = await finishWakeMission(date, status); //미션 완료 시 시각, 받은 메시지 저장

        setRun(result); //완료 저장 후 결과로 run 갱신

        if (result.status === "skipped") leaveMission();
      } catch {
        setError("결과를 저장하지 못했어요. 다시 시도해 주세요.");
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [date, leaveMission, run],
  );

  // 네 미션이 함께 쓰는 통과 함수. useCallback으로 센서에 넘기는 함수를 유지
  const handlePass = useCallback(() => {
    if (savingRef.current) return;

    setPassed(true);
    saveResult("completed");
  }, [saveResult]);

  const Mission = run ? MISSION_COMPONENTS[run.mission] : null; //run.mission에 따라 컴포넌트 선택
  const card = {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  };
  const backLabel = "기록으로 돌아가기";

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: run?.status !== "completed",
          title: "기상 미션",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: textStyle("bodyLgBold"),
        }}
      />
      <StatusBar style={isNight ? "light" : "dark"} />

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{
          flexGrow: 1,
          padding: 20,
          paddingBottom: bottom + 24,
          gap: 12,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 미션 상태에 따라 준비 중·완료·건너뛰기·진행 화면 선택 
          run === null : 미션 준비중
          run.status === "completed" : 기상 인증 완료
          run.status === "skipped" : 기상 인증 건너뛰기
          나머지 미션 수행 화면
        */}
        {run === null ? (
          <AppText style={{ color: colors.text }}>
            {error || "미션을 준비하고 있어요."}
          </AppText>
        ) : run.status === "completed" ? (
          <>
            {/* 완료 화면: 인사말과 날짜, 인증 완료 시각 표시 */}
            <View
              style={{
                paddingTop: top + 8,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <AppText
                variant="heading"
                style={{ color: colors.text, flex: 1 }}
              >
                좋은 아침이에요
              </AppText>
              <AppText
                variant="bodyXs"
                style={{ color: colors.letterPlaceholder }}
              >
                {date.replaceAll("-", ".")}
              </AppText>
            </View>

            <View style={{ alignItems: "center", gap: 8, paddingVertical: 45 }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.accent,
                  marginBottom: 8,
                }}
              >
                <Ionicons name="checkmark" size={30} color="#171717" />
              </View>
              <AppText variant="heading" style={{ color: colors.text }}>
                기상 인증 완료
              </AppText>
              <AppText
                variant="bodySm"
                style={{ color: colors.letterPlaceholder }}
              >
                오늘의 첫 약속을 지켰어요.
              </AppText>
              <AppText
                variant="display"
                style={{
                  color: colors.text,
                  fontSize: 46,
                  lineHeight: 56,
                  marginTop: 10,
                }}
              >
                {format(new Date(run.completedAt), "HH:mm")}
              </AppText>

              <AppText
                variant="bodyXs"
                style={{ color: colors.letterPlaceholder }}
              >
                {MISSION_LABELS[run.mission]} 미션 완료!
              </AppText>
            </View>

            {/* 메시지 카드: 받은 기상 메시지를 먼저 표시하고, 없으면 기본 응원 표시 */}
            <View
              style={{
                borderRadius: 24,
                padding: 22,
                gap: 16,
                backgroundColor: isNight ? "#F4F4FB" : colors.letterBackground,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <Ionicons
                  name={
                    run.receivedLetter ? "mail-outline" : "sparkles-outline"
                  }
                  size={22}
                  color={colors.letterAccent}
                />
                <AppText
                  variant="bodyMdBold"
                  style={{ color: colors.letterAccent }}
                >
                  {run.receivedLetter ? "내가 남겨 둔 말" : "오늘의 응원"}
                </AppText>
              </View>
              <View
                style={{
                  height: 1,
                  backgroundColor: colors.letterAccent,
                  opacity: 0.45,
                }}
              />
              <AppText
                variant="bodyLg"
                style={{ color: "#171717", lineHeight: 28 }}
              >
                {run.receivedLetter || encouragement}
              </AppText>
              {!!run.receivedLetter && (
                <AppText
                  variant="bodyXs"
                  style={{ color: colors.letterAccent }}
                >
                  어젯밤의 내가 → 오늘의 나에게
                </AppText>
              )}
            </View>

            {/* 완료 화면 하단: 메시지 안내와 기록으로 돌아가기 */}
            <AppText
              variant="bodySm"
              style={{
                color: colors.letterPlaceholder,
                textAlign: "center",
                marginBottom: 20,
              }}
            >
              {run.receivedLetter
                ? "받은 메시지는 기록에서 다시 읽을 수 있어요."
                : "남겨 둔 메시지가 없어 응원의 말을 준비했어요."}
            </AppText>

            <MissionAction
              label={backLabel}
              onPress={leaveMission}
              color={colors.accent}
              atBottom
            />
          </>
        ) : run.status === "skipped" ? (
          <>
            <AppText style={{ color: colors.text }}>
              오늘 기상 인증은 건너뛰었어요.
            </AppText>
            <MissionAction
              label={backLabel}
              onPress={leaveMission}
              color={colors.accent}
              atBottom
            />
          </>
        ) : (
          <>
            <AppText variant="heading" style={{ color: colors.text }}>
              {MISSION_LABELS[run.mission]}
            </AppText>
            <AppText style={{ color: colors.text }}>
              미션을 완료하면 편지가 열려요.
            </AppText>

            {/* 미션 카드: 선택한 미션을 실행하고, 통과 후에는 저장 상태나 오류 표시 */}
            <View style={card}>
              {passed ? (
                <AppText style={{ color: colors.text }}>
                  {saving ? "저장 중…" : "미션을 완료했어요."}
                </AppText>
              ) : (
                // 앱을 벗어나면 카메라 미리보기를 닫음
                (run.mission !== "photo" || active) && (
                  <Mission
                    active={active}
                    onPass={handlePass}
                    colors={colors}
                  />
                )
              )}

              {error !== "" && (
                <AppText style={{ color: colors.text }}>{error}</AppText>
              )}

              {passed && !saving && error !== "" && (
                <MissionAction
                  label="다시 저장"
                  onPress={() => saveResult("completed")}
                  color={colors.accent}
                />
              )}
            </View>

            {!passed && (
              <Pressable
                disabled={saving}
                onPress={() => saveResult("skipped")}
                style={{
                  marginTop: "auto",
                  minHeight: 44,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AppText variant="bodyXs" style={{ color: colors.text }}>
                  {saving ? "저장 중…" : "인증 건너뛰기"}
                </AppText>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}
