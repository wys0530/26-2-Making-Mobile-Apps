import { useState } from "react";
import { Button } from "react-native";
import { Stack } from "expo-router";

import DeviceTestScreen from "./DeviceTestScreen";
import WakeMissionTestScreen from "./WakeMissionTestScreen";
import { textStyle } from "../theme/typography";

export default function DeviceTestRoute() {
  const [showMissionTest, setShowMissionTest] = useState(false);

  return (
    <>
      <Stack.Screen
        options={{
          title: showMissionTest ? "미션 테스트" : "기기 테스트",
          headerStyle: { backgroundColor: "#f6f4fa" },
          headerTintColor: "#171717",
          headerTitleStyle: textStyle("bodyLgBold"),
          headerShadowVisible: false,
          headerRight: () => (
            <Button
              title={showMissionTest ? "기기 테스트" : "미션 테스트"}
              onPress={() => setShowMissionTest((current) => !current)}
            />
          ),
        }}
      />

      {showMissionTest ? <WakeMissionTestScreen /> : <DeviceTestScreen />}
    </>
  );
}
