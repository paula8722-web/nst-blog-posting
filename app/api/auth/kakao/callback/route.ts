// 카카오 로그인 후 돌아오는 주소. 본인 계정인지 확인하고 로그인 쿠키와 알림용 토큰을 저장한다.
import { NextResponse, type NextRequest } from "next/server";
import {
  KAKAO_STATE_COOKIE as STATE_COOKIE,
  exchangeCode,
  fetchKakaoUserId,
  saveKakaoTokens,
} from "@/lib/kakao";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createSessionToken } from "@/lib/session";
import { optionalEnv, requireEnv } from "@/lib/env";

function toLogin(origin: string, error: string) {
  const res = NextResponse.redirect(new URL(`/login?error=${error}`, origin));
  res.cookies.delete(STATE_COOKIE);
  return res;
}

// 처음 설정할 때만 보이는 안내: 내 카카오 회원번호를 .env에 넣으라고 알려 준다
function firstSetupPage(kakaoUserId: string) {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>처음 설정</title></head>
<body style="font-family:sans-serif;max-width:480px;margin:40px auto;padding:0 16px;line-height:1.6">
<h1 style="font-size:20px">카카오 로그인은 됐어요. 한 가지만 더 설정해 주세요</h1>
<p>내 카카오 회원번호: <strong>${kakaoUserId.replace(/\D/g, "")}</strong></p>
<p>이 번호를 <code>.env</code>의 <code>KAKAO_ALLOWED_USER_ID=</code> 뒤에 넣고 개발 서버를 다시 시작한 뒤, 다시 로그인하세요.
이 번호의 계정만 앱에 들어올 수 있게 됩니다.</p>
<p><a href="/login">로그인 화면으로</a></p></body></html>`;
  const res = new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  res.cookies.delete(STATE_COOKIE);
  return res;
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const params = request.nextUrl.searchParams;

  // 사용자가 카카오 화면에서 '취소'를 누른 경우
  if (params.get("error")) return toLogin(origin, "cancelled");

  const code = params.get("code");
  const state = params.get("state");
  const savedState = request.cookies.get(STATE_COOKIE)?.value;
  if (!code || !state || !savedState || state !== savedState) return toLogin(origin, "state");

  try {
    const token = await exchangeCode(code, origin);
    const kakaoUserId = await fetchKakaoUserId(token.access_token);

    const allowed = optionalEnv("KAKAO_ALLOWED_USER_ID");
    if (!allowed) return firstSetupPage(kakaoUserId);
    if (kakaoUserId !== allowed) return toLogin(origin, "denied");

    await saveKakaoTokens(kakaoUserId, token);

    const session = await createSessionToken(kakaoUserId, requireEnv("SESSION_SECRET"));
    const res = NextResponse.redirect(new URL("/", origin));
    res.cookies.set(SESSION_COOKIE, session, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch (e) {
    console.error("[카카오 로그인 실패]", e instanceof Error ? e.message : e);
    return toLogin(origin, "failed");
  }
}
