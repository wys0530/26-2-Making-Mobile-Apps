import { Redirect } from "expo-router";

//기본 탭 바에 +버튼을 넣기 위해 추가한 route 파일
export default function DiaryRedirect() {
  // 가운데 버튼의 주소로 직접 들어오면 실제 작성 화면으로 보내는 역할
  // 탭 바의 + 버튼을 누르면 기본 /diary로 바로 이동되지만,
  // 혹시 /diaryRedirect 경로로 진입한 경우에도 /diary로 연결되도록 함
  return <Redirect href="/diary" />;
}
