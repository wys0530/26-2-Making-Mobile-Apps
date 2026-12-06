import { CameraView, useCameraPermissions } from "expo-camera";
import * as notifications from "expo-notifications";
import { Accelerometer } from "expo-sensors";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAppFonts } from "../theme/typography";
import { AppText, AppTextInput } from "../components/AppText";

const shakeTarget = 10;
const shakeThreshold = 1.6;
const shakeResetThreshold = 1.2;
const shakeCooldownMs = 300;
const testNotificationId = "to-morrow-device-test";
const immediateNotificationId = "to-morrow-device-test-now";
const testNotificationDelay = 10;
const supportsNotifications =
  Platform.OS === "android" || Platform.OS === "ios";

export default function DeviceTestScreen() {
  const [fontsLoaded, fontError] = useAppFonts();
  const [appState, setAppState] = useState(AppState.currentState ?? "active");
  const isActive = appState === "active";

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.section}>
          <AppText variant="bodyBold">프리텐다드</AppText>
          <AppText variant="caption" style={styles.caption}>
            {fontsLoaded && "Pretendard Variable 사용 중"}
            {fontError && "글꼴 로드 실패 · 기본 글꼴 사용 중"}
            {!fontsLoaded && !fontError && "글꼴 불러오는 중"}
          </AppText>
          <AppText variant="display">To,morrow</AppText>
          <AppText variant="heading">내일의 나에게</AppText>
          <AppText>일반 400 · 오늘도 네 속도로 가자.</AppText>
          <AppText variant="bodyBold">
            굵게 700 · 오늘도 네 속도로 가자.
          </AppText>
          <AppTextInput
            placeholder="직접 글자를 입력해 보세요"
            style={styles.input}
          />
        </View>
        <NotificationTest />
        <SensorTest isActive={isActive} />
        <VibrationTest isActive={isActive} />
        <CameraTest isActive={isActive} />
      </ScrollView>
    </SafeAreaView>
  );
}

function createShakeDetector() {
  let readyForShake = false;
  let lastShakeAt = -Infinity;

  return (magnitude, timeMs) => {
    if (magnitude <= shakeResetThreshold) {
      readyForShake = true;
      return false;
    }

    if (magnitude < shakeThreshold || !readyForShake) return false;

    // 같은 상승은 300ms 제한에 걸려도 다시 세지 않아요.
    readyForShake = false;
    if (timeMs - lastShakeAt < shakeCooldownMs) return false;

    lastShakeAt = timeMs;
    return true;
  };
}

function SensorTest({ isActive }) {
  const [enabled, setEnabled] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [sample, setSample] = useState(null);
  const [shakes, setShakes] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled || !isActive) {
      return;
    }

    let cancelled = false;
    let subscription;
    const detectShake = createShakeDetector();

    async function startMeasuring() {
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (cancelled) {
          return;
        }
        if (!available) {
          setError("이 기기에서 가속도계를 사용할 수 없어요.");
          setEnabled(false);
          return;
        }

        Accelerometer.setUpdateInterval(50);
        subscription = Accelerometer.addListener(({ x, y, z, timestamp }) => {
          if (cancelled) return;
          const magnitude = Math.hypot(x, y, z);

          if (detectShake(magnitude, timestamp * 1000)) {
            setShakes((count) => Math.min(count + 1, shakeTarget));
          }

          setSample({ x, y, z, magnitude });
        });
      } catch {
        if (!cancelled) {
          setError("가속도계 측정을 시작하지 못했어요.");
          setEnabled(false);
        }
      }
    }

    startMeasuring();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled, isActive]);

  async function toggleMeasurement() {
    if (enabled) {
      setEnabled(false);
      return;
    }

    setRequesting(true);
    setError("");
    try {
      const permission = await Accelerometer.requestPermissionsAsync();
      if (!permission.granted) {
        setError("동작 센서 권한이 필요해요. 기기 설정을 확인해 주세요.");
        return;
      }
      setSample(null);
      setShakes(0);
      setEnabled(true);
    } catch {
      setError("동작 센서 권한을 확인하지 못했어요.");
    } finally {
      setRequesting(false);
    }
  }

  const reading = sample
    ? `X ${sample.x.toFixed(2)} · Y ${sample.y.toFixed(2)} · Z ${sample.z.toFixed(2)} g`
    : "X — · Y — · Z —";

  return (
    <View style={styles.section}>
      <AppText variant="bodyBold">가속도계 · 흔들기</AppText>
      <AppText style={styles.reading}>{reading}</AppText>
      <AppText style={styles.reading}>
        가속도 크기 {sample ? `${sample.magnitude.toFixed(2)} g` : "—"}
      </AppText>
      <AppText variant="bodyBold">
        흔들기 {shakes} / {shakeTarget}
      </AppText>
      {error ? (
        <AppText variant="caption" style={styles.error}>
          {error}
        </AppText>
      ) : null}
      <TestButton
        label={
          enabled ? "측정 중지" : requesting ? "권한 확인 중" : "측정 시작"
        }
        onPress={toggleMeasurement}
        disabled={requesting}
      />
    </View>
  );
}

