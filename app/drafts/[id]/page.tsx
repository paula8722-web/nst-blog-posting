// 초안 화면. 초안이 아직 없으면 AI에게 만들게 하고, 다 되면 제목·본문을 보여 준다.
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { formatKoreanDate } from "@/lib/dates";
import { getDraftById, signedPhotoUrls } from "@/lib/drafts";
import { DraftView } from "./draft-view";

export default function DraftPage({ params }: PageProps<"/drafts/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-6">
      <Link href="/" className="text-sm text-neutral-500 underline">
        ← 첫 화면
      </Link>
      <Suspense fallback={<p className="mt-6 text-sm text-neutral-500">불러오는 중…</p>}>
        <DraftSection params={params} />
      </Suspense>
    </main>
  );
}

async function DraftSection({ params }: { params: PageProps<"/drafts/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const draft = await getDraftById(id);
  if (!draft) notFound();

  const photoUrls = await signedPhotoUrls(draft.photo_paths);

  return (
    <DraftView
      // 저장 후 새 내용으로 화면을 다시 그리도록 수정 시각을 key로 쓴다
      key={draft.updated_at}
      id={draft.id}
      dateLabel={formatKoreanDate(draft.publish_date)}
      status={draft.status}
      title={draft.title ?? ""}
      body={draft.body ?? ""}
      photoUrls={photoUrls}
    />
  );
}
