// 매일 밤 10시(한국 시간) Vercel 예약 작업이 부르는 주소.
// 내일 초안이 없으면 네이버 메일로 알림을 보낸다. CRON_SECRET이 맞을 때만 실행한다.
import { NextResponse, type NextRequest } from "next/server";
import { alertMail, decideAlert } from "@/lib/alert";
import { tomorrowKst } from "@/lib/dates";
import { getDraftByDate } from "@/lib/drafts";
import { passwordMatches } from "@/lib/session";
import { optionalEnv } from "@/lib/env";
import { sendMailToMe } from "@/lib/mailer";

export async function GET(request: NextRequest) {
  // Vercel은 예약 작업을 부를 때 'Authorization: Bearer <CRON_SECRET>'을 붙여 보낸다
  const secret = optionalEnv("CRON_SECRET");
  const auth = request.headers.get("authorization") ?? "";
  if (!secret || !(await passwordMatches(auth, `Bearer ${secret}`))) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 401 });
  }

  try {
    const now = new Date();
    const tomorrow = tomorrowKst(now);
    const hasDraft = (await getDraftByDate(tomorrow)) !== null;
    const decision = decideAlert(now, (date) => date === tomorrow && hasDraft);

    if (decision.send) {
      const { subject, text } = alertMail(decision.dateLabel, request.nextUrl.origin);
      await sendMailToMe(subject, text);
    }
    return NextResponse.json({ date: decision.date, hasDraft: !decision.send, mailSent: decision.send });
  } catch (e) {
    console.error("[밤 10시 알림 실패]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "알림 확인 중 문제가 생겼어요." }, { status: 500 });
  }
}
