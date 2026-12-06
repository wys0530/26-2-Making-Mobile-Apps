import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "to-morrow:wake-alarm";

export const WAKE_DAYS = [
  { value: 1, label: "월" },
  { value: 2, label: "화" },
  { value: 3, label: "수" },
  { value: 4, label: "목" },
  { value: 5, label: "금" },
  { value: 6, label: "토" },
  { value: 0, label: "일" },
];

export const ALL_DAYS = WAKE_DAYS.map(({ value }) => value); //요일별 번호만 저장
export const WEEKDAYS = ALL_DAYS.slice(0, 5); //평일만 저장

export const DEFAULT_WAKE_SETTINGS = {
  hour: 7,
  minute: 0,
  repeatDays: [],
  mission: "random",
  enabled: false,
};

export function formatWakeTime({ hour, minute }) {
  return [hour, minute]
    .map((value) => String(value).padStart(2, "0")) //문자를 숫자열로 바꾸고, 한 자리면 0을 넣어 2자리로 맞춤
    .join(":"); // :으로 합치기
}

export function formatRepeatDays(repeatDays) {
  if (repeatDays.length === 0) return "한 번";
  if (repeatDays.length === ALL_DAYS.length) return "매일";

  if (
    repeatDays.length === WEEKDAYS.length &&
    WEEKDAYS.every((day) => repeatDays.includes(day)) //every는 배열의 모든 항목이 조건 만족하면 true, WEEKDAYS 배열의 값을 day로 하나씩 꺼내서 비교함
  ) {
    return "평일";
  }

  //선택된 요일 남겨서 연결 (1, 3, 5 이면 월·수·금)
  return WAKE_DAYS.filter(({ value }) => repeatDays.includes(value))
    .map(({ label }) => label)
    .join("·");
}

export async function loadWakeSettings() {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  return saved === null ? null : JSON.parse(saved);
}

export async function saveWakeSettings(settings) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
