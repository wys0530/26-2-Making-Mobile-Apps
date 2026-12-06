import { View } from "react-native";

import { AppText } from "./AppText";

//카드 배경, 제목 줄은 공통
function SummaryCard({ title, emoji, colors, children }) {
  return (
    <View
      style={{
        padding: 16,
        gap: 8,
        borderRadius: 10,
        backgroundColor: colors.cardBackground,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <AppText variant="bodyMdBold" style={{ color: colors.text }}>
          {title}
        </AppText>

        {emoji && <AppText variant="bodyMd">{emoji}</AppText>}
      </View>
      {children}
    </View>
  );
}

export default function DateSummary({
  diary,
  receivedLetter,
  certificationText,
  isFuture,
  colors,
  showFullText = false,
  diaryActions,
}) {
  return (
    <View style={{ marginTop: 12, gap: 10 }}>
      <SummaryCard title="일기" emoji={diary?.emoji} colors={colors}>
        {diary ? (
          <>
            <AppText
              variant="bodySm"
              numberOfLines={showFullText ? undefined : 3}
              style={{ color: colors.text }}
            >
              {diary.body}
            </AppText>
          </>
        ) : (
          <AppText variant="bodySm" style={{ color: colors.text }}>
            {isFuture ? "아직 오지 않은 날이에요." : "이날 남긴 일기가 없어요."}
          </AppText>
        )}
        {diaryActions}
      </SummaryCard>

      <SummaryCard title="받은 기상 메시지" colors={colors}>
        <AppText
          variant="bodySm"
          numberOfLines={showFullText ? undefined : 3}
          style={{ color: colors.text }}
        >
          {receivedLetter ??
            (isFuture
              ? "해당 날짜가 되면 확인할 수 있어요."
              : "이날 받은 메시지가 없어요.")}
        </AppText>
      </SummaryCard>

      <SummaryCard title="기상 인증" colors={colors}>
        <AppText variant="bodySm" style={{ color: colors.text }}>
          {certificationText ??
            (isFuture
              ? "해당 날짜가 되면 확인할 수 있어요."
              : "기상 인증 기록이 없어요.")}
        </AppText>
      </SummaryCard>
    </View>
  );
}
