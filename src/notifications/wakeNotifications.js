import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { format } from "date-fns";

import {
  loadWakeSettings,
  saveWakeSettings,
} from "../storage/wakeSettingsStorage";

// 요일을 선택하지 않았을 때 사용하는 한 번짜리 예약의 고정 ID
const WAKE_NOTIFICATION_ID = "to-morrow:wake-once";

// Android 기기 설정에서 기상 알림을 묶어 관리하는 채널 ID
const WAKE_CHANNEL_ID = "wake-alarm";

// 뒤에 요일 번호 0~6을 붙여 반복 예약 ID 생성
const WEEKLY_ID_PREFIX = "to-morrow:wake-weekly-";

// 탭 응답 확인과 예약 취소에 사용할 기상 알림 ID 8개
const WAKE_IDS = [
  WAKE_NOTIFICATION_ID,
  // day는 배열 인덱스 0~6. _는 여기서 사용하지 않는 첫 번째 인자
  ...Array.from({ length: 7 }, (_, day) => WEEKLY_ID_PREFIX + day),
];

//알림 권한 확인
function canShowNotifications(permission) {
  return (
    permission.granted ||
    permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  );
}

// 권한 확인 및 채널 설정하는 함수
async function prepareWakeNotifications() {
  let channelId;

  if (Platform.OS === "android") {
    try {
      //알림 채널 설정.
      const channel = await Notifications.setNotificationChannelAsync(
        WAKE_CHANNEL_ID,
        {
          name: "기상 알림", // 기기 설정에 보이는 이름
          importance: Notifications.AndroidImportance.HIGH, //중요도
          sound: "default", //기기의 기본 알림음 사용
        },
      );

      //만약 중요도가 NONE이면 사용자에게 설정 안내 후 저장을 중단함 (만약 채널 정보가 없다면 속성 읽기를 생략)
      if (channel?.importance === Notifications.AndroidImportance.NONE) {
        throw new Error("휴대폰 설정에서 기상 알림 채널을 켜 주세요.");
      }

      channelId = WAKE_CHANNEL_ID;
    } catch (error) {
      // Expo Go에서 채널 생성 오류가 나면 기본 채널 사용
      if (!/NullPointerException/i.test(error?.message ?? "")) {
        throw error;
      }
    }
  }

  //현재 권한 먼저 읽고, 아직 허용되지 않았으면 다시 물을 수 있을때 요청하도록 함.
  let permission = await Notifications.getPermissionsAsync();

  if (!canShowNotifications(permission) && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync();
  }

  if (!canShowNotifications(permission)) {
    throw new Error("휴대폰 설정에서 알림 권한을 허용해 주세요.");
  }

  return channelId;
}

function supportsNotifications() {
  return Platform.OS === "android" || Platform.OS === "ios";
}

//현재 시간 기준으로 지금 이후 가장 가까운 예약 시간을 계산함
//settings는 기상 알림 설정에서 고른 값을 담은 객체.
function getNextWakeDate(settings, now = new Date()) {
  const { hour, minute, repeatDays } = settings;
  const wakeDate = new Date(now);

  // 먼저 오늘 날짜에 사용자가 입력한 시·분을 맞춤
  wakeDate.setHours(hour, minute, 0, 0);

  if (repeatDays.length === 0) {
    // 예를 들어 지금이 06:50이고 입력한 시각이 07:00이면 오늘로 예약(알림 시각이 현재보다 늦음)
    if (wakeDate > now) return wakeDate;

    // 오늘 그 시각이 이미 왔거나 지났으면 내일 같은 시각으로 예약
    wakeDate.setDate(wakeDate.getDate() + 1); //다음날로 date 설정
    wakeDate.setHours(hour, minute, 0, 0);
    return wakeDate;
  }

  // 오늘(offeset 0)부터 일주일 뒤(offset 7)까지 보면서 가장 가까운 반복 요일을 찾음
  //오늘이 유일한 반복 요일이고 설정 시각이 지났다면 7일 뒤까지 검색하게 됨.
  for (let offset = 0; offset <= 7; offset += 1) {
    const date = new Date(now);
    date.setDate(date.getDate() + offset); //오늘 날짜에 offset 더하면 후보 날짜로 이동하게 됨.
    date.setHours(hour, minute, 0, 0);

    //현재보다 미래이고 선택한 반복 요일에 속하면 첫 후보로 반환함
    if (date > now && repeatDays.includes(date.getDay())) return date;
  }

  throw new Error("반복 요일을 확인해 주세요.");
}

