// 모든 요청 앞에서 로그인 쿠키를 확인한다. 김지혜 님 계정으로 로그인하지 않았으면 로그인 화면으로 보낸다.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

// 로그인 없이 열려야 하는 주소
const PUBLIC_PATHS = ["/login", "/api/auth/", "/api/cron/"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const secret = process.env.SESSION_SECRET?.trim();
  const allowed = process.env.KAKAO_ALLOWED_USER_ID?.trim();
  const uid = secret
    ? await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, secret)
    : null;

  if (uid && allowed && uid === allowed) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // 정적 파일과 이미지는 검사하지 않는다
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
