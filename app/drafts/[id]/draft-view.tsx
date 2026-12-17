"use client";
// 초안 보기: 대기 중이면 AI 초안 만들기를 시작하고, 다 되면 제목·본문을 보여 준다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { DraftStatus } from "@/lib/drafts";

type Props = {
  id: string;
  dateLabel: string;
  status: DraftStatus;
  title: string;
  body: string;
  memo: string;
  photoUrls: string[];
  problems: string[];
};

export function DraftView(props: Props) {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/drafts/${props.id}/generate`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) setError(data.error ?? "AI가 초안을 쓰지 못했어요.");
      router.refresh();
    } catch {
      setError("인터넷 연결을 확인하고 '다시 만들기'를 눌러 주세요.");
    } finally {
      setGenerating(false);
    }
  }

  // 처음 열었을 때 아직 초안이 없으면 자동으로 만들기 시작 (한 번만)
  useEffect(() => {
    if (props.status === "pending" && !started.current) {
      started.current = true;
      void generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만 실행
  }, [props.status]);

  return (
    <div className="mt-4">
      <p className="text-sm text-neutral-500">발행일: {props.dateLabel} 아침 8시</p>

      {(props.status === "pending" || generating) && (
        <div className="mt-6 rounded-xl bg-neutral-100 p-6 text-center">
          <p className="font-semibold">AI가 초안을 쓰고 있어요 ✍️</p>
          <p className="mt-1 text-sm text-neutral-500">사진 수에 따라 30초~1분 정도 걸려요. 이 화면을 닫지 마세요.</p>
        </div>
      )}

      {props.status === "failed" && !generating && (
        <div className="mt-6 rounded-xl bg-red-50 p-6 text-center text-red-800">
          <p className="font-semibold">AI가 초안을 쓰지 못했어요.</p>
          <button
            type="button"
            onClick={generate}
            className="mt-3 h-11 rounded-lg bg-red-700 px-5 font-semibold text-white"
          >
            다시 만들기
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {props.status === "ready" && !generating && (
        <article className="mt-6">
          {props.problems.length > 0 && (
            <ul className="mb-4 list-disc rounded-lg bg-amber-50 py-2 pl-8 pr-3 text-sm text-amber-900">
              {props.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          <h1 className="text-xl font-bold">{props.title}</h1>
          <div className="mt-4 whitespace-pre-wrap leading-7">{props.body}</div>
        </article>
      )}
    </div>
  );
}