// 기록 화면이 앞으로 도착할 알림이 있는지 표시할 때 사용하는 함수
// 한 번짜리는 지난 시각이면 표시를 끄고, 반복 예약은 다음 반복이 있으므로 유지함
export function hasUpcomingWakeAlarm(settings, now = new Date()) {
  if (!settings?.enabled || !Number.isFinite(settings.scheduledAt))
    return false;

  return settings.repeatDays.length > 0 || settings.scheduledAt > now.getTime();
}

// 미션에 진입할 수 있는 오늘 날짜를 반환함. 해당하지 않으면 null을 반환함
// 저장된 예약 시각이 지났는지로 판단함
export function getDueWakeDate(settings, now = new Date()) {
  if (!settings?.enabled || !Number.isFinite(settings.scheduledAt)) return null;

  const todayKey = format(now, "yyyy-MM-dd");
  const firstDate = new Date(settings.scheduledAt);

  // 선택한 반복 요일이 없으면 한 번짜리 알림으로 처리 (repeatDays에는 반복 요일이 1(월), 3(수) 형태로 포함됨)
  if (settings.repeatDays.length === 0) {
    // 예약 날짜와 오늘 날짜가 같고, 예약 시각에 도달했거나 지났으면 오늘 날짜(today) 반환
    // 예약 날짜가 다르거나 아직 예약 시각 전이면 null 반환
    return format(firstDate, "yyyy-MM-dd") === todayKey && firstDate <= now
      ? todayKey
      : null;
  }

  if (!settings.repeatDays.includes(now.getDay())) return null;

  // 반복 설정을 저장하기 전에 이미 지나간 시각은 이번 예약에 포함하지 않음
  const todayAlarm = new Date(now);
  todayAlarm.setHours(settings.hour, settings.minute, 0, 0);

  return todayAlarm >= firstDate && todayAlarm <= now ? todayKey : null;
}

// 지금 설정에 대응하는 ID 목록을 만들어 설정 데이터에 함께 기록
function notificationIdsFor(settings) {
  if (!settings?.enabled || !Number.isFinite(settings.scheduledAt)) return [];

  return settings.repeatDays.length > 0
    ? settings.repeatDays.map((day) => WEEKLY_ID_PREFIX + day)
    : [WAKE_NOTIFICATION_ID];
}

// 알림 제목과 본문은 공통으로 쓰고, 한 번 또는 반복 여부는 호출부의 trigger로 전달함
async function scheduleWakeNotification(identifier, trigger, channelId) {
  // 같은 ID로 다시 예약하면 기존 기상 알림을 새 시각으로 교체
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: "기상 알림",
      body: "좋은 아침이에요. 앱을 열어 기상 미션을 시작해 보세요.",
      sound: "default",
    },
    trigger: { ...trigger, ...(channelId ? { channelId } : {}) }, // 채널 준비에 성공한 안드로이드에서만 전용 채널을 트리거에 붙
  });
}

