//센서를 활용한 미션: 일정 횟수 이상 핸드폰 흔들기
import { useEffect, useState } from "react";
import { Accelerometer } from "expo-sensors";

import { AppText } from "../AppText";

export default function ShakeMission({ active, onPass, colors }) {
  // 0~12 중 하나에 8을 더해, 처음에만 8~20회 중 하나를 뽑음
  const [targetCount] = useState(() => Math.floor(Math.random() * 13) + 8);
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!active) return;

    let listening = true;
    let subscription;
    let readyForShake = false;
    let lastShakeAt = -Infinity;

    async function startMeasuring() {
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (!listening) return;

        if (!available) {
          setError("이 휴대폰에서 가속도계를 사용할 수 없어요.");
          return;
        }

        setError("");

        // 짧은 움직임도 포착할 수 있도록 약 40ms마다 측정 요청
        // 1000ms ÷ 40ms로 초당 약 25회 측정
        Accelerometer.setUpdateInterval(40);
        subscription = Accelerometer.addListener(({ x, y, z, timestamp }) => {
          //측정 값이 새로 들어올 때마다 이 안의 흔들기 판정 코드가 실행됨.(addListener는 측정 시작할 때 한 번 실행됨)
          if (!listening) return;

          // 좌우·위아래·앞뒤를 한 크기로 합쳐 특정 축에 의존하지 않고 판정
          // 가속도계 값에는 중력도 들어 있어 정지 상태의 크기는 약 1g
          const magnitude = Math.sqrt(x * x + y * y + z * z);

          // 정지 상태에 가까운 1.2g 이하로 내려와야 다음 흔들기를 셀 수 있음
          if (magnitude <= 1.2) {
            readyForShake = true;
            return;
          }

          // 준비된 상태에서 1.6g 이상인 큰 움직임만 흔들기 후보로 봄
          // 한 번 후보로 잡으면 다시 1.2g 이하로 내려갈 때까지 높은 값은 무시함
          if (!readyForShake || magnitude < 1.6) return;
          readyForShake = false;

          // 센서 시각을 초에서 밀리초로 바꾸고, 직전 카운트와 간격을 확인
          // 한 번의 흔들림에서 생긴 여러 피크를 줄이기 위해
          // 마지막으로 센 시각부터 최소 300ms가 지난 경우에만 횟수를 올림
          const timeMs = timestamp * 1000;
          if (timeMs - lastShakeAt < 300) return;

          lastShakeAt = timeMs;
          setCount((previous) => Math.min(previous + 1, targetCount)); //Math.min은 목표가 10회일 때 카운트가 11로 넘어가지 않게
        });
      } catch {
        if (listening) setError("흔들기 측정을 시작하지 못했어요.");
      }
    }

    startMeasuring();

    return () => {
      listening = false;
      subscription?.remove(); //구독이 있으면 이벤트 리스너 제거
    };
  }, [active, targetCount]);

  useEffect(() => {
    //상위 화면에 통과 전달
    if (active && count === targetCount) {
      onPass(); // 미션 통과
    }
  }, [active, count, onPass, targetCount]);

  return (
    <>
      <AppText style={{ color: colors.text }}>
        휴대폰을 {targetCount}번 흔들어 주세요.
      </AppText>
      <AppText
        variant="heading"
        style={{ color: colors.text, textAlign: "center" }}
      >
        {count} / {targetCount}
      </AppText>
      {error !== "" && (
        <AppText style={{ color: colors.text }}>{error}</AppText>
      )}
    </>
  );
}
