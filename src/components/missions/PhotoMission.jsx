//촬영 미션: 어디든 촬영하면 미션 성공 (카메라 활용)

import { useRef, useState } from "react";
import { Pressable } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

import { AppText } from "../AppText";

export default function PhotoMission({ onPass, colors }) {
  //현재 카메라 권한과 권한 요청 함수 함께 가져옴
  const [permission, requestPermission] = useCameraPermissions();

  // CameraView를 기억해 뒀다가 촬영 버튼에서 호출해 사용함
  //useRef는 값을 보관하면서 값이 바뀌어도 화면을 다시 그리지 않음.
  const camera = useRef(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  //사진 촬영
  async function takePhoto() {
    const currentCamera = camera.current;
    if (!currentCamera || !ready || capturing) return;

    setCapturing(true);
    setError("");

    try {
      // pictureRef: true로 촬영 결과를 네이티브 이미지 참조로 받기
      // 저장 경로나 사진 내용을 사용하지 않고 성공 여부만 확인
      const picture = await currentCamera.takePictureAsync({
        pictureRef: true,
      });
      picture.release?.();

      // 촬영 중 화면을 나갔다면 완료 처리를 하지 않도록 같은 카메라인지 확인
      if (camera.current === currentCamera) onPass();
    } catch {
      if (camera.current === currentCamera) {
        setError("사진을 찍지 못했어요. 다시 시도해 주세요.");
      }
    } finally {
      if (camera.current === currentCamera) setCapturing(false);
    }
  }

  if (!permission) {
    return (
      <AppText style={{ color: colors.text }}>카메라 권한 확인 중…</AppText>
    );
  }

  //카메라 권한 없으면 권한 요청
  if (!permission.granted) {
    return (
      <>
        <AppText style={{ color: colors.text }}>
          사진을 찍으려면 카메라 권한이 필요해요.
        </AppText>
        <Pressable
          onPress={requestPermission}
          style={{
            height: 48,
            borderRadius: 50,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.accent,
          }}
        >
          <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
            {"카메라 권한 허용"}
          </AppText>
        </Pressable>
      </>
    );
  }

  return (
    <>
      <CameraView
        ref={camera}
        facing="back"
        onCameraReady={() => setReady(true)}
        onMountError={() => setError("카메라를 열지 못했어요.")}
        style={{ width: "100%", height: 240, borderRadius: 12 }}
      />
      {error !== "" && (
        <AppText style={{ color: colors.text }}>{error}</AppText>
      )}
      <Pressable
        disabled={!ready || capturing}
        onPress={takePhoto}
        style={{
          height: 48,
          borderRadius: 50,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.accent,
          opacity: !ready || capturing ? 0.6 : 1,
        }}
      >
        <AppText variant="bodyMdBold" style={{ color: "#171717" }}>
          {capturing ? "촬영 중…" : "촬영"}
        </AppText>
      </Pressable>
    </>
  );
}