// 기기에 새 예약을 반영하고, 새 설정에 들어 있지 않은 기존 기상 예약을 취소
async function applyWakeSchedule(settings, channelId) {
  const wantedIds = [];

  if (settings?.enabled && Number.isFinite(settings.scheduledAt)) {
    if (settings.repeatDays.length === 0) {
      // 기기 테스트와 같은 방식으로, 예약 시각까지 남은 초를 전달
      // 밀리초를 초로 바꾸고 올림해서, 초 단위로 바꾸는 과정에서 알림이 앞당겨지지 않게 함
      const seconds = Math.ceil((settings.scheduledAt - Date.now()) / 1000);

      if (seconds > 0) {
        await scheduleWakeNotification(
          WAKE_NOTIFICATION_ID,
          {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds,
            repeats: false,
          },
          channelId,
        );
        wantedIds.push(WAKE_NOTIFICATION_ID);
      }
    } else {
      for (const day of settings.repeatDays) {
        // 월, 수, 금이라면 세 요일에 각각 주간 반복 예약(ID)을 한 개씩 만듦
        const id = WEEKLY_ID_PREFIX + day;

        // Date.getDay()는 일요일이 0, Expo의 반복 요일은 일요일이 1
        await scheduleWakeNotification(
          id,
          {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: day + 1,
            hour: settings.hour,
            minute: settings.minute,
          },
          channelId,
        );
        wantedIds.push(id);
      }
    }
  }

  // 기상 예약 중 이번 설정에 없는 ID만 취소
  // -> 새 예약을 등록한 뒤 불필요한 기존 예약 정리
  // 예: 월·수에서 월요일만 남기면 수요일 ID 취소. 끄면 wantedIds가 비어 모두 취소
  // 저장 실패 후 이전 설정을 복구할 때도 이 단계 실행. 기기 테스트 ID는 대상에서 제외

  for (const id of WAKE_IDS) {
    if (!wantedIds.includes(id)) {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
  }
}

// 기상 알림 설정 "저장하기" 클릭 시 사용하는 함수
export async function saveWakeAlarm(settings) {
  const isPhone = supportsNotifications();

  //지원하지 않는 환경에서 예약을 켜면 오류 표시.
  if (!isPhone && settings.enabled) {
    throw new Error("기상 알림 예약은 휴대폰에서 사용할 수 있어요.");
  }

  const previous = await loadWakeSettings(); //예약 수정 중 실패에 대비하여 이전 알림을 previous에 저장
  const channelId = settings.enabled // 알림을 켤 때만 권한 확인과 채널 준비를 기다림. 끌 때는 준비 과정 생략
    ? await prepareWakeNotifications()
    : undefined;
  const date = settings.enabled ? getNextWakeDate(settings) : null;
  const next = {
    ...settings,
    scheduledAt: date ? date.getTime() : null,
    notificationChannelId: date ? (channelId ?? null) : null,
  };
  next.notificationIds = notificationIdsFor(next);
  next.notificationId =
    next.repeatDays.length === 0 ? (next.notificationIds[0] ?? null) : null;

  try {
    if (isPhone) await applyWakeSchedule(next, channelId);
    await saveWakeSettings(next);
  } catch (error) {
    // 예약이나 취소에 실패하면 저장한 설정도 이전 값으로 되돌림
    // 이전 설정은 그대로 저장돼 있으므로 바뀐 기기 예약을 이전 설정으로 맞춤
    if (isPhone) {
      try {
        const previousChannel = previous?.notificationChannelId ?? channelId;
        await applyWakeSchedule(previous, previousChannel); // 예약이 일부라도 바뀌었을 수 있어 이전 설정으로 다시 예약을 적용해 봄
      } catch (restoreError) {
        // 복구도 실패 경우에는 로그를 남기고 원래 오류를 다시 전달함
        console.warn("이전 기상 예약을 복구하지 못했어요.", restoreError);
      }
    }
    throw error;
  }
}

// 앱이 켜져 있을 때 기상 알림의 배너·목록·소리 표시 여부를 정함
export function showWakeNotificationsInForeground() {
  if (!supportsNotifications()) return;

  //앱을 사용 중일 때 도착한 알림의 표시 방식 설정
  Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => {
      const isWake = WAKE_IDS.includes(request.identifier);
      return {
        shouldShowBanner: isWake, //화면 위쪽 알림 배너
        shouldShowList: isWake, //알림 목록에 표시
        shouldPlaySound: isWake, //기상 알림에 소리 재생 요청
        shouldSetBadge: false, //이 처리로 앱 아이콘 배지 숫자 변경 생략
      };
    },
  });
}

// 알림을 눌렀을 때 들어오는 응답 구독. onTap은 _layout.jsx에서 전달한 openWakeMission
// 기상 알림 ID면 onTap 호출. 예약 시각과 완료·건너뛰기 기록은 루트 화면에서 확인
export function listenToWakeNotificationTap(onTap) {
  if (!supportsNotifications()) return null;

  return Notifications.addNotificationResponseReceivedListener((response) => {
    if (WAKE_IDS.includes(response.notification.request.identifier)) onTap();
  });
}
