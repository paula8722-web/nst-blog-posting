// 비밀번호 확인: 맞으면 로그인 쿠키를 주고 첫 화면으로, 틀리면 로그인 화면으로 돌려보낸다.
import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  SESSION_OWNER,
  createSessionToken,
  passwordMatches,
} from "@/lib/session";
import { optionalEnv } from "@/lib/env";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const expected = optionalEnv("APP_PASSWORD");
  const secret = optionalEnv("SESSION_SECRET");
  if (!expected || !secret) {
    return NextResponse.redirect(new URL("/login?error=setup", origin), 303);
  }

  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  if (!(await passwordMatches(password, expected))) {
    return NextResponse.redirect(new URL("/login?error=wrong", origin), 303);
  }

  const res = NextResponse.redirect(new URL("/", origin), 303);
  res.cookies.set(SESSION_COOKIE, await createSessionToken(SESSION_OWNER, secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}
