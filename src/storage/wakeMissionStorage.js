import { loadDiary, saveDiary } from "./diaryStorage";

//미션 종류와 화면에 표시할 이름
export const MISSION_LABELS = {
  shake: "흔들기",
  math: "계산",
  typing: "입력",
  photo: "촬영",
};

//미션 선택 로직 (preferred는 사용자가 설정한 미션)
export function chooseMission(preferred) {
  const missions = Object.keys(MISSION_LABELS); //미션 키(shake등 종류)만 추출하여 저장

  //특정 미션 선택 시 해당 미션 사용
  if (missions.includes(preferred)) {
    return preferred;
  }

  //랜덤이라면 네 가지 중 하나를 랜덤으로 선택
  return missions[Math.floor(Math.random() * missions.length)];
}

export async function startWakeMission(date, preferred) {
  const saved = await loadDiary(); //일기와 기상메시지 포함 전체 기록 불러오기
  const previous = saved.wakeMissions[date];

  //오늘 미션 기록이 이미 있으면 새로 뽑지 않고 기존 기록을 반환함
  if (previous) return previous;

  //미션 시작 시
  const mission = {
    mission: chooseMission(preferred),
    status: "pending",
  };

  saved.wakeMissions[date] = mission; //미션 종류를 해당 날짜 전체 기록에 추가하고 저장
  await saveDiary(saved);

  return mission;
}

//미션 완료 또는 건너뛰기 결과를 저장
export async function finishWakeMission(date, status) {
  if (status !== "completed" && status !== "skipped") {
    //예외처리
    throw new Error("처리할 수 없는 미션 상태예요.");
  }

  //저장된 일기, 편지, 기상 미션 데이터 불러오기
  const saved = await loadDiary();
  const previous = saved.wakeMissions[date]; //이미 시작한 미션 있는지 확인

  if (!previous) {
    //시작 단계에서 기록한 미션이 있어야 상태를 갱신할 수 있으므로 없으면 에러
    throw new Error("시작한 기상 미션이 없어요.");
  }

  //이미 완료하거나 건너뛴 기록은 그대로 반환함
  if (previous.status !== "pending") {
    return previous;
  }

  const result = { ...previous, status }; //기존 미션 항목은 복사(...previous), status만 교체

  //완료한 경우: 시간 기록, 미개봉 편지(기상메시지)를 기록에 옮겨서 저장
  // 이후 저장된 기상 메시지 초기화
  if (status === "completed") {
    result.completedAt = Date.now(); //완료 시점
    result.receivedLetter = saved.pendingLetter; //받은 기상 메시지
    saved.pendingLetter = ""; //미개봉 기상 메시지는 비우기(받았으니까)
  }

  // 해당 날짜의 미션 기록을 완료 또는 건너뛰기 결과로 갱신
  saved.wakeMissions[date] = result;
  // 변경한 내용을 포함해 전체 데이터를 저장
  await saveDiary(saved);

  return result;
}
