// 카카오 로그인(토큰 받기, 회원 정보 보기)과 토큰 저장을 담당한다.
import "server-only";
import { optionalEnv, requireEnv } from "./env";
import { supabaseAdmin } from "./supabase";

export type KakaoTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  refresh_token_expires_in?: number;
};

// 로그인 과정 위조를 막는 임의 값(state)을 잠시 담아 두는 쿠키 이름
export const KAKAO_STATE_COOKIE = "nst_kakao_state";

// 카카오 개발자 콘솔에 등록할 '리다이렉트 URI'
export function kakaoRedirectUri(origin: string): string {
  return `${origin}/api/auth/kakao/callback`;
}

// 카카오 로그인 화면 주소. talk_message는 '나에게 보내기' 알림에 필요한 동의 항목이다.
export function kakaoAuthorizeUrl(origin: string, state: string): string {
  const url = new URL("https://kauth.kakao.com/oauth/authorize");
  url.searchParams.set("client_id", requireEnv("KAKAO_REST_API_KEY"));
  url.searchParams.set("redirect_uri", kakaoRedirectUri(origin));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "talk_message");
  url.searchParams.set("state", state);
  return url.toString();
}

async function postToken(params: Record<string, string>): Promise<KakaoTokenResponse> {
  const body = new URLSearchParams({ client_id: requireEnv("KAKAO_REST_API_KEY"), ...params });
  const secret = optionalEnv("KAKAO_CLIENT_SECRET");
  if (secret) body.set("client_secret", secret);
  const res = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`카카오 토큰 요청 실패 (${res.status})`);
  return (await res.json()) as KakaoTokenResponse;
}

// 로그인 후 받은 코드로 토큰을 받는다.
export function exchangeCode(code: string, origin: string): Promise<KakaoTokenResponse> {
  return postToken({
    grant_type: "authorization_code",
    redirect_uri: kakaoRedirectUri(origin),
    code,
  });
}

// 토큰으로 카카오 회원번호를 확인한다.
export async function fetchKakaoUserId(accessToken: string): Promise<string> {
  const res = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`카카오 회원 정보 요청 실패 (${res.status})`);
  const data = (await res.json()) as { id: number | string };
  return String(data.id);
}

// 알림에 쓸 토큰을 저장한다. 사용자가 1명이라 항상 1줄(id=1)만 덮어쓴다.
export async function saveKakaoTokens(kakaoUserId: string, token: KakaoTokenResponse): Promise<void> {
  const now = Date.now();
  const { error } = await supabaseAdmin()
    .from("kakao_tokens")
    .upsert({
      id: 1,
      kakao_user_id: Number(kakaoUserId),
      access_token: token.access_token,
      refresh_token: token.refresh_token ?? "",
      access_expires_at: new Date(now + token.expires_in * 1000).toISOString(),
      refresh_expires_at: token.refresh_token_expires_in
        ? new Date(now + token.refresh_token_expires_in * 1000).toISOString()
        : null,
      updated_at: new Date(now).toISOString(),
    });
  if (error) throw new Error(`카카오 토큰 저장 실패: ${error.message}`);
}
