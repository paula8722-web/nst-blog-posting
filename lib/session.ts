// 로그인 상태를 담는 쿠키를 만들고 검사한다.
// 쿠키 내용(사용자 표시, 만료 시각)에 SESSION_SECRET으로 서명해 위조를 막는다.
// Web Crypto만 써서 proxy와 서버 코드 어디서나 쓸 수 있다.

export const SESSION_COOKIE = "nst_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30일
export const SESSION_OWNER = "owner"; // 사용자가 1명이라 고정 값

type SessionPayload = { uid: string; exp: number };

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

// 입력한 비밀번호가 맞는지 비교한다. 두 값을 같은 길이의 해시로 바꿔 비교해, 응답 시간으로 비밀번호를 추측하기 어렵게 한다.
export async function passwordMatches(input: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// 서명된 세션 값을 만든다.
export async function createSessionToken(uid: string, secret: string, now = Date.now()): Promise<string> {
  const payload: SessionPayload = { uid, exp: Math.floor(now / 1000) + SESSION_MAX_AGE_SECONDS };
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

// 서명과 만료를 확인하고, 통과하면 사용자 표시 값을 돌려준다. 실패하면 null.
export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  now = Date.now(),
): Promise<string | null> {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(secret),
      fromBase64Url(signature) as BufferSource,
      encoder.encode(body),
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SessionPayload;
    if (typeof payload.uid !== "string" || payload.exp * 1000 < now) return null;
    return payload.uid;
  } catch {
    return null;
  }
}
