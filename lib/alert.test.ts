// 날짜 판단 테스트: 한국 시간 기준 '내일' 계산과 알림 보낼지 판단
import { describe, expect, it } from "vitest";
import { decideAlert } from "./alert";
import { formatKoreanDate, tomorrowKst } from "./dates";

describe("tomorrowKst", () => {
  it("한국 밤 10시(UTC 13시)에는 한국 날짜 기준 다음 날", () => {
    expect(tomorrowKst(new Date("2026-12-17T13:00:00Z"))).toBe("2026-12-18");
  });

  it("예약 작업이 1시간 늦어 밤 11시 59분(UTC 14:59)이어도 같은 날짜", () => {
    expect(tomorrowKst(new Date("2026-12-17T14:59:00Z"))).toBe("2026-12-18");
  });

  it("UTC로는 아직 전날이어도 한국 자정이 지나면 하루가 넘어간다", () => {
    // UTC 12/17 15:00 = 한국 12/18 00:00 → 내일은 12/19
    expect(tomorrowKst(new Date("2026-12-17T15:00:00Z"))).toBe("2026-12-19");
  });

  it("연말·월말을 넘어간다", () => {
    expect(tomorrowKst(new Date("2026-12-31T13:00:00Z"))).toBe("2027-01-01");
    expect(tomorrowKst(new Date("2027-02-28T13:00:00Z"))).toBe("2027-03-01");
  });
});

describe("formatKoreanDate", () => {
  it("요일을 붙여 보여 준다", () => {
    expect(formatKoreanDate("2026-12-18")).toBe("12월 18일 (금)");
  });
});

describe("decideAlert", () => {
  const night = new Date("2026-12-17T13:00:00Z");

  it("내일 초안이 없으면 보낸다", () => {
    expect(decideAlert(night, () => false)).toMatchObject({ date: "2026-12-18", send: true });
  });

  it("내일 초안이 있으면 보내지 않는다", () => {
    expect(decideAlert(night, (d) => d === "2026-12-18").send).toBe(false);
  });

  it("다른 날짜의 초안만 있으면 보낸다", () => {
    expect(decideAlert(night, (d) => d === "2026-12-17").send).toBe(true);
  });
});
