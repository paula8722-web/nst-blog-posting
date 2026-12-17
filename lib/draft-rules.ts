// AI가 지킬 규칙 중 숫자로 검사할 수 있는 것을 확인한다. (PLAN.md 작업 5 참고)
// - 본문 1,000~1,500자 (공백 포함, 줄바꿈 제외)
// - 제목 30자 이내
// - 가격은 절대 쓰지 않는다

export const BODY_MIN = 1000;
export const BODY_MAX = 1500;
export const TITLE_MAX = 30;

// 글자 수: 공백은 세고 줄바꿈은 세지 않는다 (네이버 글자 수 세기와 비슷하게)
export function countChars(text: string): number {
  return Array.from(text.replace(/\r?\n/g, "")).length;
}

// 가격으로 보이는 표현: '350만 원', '1,200,000원', '3천원', '₩50,000', '평당 120만원' 등
const PRICE_PATTERNS = [
  /\d[\d,.]*\s*(만|천|억)?\s*원/,
  /₩\s*\d/,
  /\d[\d,.]*\s*(만|천|억)\s*(원|대)/,
];

export function hasPrice(text: string): boolean {
  return PRICE_PATTERNS.some((re) => re.test(text));
}

export type DraftCheck = { ok: boolean; problems: string[]; bodyLength: number };

export function checkDraft(draft: { title: string; body: string }): DraftCheck {
  const problems: string[] = [];
  const bodyLength = countChars(draft.body);
  const titleLength = countChars(draft.title);

  if (!draft.title.trim()) problems.push("제목이 비어 있어요.");
  if (titleLength > TITLE_MAX) problems.push(`제목이 ${titleLength}자예요. ${TITLE_MAX}자 이내로 줄여 주세요.`);
  if (bodyLength < BODY_MIN) problems.push(`본문이 ${bodyLength}자예요. ${BODY_MIN}자 이상이어야 해요.`);
  if (bodyLength > BODY_MAX) problems.push(`본문이 ${bodyLength}자예요. ${BODY_MAX}자 이하여야 해요.`);
  if (hasPrice(draft.title) || hasPrice(draft.body)) problems.push("가격으로 보이는 표현이 있어요. 가격은 쓰지 않아요.");

  return { ok: problems.length === 0, problems, bodyLength };
}
