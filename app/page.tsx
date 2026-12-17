// 첫 화면(올리기). 로그인한 사람만 들어올 수 있다(proxy.ts에서 확인).
// 위: 내일 글 있음/없음, 아래: 사진 + 메모 올리기 양식
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { formatKoreanDate, tomorrowKst } from "@/lib/dates";
import { getDraftByDate } from "@/lib/drafts";
import { UploadForm } from "./upload-form";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">NST시공 포스팅 도우미</h1>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="text-sm text-neutral-500 underline">
            로그아웃
          </button>
        </form>
      </header>

      <Suspense fallback={<p className="mt-6 text-sm text-neutral-500">불러오는 중…</p>}>
        <TomorrowSection />
      </Suspense>
    </main>
  );
}

// 요청이 올 때마다 '내일' 날짜와 초안 여부를 새로 확인한다
async function TomorrowSection() {
  await connection();
  const date = tomorrowKst();
  const label = formatKoreanDate(date);
  const draft = await getDraftByDate(date);

  return (
    <>
      {draft ? (
        <Link
          href={`/drafts/${draft.id}`}
          className="mt-6 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900"
        >
          <span>
            내일({label}) 글: <strong>있음 ✅</strong>
          </span>
          <span className="text-sm underline">초안 열기 →</span>
        </Link>
      ) : (
        <p className="mt-6 rounded-xl bg-neutral-100 px-4 py-3">
          내일({label}) 글: <strong>없음</strong>
        </p>
      )}

      {draft ? (
        <p className="mt-6 text-sm text-neutral-500">
          내일 초안은 하루에 1건이에요. 위 &lsquo;초안 열기&rsquo;에서 확인하고 고쳐 주세요.
        </p>
      ) : (
        <UploadForm dateLabel={label} />
      )}
    </>
  );
}
