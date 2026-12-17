"use client";
// 주소의 error 값에 따라 로그인 실패 이유를 보여 준다.
import { useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  wrong: "비밀번호가 맞지 않아요. 다시 입력해 주세요.",
  setup: "앱 설정(.env)이 아직 끝나지 않았어요. 키 준비 스크립트를 실행한 뒤 다시 시도해 주세요.",
};

export function LoginError() {
  const error = useSearchParams().get("error");
  const message = error ? MESSAGES[error] : null;
  if (!message) return null;
  return (
    <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  );
}
