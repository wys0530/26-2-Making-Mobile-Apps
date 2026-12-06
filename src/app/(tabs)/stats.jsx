import { useCallback, useContext, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { addMonths, format, startOfMonth } from "date-fns";

import { AppText } from "../../components/AppText";
import { loadDiary } from "../../storage/diaryStorage";
import { dayColors, nightColors, NightModeContext } from "../../theme/colors";

const moods = [
  { emoji: "😄", label: "아주 좋음" },
  { emoji: "🙂", label: "좋음" },
  { emoji: "😐", label: "보통" },
  { emoji: "🙁", label: "나쁨" },
  { emoji: "😢", label: "아주 나쁨" },
];

//선택한 달의 일기, 감정, 기상 인증 집계
function getMonthlyStats(data, month) {
  const monthPrefix = format(month, "yyyy-MM") + "-";
  const days = Object.entries(data.diaries);
  const monthDiaries = days
    .filter(([date]) => date.startsWith(monthPrefix))
    .map(([, diary]) => diary);

  const moodCounts = moods.map(
    ({ label }) => monthDiaries.filter(({ mood }) => mood === label).length,
  );

  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  let wakeCount = 0;

  // 선택한 달의 미션을 완료 시각 기준으로 한 시간씩 묶음
  for (const [date, mission] of Object.entries(data.wakeMissions)) {
    if (!date.startsWith(monthPrefix) || mission.status !== "completed") {
      continue;
    }

    wakeCount += 1;
    if (!Number.isFinite(mission.completedAt)) continue;

    const hour = new Date(mission.completedAt).getHours();
    if (hours[hour]) hours[hour].count += 1;
  }

  return {
    diaryCount: days.length,
    monthDiaryCount: monthDiaries.length,
    moodCounts,
    hours: hours.filter(({ count }) => count > 0),
    wakeCount,
  };
}

function SummaryCard({ title, value, caption, colors }) {
  return (
    <View
      style={{
        flex: 1,
        padding: 14,
        gap: 6,
        borderRadius: 20,
        backgroundColor: colors.cardBackground,
      }}
    >
      <AppText variant="bodySmBold" style={{ color: colors.text }}>
        {title}
      </AppText>
      <AppText variant="heading" style={{ color: colors.text }}>
        {value}
      </AppText>
      <AppText variant="bodyXs" style={{ color: colors.letterPlaceholder }}>
        {caption}
      </AppText>
    </View>
  );
}

export default function StatsScreen() {
  const isNight = useContext(NightModeContext);
  const colors = isNight ? nightColors : dayColors;
  const { bottom } = useSafeAreaInsets();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  // 작성 화면이나 기록 탭에서 돌아오면 가장 최근에 저장된 값을 다시 읽음
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setError("");

      async function readStats() {
        try {
          const saved = await loadDiary();
          if (active) setData(saved);
        } catch {
          if (active) setError("통계를 불러오지 못했어요.");
        }
      }

      readStats();
      return () => {
        active = false;
      };
    }, []),
  );

  //선택한 달이 바뀌면 집계 다시 계산.
  const stats = data && getMonthlyStats(data, month);
  const mostWakeCount = stats
    ? Math.max(1, ...stats.hours.map(({ count }) => count))
    : 1;
  const atCurrentMonth = month >= startOfMonth(new Date());
  const text = { color: colors.text };
  const muted = { color: colors.letterPlaceholder };
  const line = isNight ? "#38366B" : "#EEEAE2";
  const arrow = {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  };
  const card = {
    gap: 12,
    borderRadius: 20,
    padding: 16,
    backgroundColor: colors.cardBackground,
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: 20,
        gap: 14,
        paddingBottom: 90 + bottom,
      }}
    >
      <AppText variant="heading" style={text}>
        나의 통계
      </AppText>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderRadius: 16,
          backgroundColor: colors.cardBackground,
        }}
      >
        <Pressable
          onPress={() => setMonth((current) => addMonths(current, -1))}
          style={arrow}
        >
          <Ionicons
            name="chevron-back"
            size={22}
            color={colors.letterPlaceholder}
          />
        </Pressable>
        <AppText variant="bodyMdBold" style={text}>
          {format(month, "yyyy년 M월")}
        </AppText>
        <Pressable
          disabled={atCurrentMonth}
          onPress={() => setMonth((current) => addMonths(current, 1))}
          style={[arrow, { opacity: atCurrentMonth ? 0.35 : 1 }]}
        >
          <Ionicons
            name="chevron-forward"
            size={22}
            color={colors.letterPlaceholder}
          />
        </Pressable>
      </View>

      {error ? (
        <AppText style={muted}>{error}</AppText>
      ) : stats ? (
        <>
          {/* 전체 요약 */}
          <View style={{ flexDirection: "row", gap: 12 }}>
            <SummaryCard
              title="기록한 날"
              value={`${stats.monthDiaryCount}일`}
              caption={`전체 일기 ${stats.diaryCount}편`}
              colors={colors}
            />
            <SummaryCard
              title="기상 인증"
              value={`${stats.wakeCount}회`}
              caption="선택한 달의 미션 완료"
              colors={colors}
            />
          </View>

          {/* 일기 통계 */}
          <View style={card}>
            <AppText variant="bodyLgBold" style={text}>
              내 일기 속 감정
            </AppText>
            <AppText variant="bodyXs" style={muted}>
              {stats.monthDiaryCount
                ? `선택한 달의 일기 ${stats.monthDiaryCount}편`
                : "이달에 남긴 일기가 없어요."}
            </AppText>
            {moods.map(({ label, emoji }, index) => {
              const count = stats.moodCounts[index];
              const percent = stats.monthDiaryCount
                ? Math.round((count * 100) / stats.monthDiaryCount)
                : 0;
              return (
                <View
                  key={label}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 20,
                  }}
                >
                  <AppText variant="bodyXsBold" style={[text, { width: 59 }]}>
                    {emoji} {label}
                  </AppText>
                  {stats.monthDiaryCount > 0 && (
                    <View
                      style={{
                        flex: 1,
                        height: 7,
                        borderRadius: 8,
                        overflow: "hidden",
                        backgroundColor: line,
                      }}
                    >
                      <View
                        style={{
                          width: `${percent}%`,
                          height: 7,
                          borderRadius: 8,
                          backgroundColor: colors.accent,
                        }}
                      />
                    </View>
                  )}
                  <AppText
                    variant="bodyXsBold"
                    style={[
                      text,
                      { marginLeft: "auto", minWidth: 72, textAlign: "right" },
                    ]}
                  >
                    {stats.monthDiaryCount ? `${count}편 · ${percent}%` : "—"}
                  </AppText>
                </View>
              );
            })}
          </View>

          {/* 기상 인증 통계 */}
          <View style={card}>
            <AppText variant="bodyLgBold" style={text}>
              시간대별 기상 인증
            </AppText>
            <AppText variant="bodyXs" style={muted}>
              이번 한 달동안 내가 기상 인증을 한 시간대
            </AppText>

            {stats.hours.length > 0 ? (
              <ScrollView
                horizontal
                contentContainerStyle={{ flexGrow: 1, gap: 8 }}
              >
                {stats.hours.map(({ hour, count }) => (
                  <View
                    key={hour}
                    style={{
                      flex: 1,
                      minWidth: 50,
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <View
                      style={{
                        width: "100%",
                        height: 120,
                        alignItems: "center",
                        justifyContent: "flex-end",
                        borderBottomWidth: 1,
                        borderBottomColor: line,
                      }}
                    >
                      <AppText variant="bodyXsBold" style={text}>
                        {count}회
                      </AppText>
                      <View
                        style={{
                          width: "62%",
                          maxWidth: 38,
                          height: (count / mostWakeCount) * 88,
                          marginTop: 4,
                          borderTopLeftRadius: 5,
                          borderTopRightRadius: 5,
                          backgroundColor: colors.accent,
                        }}
                      />
                    </View>
                    <AppText variant="bodyXs" style={muted}>
                      {String(hour).padStart(2, "0")}시대
                    </AppText>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View
                style={{
                  minHeight: 120,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                }}
              >
                <Ionicons
                  name="stats-chart-outline"
                  size={24}
                  color={colors.letterPlaceholder}
                />
                <AppText variant="bodySm" style={muted}>
                  {stats.wakeCount > 0
                    ? "시각이 저장된 기상 인증이 없어요."
                    : "이달에 완료한 기상 인증이 없어요."}
                </AppText>
              </View>
            )}
          </View>
        </>
      ) : (
        <AppText style={muted}>통계를 불러오는 중이에요.</AppText>
      )}
    </ScrollView>
  );
}