function VibrationTest({ isActive }) {
  const [status, setStatus] = useState("");
  const supported = Platform.OS === "android" || Platform.OS === "ios";

  useEffect(() => {
    if (!supported || !isActive) {
      return;
    }
    return () => Vibration.cancel();
  }, [isActive, supported]);

  function testVibration(pattern, label) {
    Vibration.cancel();
    Vibration.vibrate(pattern);
    setStatus(
      `${label} 요청을 보냈어요. 휴대폰에서 진동이 느껴지는지 확인해 주세요.`,
    );
  }

  return (
    <View style={styles.section}>
      <AppText variant="bodyBold">진동</AppText>
      <TestButton
        label="한 번 진동"
        onPress={() => testVibration(120, "한 번 진동")}
        disabled={!supported || !isActive}
      />
      <TestButton
        label="알람 패턴 진동"
        onPress={() =>
          testVibration(
            Platform.OS === "android"
              ? [0, 350, 250, 350, 250, 350, 250, 350, 250, 350]
              : [0, 650],
            "알람 패턴 진동",
          )
        }
        disabled={!supported || !isActive}
      />
      <AppText variant="caption" style={styles.caption}>
        {supported ? status : "휴대폰에서 진동을 확인해 주세요."}
      </AppText>
    </View>
  );
}

function CameraTest({ isActive }) {
  const [, requestPermission] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [status, setStatus] = useState("");

  async function toggleCamera() {
    if (open) {
      setOpen(false);
      return;
    }

    setRequesting(true);
    setStatus("");
    try {
      const access = await requestPermission();
      if (access.granted) {
        setOpen(true);
      } else {
        setStatus(
          access.canAskAgain
            ? "미리보기를 열려면 카메라 권한을 허용해 주세요."
            : "기기 설정에서 카메라 권한을 허용해 주세요.",
        );
      }
    } catch {
      setStatus("카메라 권한을 확인하지 못했어요.");
    } finally {
      setRequesting(false);
    }
  }

  function handleMountError({ message }) {
    setOpen(false);
    setStatus(`카메라를 열지 못했어요. ${message}`);
  }

  return (
    <View style={styles.section}>
      <AppText variant="bodyBold">후면 카메라</AppText>
      <TestButton
        label={
          open ? "카메라 닫기" : requesting ? "권한 확인 중" : "카메라 열기"
        }
        onPress={toggleCamera}
        disabled={requesting}
      />
      {open && isActive ? (
        <CameraPreview onMountError={handleMountError} onStatus={setStatus} />
      ) : null}
      {status ? <AppText variant="caption">{status}</AppText> : null}
    </View>
  );
}

function CameraPreview({ onMountError, onStatus }) {
  const camera = useRef(null);
  const captureInProgress = useRef(false);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);

  async function takePhoto() {
    const activeCamera = camera.current;
    if (!ready || !activeCamera || captureInProgress.current) {
      return;
    }
    captureInProgress.current = true;
    setCapturing(true);
    onStatus("");

    try {
      const picture = await activeCamera.takePictureAsync({ pictureRef: true });
      const { width, height } = picture;
      picture.release?.();
      if (camera.current === activeCamera) {
        onStatus(`촬영 성공 · ${width} × ${height}px`);
      }
    } catch {
      if (camera.current === activeCamera) {
        onStatus("촬영하지 못했어요. 미리보기가 준비되면 다시 시도해 주세요.");
      }
    } finally {
      captureInProgress.current = false;
      if (camera.current === activeCamera) {
        setCapturing(false);
      }
    }
  }

  return (
    <>
      <CameraView
        ref={camera}
        facing="back"
        onCameraReady={() => setReady(true)}
        onMountError={onMountError}
        style={styles.preview}
      />
      <TestButton
        label={
          capturing ? "촬영 중" : ready ? "테스트 촬영" : "미리보기 준비 중"
        }
        onPress={takePhoto}
        disabled={!ready || capturing}
      />
    </>
  );
}

