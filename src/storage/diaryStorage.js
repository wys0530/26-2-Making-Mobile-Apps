import AsyncStorage from "@react-native-async-storage/async-storage";

const DIARY_KEY = "to-morrow:diary";

export async function loadDiary() {
  const saved = await AsyncStorage.getItem(DIARY_KEY);

  if (saved === null) {
    return { diaries: {}, pendingLetter: "" };
  }

  return JSON.parse(saved);
}

export async function saveDiary(diaryData) {
  await AsyncStorage.setItem(DIARY_KEY, JSON.stringify(diaryData));
}
