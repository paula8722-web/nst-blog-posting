// 밤 10시 알림 판단: 어느 날짜를 확인할지, 메일을 보낼지 정한다. (계산만 하므로 테스트하기 쉽다)
import { formatKoreanDate, tomorrowKst } from "./dates";

export type AlertDecision = { date: string; dateLabel: string; send: boolean };

// 지금 시각 기준 한국 '내일'의 초안이 없으면 알림을 보낸다.
// Vercel 예약 작업이 최대 1시간 늦어도(밤 10~11시) 같은 '내일'을 확인한다.
export function decideAlert(now: Date, hasDraftFor: (date: string) => boolean): AlertDecision {
  const date = tomorrowKst(now);
  return { date, dateLabel: formatKoreanDate(date), send: !hasDraftFor(date) };
}

export function alertMail(dateLabel: string, appUrl: string) {
  const subject = `[NST포스팅] 내일(${dateLabel}) 올릴 사진이 없어요`;
  const text = [
    `내일(${dateLabel}) 아침 8시에 올릴 블로그 초안이 아직 없어요.`,
    "",
    "오늘 찍은 현장 사진과 메모를 올려 주세요.",
    `앱 열기: ${appUrl}`,
    "",
    "— NST시공 포스팅 도우미 (매일 밤 10시 자동 확인)",
  ].join("\n");
  return { subject, text };
}
