import AsyncStorage from "@react-native-async-storage/async-storage";

const TEST_KEY_PREFIX = "to-morrow:wake-mission-test:";

export async function saveTestWakeMission(date, result) {
  await AsyncStorage.setItem(
    `${TEST_KEY_PREFIX}${date}`,
    JSON.stringify(result),
  );
}

export async function loadTestWakeMission(date) {
  const saved = await AsyncStorage.getItem(`${TEST_KEY_PREFIX}${date}`);
  return saved === null ? null : JSON.parse(saved);
}

export async function clearTestWakeMissions() {
  const keys = await AsyncStorage.getAllKeys();

  // 실제 일기나 인증과 분리된 테스트 키만 삭제
  const testKeys = keys.filter((key) => key.startsWith(TEST_KEY_PREFIX));

  if (testKeys.length > 0) {
    await AsyncStorage.multiRemove(testKeys);
  }
}
