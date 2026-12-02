import { Redirect } from "expo-router";

export default function DiaryRedirect() {
  // 가운데 버튼의 주소로 직접 들어오면 실제 작성 화면으로 보내는 역할
  return <Redirect href="/diary" />;
}