function NotificationTest() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [tapStatus, setTapStatus] = useState("");

  useEffect(() => {
    if (!supportsNotifications) {
      return;
    }

    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    const received = notifications.addNotificationReceivedListener(
      ({ request }) => {
        if (
          request.identifier === testNotificationId ||
          request.identifier === immediateNotificationId
        ) {
          setStatus("테스트 알림을 받았어요.");
        }
      },
    );

    function handleResponse(response, source) {
      const identifier = response?.notification?.request?.identifier;
      if (
        identifier === testNotificationId ||
        identifier === immediateNotificationId
      ) {
        const message = `테스트 알림 탭 응답 · ${source}`;
        console.info(`[기기 테스트] ${message}`, identifier);
        setTapStatus(message);
      }
    }

    const tapped = notifications.addNotificationResponseReceivedListener(
      (response) => handleResponse(response, "실시간 수신"),
    );
    try {
      handleResponse(
        notifications.getLastNotificationResponse(),
        "최근 응답 조회",
      );
    } catch (error) {
      setTapStatus(notificationErrorMessage("최근 알림 탭 응답 확인", error));
    }

    return () => {
      received.remove();
      tapped.remove();
      notifications.setNotificationHandler(null);
    };
  }, []);

  function canDeliver(permission) {
    return (
      permission.granted ||
      permission.ios?.status ===
        notifications.IosAuthorizationStatus.PROVISIONAL
    );
  }

  async function sendNotification(immediate) {
    setBusy(true);
    setTapStatus("");
    let step = "알림 채널 설정";
    try {
      const isAndroid = Platform.OS === "android";
      let channelId;
      if (isAndroid) {
        try {
          const channel = await notifications.setNotificationChannelAsync(
            testNotificationId,
            {
              name: "기기 테스트 알림",
              importance: notifications.AndroidImportance.HIGH,
              sound: "default",
              enableVibrate: true,
            },
          );
          if (channel?.importance === notifications.AndroidImportance.NONE) {
            setStatus("기기 설정에서 기기 테스트 알림 채널을 켜 주세요.");
            return;
          }
          channelId = testNotificationId;
        } catch (error) {
          // Expo Go SDK 58 can throw while creating a channel. Let Expo select its default channel.
          if (!/NullPointerException/i.test(error?.message ?? "")) {
            throw error;
          }
        }
      }

      step = "알림 권한 확인";
      let permission = await notifications.getPermissionsAsync();
      if (!canDeliver(permission) && permission.canAskAgain) {
        permission = await notifications.requestPermissionsAsync();
      }
      if (!canDeliver(permission)) {
        setStatus("기기 설정에서 이 앱의 알림 권한을 허용해 주세요.");
        return;
      }

      if (!immediate) {
        step = "이전 테스트 예약 정리";
        await notifications.cancelScheduledNotificationAsync(
          testNotificationId,
        );
      }

      const channel = channelId ? { channelId } : null;
      const trigger = immediate
        ? channel
        : {
            type: notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: testNotificationDelay,
            ...channel,
          };

      step = immediate ? "즉시 알림 표시" : "알림 예약";
      if (immediate) {
        setStatus("즉시 알림을 요청했어요. 알림 배너를 확인해 주세요.");
      }
      await notifications.scheduleNotificationAsync({
        identifier: immediate ? immediateNotificationId : testNotificationId,
        content: {
          title: "To,morrow 테스트 알림",
          body: immediate
            ? "즉시 알림이 도착했어요."
            : "예약한 알림이 도착했어요.",
          sound: "default",
        },
        trigger,
      });
      if (!immediate) {
        setStatus(
          `약 ${testNotificationDelay}초 뒤 알림을 예약했어요. 홈으로 나가거나 화면을 잠가 확인해 보세요.`,
        );
      }
    } catch (error) {
      setStatus(notificationErrorMessage(step, error));
    } finally {
      setBusy(false);
    }
  }

  async function cancelNotification() {
    setBusy(true);
    try {
      await notifications.cancelScheduledNotificationAsync(testNotificationId);
      setStatus("남아 있는 테스트 알림 예약을 취소했어요.");
    } catch (error) {
      setStatus(notificationErrorMessage("예약 취소", error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <AppText variant="bodyBold">예약 알림</AppText>
      {supportsNotifications ? (
        <>
          <TestButton
            label="즉시 알림 보내기"
            onPress={() => sendNotification(true)}
            disabled={busy}
          />
          <TestButton
            label={`${testNotificationDelay}초 뒤 알림 예약`}
            onPress={() => sendNotification(false)}
            disabled={busy}
          />
          <TestButton
            label="예약 취소"
            onPress={cancelNotification}
            disabled={busy}
          />
          {status ? <AppText variant="caption">{status}</AppText> : null}
          {tapStatus ? <AppText variant="caption">{tapStatus}</AppText> : null}
        </>
      ) : (
        <AppText variant="caption" style={styles.caption}>
          예약 알림은 Android 또는 iOS에서 확인해 주세요.
        </AppText>
      )}
    </View>
  );
}

function notificationErrorMessage(step, error) {
  const details = [error?.code, error?.message ?? String(error)]
    .filter(Boolean)
    .join(" · ");
  return `${step} 중 오류가 발생했어요.\n${details}`;
}

function TestButton({ label, onPress, disabled = false }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        (disabled || pressed) && styles.buttonDimmed,
      ]}
    >
      <AppText variant="bodyBold" style={styles.buttonLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f6f4fa" },
  content: { padding: 18, gap: 14 },
  section: { backgroundColor: "#fff", borderRadius: 16, padding: 16, gap: 10 },
  caption: { color: "#625b70" },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#d9d3e5",
    borderRadius: 8,
  },
  reading: { fontVariant: ["tabular-nums"] },
  error: { color: "#a4243e" },
  preview: {
    width: "100%",
    aspectRatio: 4 / 3,
    backgroundColor: "#242032",
    borderRadius: 10,
    overflow: "hidden",
  },
  button: {
    minHeight: 48,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#6528d9",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDimmed: { opacity: 0.55 },
  buttonLabel: { color: "#fff" },
});
