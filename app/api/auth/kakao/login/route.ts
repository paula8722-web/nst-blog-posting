// '카카오로 로그인' 버튼을 누르면 카카오 로그인 화면으로 보낸다.
import { NextResponse, type NextRequest } from "next/server";
import { KAKAO_STATE_COOKIE as STATE_COOKIE, kakaoAuthorizeUrl } from "@/lib/kakao";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  let authorizeUrl: string;
  try {
    // 다른 사이트가 로그인 과정을 끼워 넣지 못하게 임의 값(state)을 쿠키에 두고 돌아올 때 비교한다
    const state = crypto.randomUUID();
    authorizeUrl = kakaoAuthorizeUrl(origin, state);
    const res = NextResponse.redirect(authorizeUrl);
    res.cookies.set(STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: 600,
    });
    return res;
  } catch {
    return NextResponse.redirect(new URL("/login?error=setup", origin));
  }
}
