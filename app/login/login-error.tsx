"use client";
// 주소의 error 값에 따라 로그인 실패 이유를 보여 준다.
import { useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  denied: "등록된 계정이 아니에요. 김지혜 님 카카오 계정으로 로그인해 주세요.",
  cancelled: "카카오 로그인을 취소했어요.",
  state: "로그인 확인에 실패했어요. 다시 시도해 주세요.",
  failed: "카카오 로그인 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.",
  setup: "앱 설정(.env)이 아직 끝나지 않았어요. 카카오 키를 넣은 뒤 다시 시도해 주세요.",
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
