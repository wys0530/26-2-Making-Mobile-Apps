import { useContext, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Switch, View } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, AppTextInput } from "../components/AppText";
import {
  ALL_DAYS,
  DEFAULT_WAKE_SETTINGS,
  WAKE_DAYS,
  WEEKDAYS,
  formatWakeTime,
  formatRepeatDays,
  loadWakeSettings,
} from "../storage/wakeSettingsStorage";
import { dayColors, nightColors, NightModeContext } from "../theme/colors";
import { textStyle } from "../theme/typography";
import {
  hasUpcomingWakeAlarm,
  saveWakeAlarm,
} from "../notifications/wakeNotifications";

//미션 선택 목록
const MISSIONS = [
  { value: "random", label: "랜덤" },
  { value: "shake", label: "흔들기" },
  { value: "math", label: "계산" },
  { value: "typing", label: "입력" },
  { value: "photo", label: "촬영" },
];

//미션 선택, 요일 선택에 공통으로 쓰이는 버튼
function Choice({ label, selected, onPress, colors, disabled }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={{
        flex: 1,
        padding: 10,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? colors.accent : colors.background,
      }}
    >
      <AppText
        variant={selected ? "bodySmBold" : "bodySm"}
        style={{ color: selected ? "#171717" : colors.text }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export default function WakeSettingsScreen() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;
  const { bottom } = useSafeAreaInsets();
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const mounted = useRef(false);

  // 저장 버튼이 비활성화되어 다시 그려지기 전에도 연속 저장을 막음
  const savingRef = useRef(false);

  // 저장된 설정 또는 기본값을 불러와 화면에서 편집할 draft 구성
  useEffect(() => {
    let active = true;
    mounted.current = true;

    async function loadSettings() {
      try {
        const settings = (await loadWakeSettings()) ?? DEFAULT_WAKE_SETTINGS;
        const [hour, minute] = formatWakeTime(settings).split(":");

        if (active) {
          setDraft({
            ...settings,
            hour,
            minute,
            // 발송이 끝난 한 번짜리 알림은 끈 상태로 보여 주고, 저장된 시각은 보관
            enabled: hasUpcomingWakeAlarm(settings),
          });
        }
      } catch {
        if (active) {
          setError("설정을 불러오지 못했어요. 뒤로 갔다가 다시 열어 주세요.");
        }
      }
    }

    loadSettings();

    return () => {
      active = false;
      mounted.current = false;
    };
  }, []);

  //선택, 입력을 draft에 반영함
  function updateDraft(changes) {
    setDraft((current) => ({ ...current, ...changes }));
    setError("");
  }

  function toggleDay(day) {
    setDraft((current) => ({
      ...current,
      repeatDays: current.repeatDays.includes(day)
        ? current.repeatDays.filter((value) => value !== day)
        : [...current.repeatDays, day],
    }));
    setError("");
  }

  //시, 분 입력 검증 후 기기 예약과 로컬 저장
  async function handleSave() {
    if (draft === null || savingRef.current) return;

    const hour = Number(draft.hour);
    const minute = Number(draft.minute);
    const digits = /^\d{1,2}$/;

    if (
      !digits.test(draft.hour) ||
      !digits.test(draft.minute) ||
      hour > 23 ||
      minute > 59
    ) {
      setError("시는 0~23, 분은 0~59 사이의 숫자로 입력해 주세요.");
      return;
    }

    const repeatDays = ALL_DAYS.filter((day) => draft.repeatDays.includes(day));

    savingRef.current = true;
    setSaving(true);
    setError("");

    try {
      await saveWakeAlarm({
        ...draft,
        hour,
        minute,
        repeatDays,
      });
    } catch (error) {
      if (mounted.current) {
        setError(error?.message || "기상 알림 설정을 저장하지 못했어요.");
      }
      return;
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }

    if (!mounted.current) return;

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  const section_st = {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  };
  const label_st = { color: colors.text };
  const choiceRow_st = { flexDirection: "row", flexWrap: "wrap", gap: 6 };
  const timeInput_st = {
    flex: 1,
    minWidth: 70,
    minHeight: 48,
    padding: 8,
    textAlign: "center",
    color: colors.text,
    backgroundColor: colors.background,
    borderRadius: 10,
  };
  const repeatLabel = draft ? formatRepeatDays(draft.repeatDays) : "";

  return (
    <>
      <Stack.Screen
        options={{
          title: "기상 알림 설정",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: textStyle("bodyLgBold"),
          headerShadowVisible: false,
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
        {draft === null ? (
          <AppText style={label_st}>
            {error || "설정을 불러오는 중이에요."}
          </AppText>
        ) : (
          <>
            <View
              style={{
                ...section_st,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <AppText variant="bodyMdBold" style={label_st}>
                기상 알림 켜기
              </AppText>
              <Switch
                value={draft.enabled}
                onValueChange={(enabled) => updateDraft({ enabled })}
                disabled={saving}
                trackColor={{ true: colors.accent }}
              />
            </View>

            <View style={section_st}>
              <AppText variant="bodyMdBold" style={label_st}>
                기상 시각 설정 (00:00~23:59)
              </AppText>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <AppTextInput
                  value={draft.hour}
                  onChangeText={(hour) => updateDraft({ hour })}
                  keyboardType="number-pad"
                  maxLength={2}
                  editable={!saving}
                  selectTextOnFocus
                  variant="bodyLgBold"
                  style={timeInput_st}
                />
                <AppText style={label_st}>:</AppText>
                <AppTextInput
                  value={draft.minute}
                  onChangeText={(minute) => updateDraft({ minute })}
                  keyboardType="number-pad"
                  maxLength={2}
                  editable={!saving}
                  selectTextOnFocus
                  variant="bodyLgBold"
                  style={timeInput_st}
                />
              </View>
            </View>

            <View style={section_st}>
              <AppText variant="bodyMdBold" style={label_st}>
                반복 요일
              </AppText>
              <View style={choiceRow_st}>
                <Choice
                  label="매일"
                  selected={repeatLabel === "매일"}
                  onPress={() => updateDraft({ repeatDays: ALL_DAYS })}
                  colors={colors}
                  disabled={saving}
                />
                <Choice
                  label="평일"
                  selected={repeatLabel === "평일"}
                  onPress={() => updateDraft({ repeatDays: WEEKDAYS })}
                  colors={colors}
                  disabled={saving}
                />
              </View>
              <View style={choiceRow_st}>
                {WAKE_DAYS.map(({ value, label }) => (
                  <Choice
                    key={value}
                    label={label}
                    selected={draft.repeatDays.includes(value)}
                    onPress={() => toggleDay(value)}
                    colors={colors}
                    disabled={saving}
                  />
                ))}
              </View>
              {draft.repeatDays.length === 0 && (
                <AppText variant="bodySm" style={label_st}>
                  요일을 고르지 않으면 한 번만 울려요.
                </AppText>
              )}
            </View>

            <View style={section_st}>
              <AppText variant="bodyMdBold" style={label_st}>
                기상 미션
              </AppText>
              <View style={choiceRow_st}>
                {MISSIONS.map(({ value, label }) => (
                  <Choice
                    key={value}
                    label={label}
                    selected={draft.mission === value}
                    onPress={() => updateDraft({ mission: value })}
                    colors={colors}
                    disabled={saving}
                  />
                ))}
              </View>
            </View>

            {error !== "" && <AppText style={label_st}>{error}</AppText>}

            <Pressable
              disabled={saving}
              onPress={handleSave}
              style={{
                height: 48,
                marginTop: "auto",
                borderRadius: 50,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.accent,
                opacity: saving ? 0.6 : 1,
              }}
            >
              <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
                {saving ? "저장 중…" : "저장"}
              </AppText>
            </Pressable>
          </>
        )}
      </ScrollView>
    </>
  );
}
