// 로그인 화면: '카카오로 로그인' 버튼 하나와, 실패했을 때의 안내 문구
import { Suspense } from "react";
import { LoginError } from "./login-error";

export const metadata = { title: "로그인 | NST시공 포스팅" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-2xl font-bold">NST시공 포스팅 도우미</h1>
        <p className="mt-3 text-sm text-neutral-500">
          현장 사진과 메모로 내일 아침 8시에 올릴 블로그 초안을 만들어요.
        </p>

        <Suspense fallback={null}>
          <LoginError />
        </Suspense>

        {/* 버튼을 누르면 카카오 로그인 화면으로 이동한다 */}
        <a
          href="/api/auth/kakao/login"
          className="mt-8 flex h-12 w-full items-center justify-center rounded-lg bg-[#FEE500] font-semibold text-black/85 hover:brightness-95"
        >
          카카오로 로그인
        </a>
      </div>
    </main>
  );
}
