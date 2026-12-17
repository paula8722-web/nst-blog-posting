// 첫 화면. 로그인한 사람만 들어올 수 있다(proxy.ts에서 확인).
// 사진 + 메모 올리기 기능은 다음 단계에서 이 화면에 들어간다.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">NST시공 포스팅 도우미</h1>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="text-sm text-neutral-500 underline">
            로그아웃
          </button>
        </form>
      </header>

      <section className="mt-10 rounded-xl border border-neutral-200 p-6 text-center">
        <p className="text-lg font-semibold">로그인되었어요 👋</p>
        <p className="mt-2 text-sm text-neutral-500">
          사진과 메모를 올리는 화면은 다음 단계에서 만들어요.
        </p>
      </section>
    </main>
  );
}
