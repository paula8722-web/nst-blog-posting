// 날짜 계산은 모두 한국 시간(KST, UTC+9) 기준으로 한다.
// 서버(Vercel)는 UTC 시간으로 돌기 때문에, 그냥 new Date()로 '내일'을 구하면 날짜가 어긋날 수 있다.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 한국 시간 기준 오늘에서 days일 뒤 날짜를 'YYYY-MM-DD'로 돌려준다.
export function kstDateString(now: Date = new Date(), days = 0): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  kst.setUTCDate(kst.getUTCDate() + days);
  return kst.toISOString().slice(0, 10);
}

// 한국 시간 기준 '내일' (초안의 발행일)
export function tomorrowKst(now: Date = new Date()): string {
  return kstDateString(now, 1);
}

// 'YYYY-MM-DD'를 '12월 18일 (금)'처럼 보여 준다.
export function formatKoreanDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 (${weekday})`;
}
