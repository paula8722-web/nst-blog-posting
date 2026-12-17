// OpenAI에게 사진과 메모를 보여 주고 네이버 블로그 초안(제목, 본문)을 받아 온다.
import "server-only";
import { optionalEnv, requireEnv } from "./env";
import { BODY_MAX, BODY_MIN, TITLE_MAX, checkDraft } from "./draft-rules";

// 사진을 읽을 수 있고 비용이 낮은 모델. .env의 OPENAI_MODEL로 바꿀 수 있다.
const DEFAULT_MODEL = "gpt-5.4-mini";

export type GeneratedDraft = { title: string; body: string; problems: string[] };

const SYSTEM_PROMPT = `너는 인테리어 시공업체 'NST시공'의 네이버 블로그 '시공 실제사례' 글을 쓰는 작가다.
현장 사진과 담당자의 짧은 메모만 보고, 다음 규칙을 반드시 지켜 글을 쓴다.

[규칙]
1. 제목은 ${TITLE_MAX}자 이내로 쓴다.
2. 본문은 공백 포함 ${BODY_MIN}~${BODY_MAX}자로 쓴다. (목표 약 1,200자)
3. 메모에 없는 지역명·건물명·자재명·제품명·시공 기간은 절대 지어내지 않는다. 모르면 일반적인 표현(예: '욕실 벽면', '바닥재')으로 쓴다.
4. 가격·비용·견적 금액은 절대 쓰지 않는다. 숫자와 '원'을 붙여 쓰지 않는다.
5. 본문 틀은 아래 순서로 고정한다. 소제목은 '■'로 시작하는 한 줄로 쓴다.
   ■ 현장 소개 → ■ 시공 과정 → ■ 사용 자재 → ■ 마무리
6. 사진은 올린 순서대로 본문에 넣는다. 사진 자리마다 '[사진 N]' 한 줄을 쓰고, 그 바로 아래에 그 사진 설명을 1~2문장으로 쓴다. 모든 사진(1번부터 마지막 번호까지)을 한 번씩 넣는다.
7. 사진에서 보이지 않고 메모에도 없는 내용(시공 효과의 과장, 고객 반응 등)은 쓰지 않는다.
8. 사람 얼굴, 집 호수, 차량 번호판 같은 개인정보는 사진에 보여도 글에 쓰지 않는다.
9. 말투는 친절한 존댓말(~했습니다, ~입니다)로 쓰고, 이모지와 해시태그는 쓰지 않는다.`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: `블로그 제목 (${TITLE_MAX}자 이내)` },
    body: { type: "string", description: `블로그 본문 (공백 포함 ${BODY_MIN}~${BODY_MAX}자)` },
  },
  required: ["title", "body"],
  additionalProperties: false,
} as const;

async function toDataUrl(photo: Blob): Promise<string> {
  const base64 = Buffer.from(await photo.arrayBuffer()).toString("base64");
  return `data:${photo.type || "image/jpeg"};base64,${base64}`;
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: unknown };

async function callOpenAI(messages: ChatMessage[]): Promise<{ title: string; body: string }> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("OPENAI_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: optionalEnv("OPENAI_MODEL") ?? DEFAULT_MODEL,
      messages,
      reasoning_effort: "low",
      max_completion_tokens: 6000,
      response_format: {
        type: "json_schema",
        json_schema: { name: "blog_draft", strict: true, schema: RESPONSE_SCHEMA },
      },
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`OpenAI 요청 실패 (${res.status}) ${detail.slice(0, 300)}`);
  }
  const data = (await res.json()) as { choices: { message: { content: string | null } }[] };
  const content = data.choices[0]?.message?.content;
  if (!content) throw new Error("OpenAI 응답이 비어 있습니다.");
  const parsed = JSON.parse(content) as { title: string; body: string };
  return { title: parsed.title.trim(), body: parsed.body.trim() };
}

// 사진 + 메모로 초안을 만든다. 규칙(글자 수 등)을 어기면 이유를 알려 주고 1번 다시 쓰게 한다.
export async function generateDraft(memo: string, photos: Blob[]): Promise<GeneratedDraft> {
  const images = await Promise.all(photos.map(toDataUrl));
  const userContent = [
    {
      type: "text",
      text: `[담당자 메모]\n${memo}\n\n[사진] 아래 사진 ${photos.length}장을 올린 순서대로 [사진 1]~[사진 ${photos.length}]로 넣어 주세요.`,
    },
    ...images.map((url) => ({ type: "image_url", image_url: { url, detail: "low" } })),
  ];
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userContent },
  ];

  let draft = await callOpenAI(messages);
  let check = checkDraft(draft);
  if (!check.ok) {
    // 다시 쓰기 1번: 무엇을 어겼는지 알려 준다
    messages.push({ role: "assistant", content: JSON.stringify(draft) });
    messages.push({
      role: "user",
      content: `규칙을 어긴 부분이 있어요: ${check.problems.join(" ")} 같은 내용과 틀을 유지하면서 규칙에 맞게 다시 써 주세요.`,
    });
    draft = await callOpenAI(messages);
    check = checkDraft(draft);
  }
  return { ...draft, problems: check.problems };
}
