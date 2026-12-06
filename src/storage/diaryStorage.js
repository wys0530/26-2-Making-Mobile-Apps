import AsyncStorage from "@react-native-async-storage/async-storage";

const DIARY_KEY = "to-morrow:diary";

export async function loadDiary() {
  const saved = await AsyncStorage.getItem(DIARY_KEY); //저장소에서 해당 키의 문자열 읽을 때까지 대기 후 저장

  // 처음 실행해서 이 키에 저장된 값이 없으면 빈 기록 구조 반환
  // diaries: 날짜별 일기, pendingLetter: 미개봉 메시지, wakeMissions: 날짜별 미션
  if (saved === null) {
    return { diaries: {}, pendingLetter: "", wakeMissions: {} };
  }

  const data = JSON.parse(saved);

  return {
    ...data, //저장된 일기와 메시지 등 기존 속성 그대로 복사하고,
    wakeMissions: data.wakeMissions ?? {}, // wakeMissions가 없는 예전 데이터만 채움
  };
}

// 전체 기록 객체를 JSON 문자열로 바꿔 같은 키에 저장
// 같은 키에 저장하므로 이전 값 전체를 교체
export async function saveDiary(diaryData) {
  await AsyncStorage.setItem(DIARY_KEY, JSON.stringify(diaryData));
}
