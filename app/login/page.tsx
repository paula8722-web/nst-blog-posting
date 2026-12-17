// 로그인 화면: 비밀번호 입력 칸과 '들어가기' 버튼, 실패했을 때의 안내 문구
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

        {/* 비밀번호를 서버로 보내 확인한다 */}
        <form action="/api/auth/login" method="post" className="mt-8 text-left">
          <label htmlFor="password" className="text-sm font-medium">
            비밀번호
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-2 h-12 w-full rounded-lg border border-neutral-300 px-4 text-base outline-none focus:border-neutral-900"
          />
          <button
            type="submit"
            className="mt-4 h-12 w-full rounded-lg bg-neutral-900 font-semibold text-white hover:bg-neutral-700"
          >
            들어가기
          </button>
        </form>
      </div>
    </main>
  );
}
