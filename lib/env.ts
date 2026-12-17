// .env 값을 읽는 곳. 값이 없으면 어떤 키를 넣어야 하는지 한국어로 알려 준다.

export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`.env에 ${name} 값이 없습니다. 값을 넣은 뒤 개발 서버를 다시 시작하세요.`);
  }
  return value;
}

export function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}
