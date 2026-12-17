// 초안 규칙 검사 테스트: 글자 수, 제목 길이, 가격 표기
import { describe, expect, it } from "vitest";
import { checkDraft, countChars, hasPrice } from "./draft-rules";

const body = (n: number) => "가".repeat(n);

describe("countChars", () => {
  it("공백은 세고 줄바꿈은 세지 않는다", () => {
    expect(countChars("가 나\n다")).toBe(4);
    expect(countChars("가\r\n나")).toBe(2);
  });
});

describe("hasPrice", () => {
  it.each(["350만 원", "1,200,000원", "3천원", "₩50,000", "평당 120만원"])("'%s'는 가격으로 본다", (text) => {
    expect(hasPrice(`시공 비용은 ${text}입니다`)).toBe(true);
  });

  it.each(["600각 타일", "2일 동안 시공", "30평 아파트", "원목 마루", "원래 있던 타일"])("'%s'는 가격이 아니다", (text) => {
    expect(hasPrice(text)).toBe(false);
  });
});

describe("checkDraft", () => {
  it("규칙을 모두 지키면 통과", () => {
    expect(checkDraft({ title: "분당 아파트 욕실 리모델링", body: body(1200) }).ok).toBe(true);
  });

  it("본문 1,000자 미만·1,500자 초과는 실패", () => {
    expect(checkDraft({ title: "제목", body: body(999) }).ok).toBe(false);
    expect(checkDraft({ title: "제목", body: body(1000) }).ok).toBe(true);
    expect(checkDraft({ title: "제목", body: body(1500) }).ok).toBe(true);
    expect(checkDraft({ title: "제목", body: body(1501) }).ok).toBe(false);
  });

  it("제목 30자 초과는 실패", () => {
    expect(checkDraft({ title: "가".repeat(31), body: body(1200) }).ok).toBe(false);
  });

  it("가격이 들어가면 실패", () => {
    const result = checkDraft({ title: "욕실 리모델링", body: body(1200) + " 총 350만 원" });
    expect(result.ok).toBe(false);
    expect(result.problems.join()).toContain("가격");
  });
});
