// 로그아웃: 로그인 쿠키를 지우고 로그인 화면으로 보낸다.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST(request: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", request.nextUrl.origin), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
