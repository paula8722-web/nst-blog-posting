"use client";
// 초안 확인·수정·복사: 제목과 본문을 고쳐 저장하고, 네이버 글쓰기에 붙여 넣을 수 있게 복사한다.
import { useState } from "react";
import { BODY_MAX, BODY_MIN, TITLE_MAX, checkDraft, countChars } from "@/lib/draft-rules";

type Props = { id: string; title: string; body: string; photoUrls: string[] };

// 클립보드 복사. 보안 연결(https, localhost)이 아니면 예전 방식으로 복사한다.
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function DraftEditor(props: Props) {
  const [title, setTitle] = useState(props.title);
  const [body, setBody] = useState(props.body);
  const [saved, setSaved] = useState({ title: props.title, body: props.body });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const dirty = title !== saved.title || body !== saved.body;
  const check = checkDraft({ title, body });

  async function save() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/drafts/${props.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error ?? "저장하지 못했어요." });
        return;
      }
      setSaved({ title: title.trim(), body: body.trim() });
      setNotice({ kind: "ok", text: "저장했어요. 다른 기기에서도 같은 내용이 보여요." });
    } catch {
      setNotice({ kind: "error", text: "인터넷 연결을 확인하고 다시 저장해 주세요." });
    } finally {
      setSaving(false);
    }
  }

  async function copy(what: "제목" | "본문", text: string) {
    const ok = await copyText(text);
    setNotice(
      ok
        ? { kind: "ok", text: `${what}을 복사했어요. 네이버 글쓰기에 붙여 넣으세요.` }
        : { kind: "error", text: `${what}을 복사하지 못했어요. 직접 길게 눌러 복사해 주세요.` },
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-5">
      {/* 제목 */}
      <section>
        <div className="flex items-baseline justify-between">
          <label htmlFor="title" className="font-semibold">
            제목
          </label>
          <span className={`text-xs ${countChars(title) > TITLE_MAX ? "text-red-600" : "text-neutral-500"}`}>
            {countChars(title)}/{TITLE_MAX}자
          </span>
        </div>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-2 h-12 w-full rounded-lg border border-neutral-300 px-3 text-base font-semibold outline-none focus:border-neutral-900"
        />
      </section>

      {/* 본문 */}
      <section>
        <div className="flex items-baseline justify-between">
          <label htmlFor="body" className="font-semibold">
            본문
          </label>
          <span
            className={`text-xs ${check.bodyLength < BODY_MIN || check.bodyLength > BODY_MAX ? "text-red-600" : "text-neutral-500"}`}
          >
            {check.bodyLength.toLocaleString()}자 (목표 {BODY_MIN.toLocaleString()}~{BODY_MAX.toLocaleString()}자)
          </span>
        </div>
        <textarea
          id="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={22}
          className="mt-2 w-full rounded-lg border border-neutral-300 p-3 text-base leading-7 outline-none focus:border-neutral-900"
        />
        <p className="text-xs text-neutral-500">본문의 [사진 N] 자리에 아래 N번 사진을 넣으면 돼요.</p>
      </section>

      {check.problems.length > 0 && (
        <ul className="list-disc rounded-lg bg-amber-50 py-2 pl-8 pr-3 text-sm text-amber-900">
          {check.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {/* 사진 순서 미리보기 */}
      <section>
        <h2 className="font-semibold">사진 순서</h2>
        <div className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-5">
          {props.photoUrls.map((url, i) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
              className="relative block aspect-square overflow-hidden rounded-lg bg-neutral-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 비공개 보관함의 1시간짜리 주소라 이미지 최적화를 쓰지 않는다 */}
              <img src={url} alt={`사진 ${i + 1}`} className="h-full w-full object-cover" />
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white">사진 {i + 1}</span>
            </a>
          ))}
        </div>
        <p className="mt-1 text-xs text-neutral-500">사진을 누르면 원본 크기로 열려요. 길게 누르거나 오른쪽 클릭으로 저장할 수 있어요.</p>
      </section>

      {notice && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${notice.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
        >
          {notice.text}
        </p>
      )}

      {/* 저장·복사 버튼 */}
      <div className="sticky bottom-0 -mx-5 grid grid-cols-3 gap-2 border-t border-neutral-200 bg-background/95 px-5 py-3 backdrop-blur">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className="h-12 rounded-lg bg-neutral-900 font-semibold text-white disabled:opacity-40"
        >
          {saving ? "저장 중…" : dirty ? "저장" : "저장됨"}
        </button>
        <button
          type="button"
          onClick={() => copy("제목", title.trim())}
          className="h-12 rounded-lg border border-neutral-300 font-semibold"
        >
          제목 복사
        </button>
        <button
          type="button"
          onClick={() => copy("본문", body.trim())}
          className="h-12 rounded-lg border border-neutral-300 font-semibold"
        >
          본문 복사
        </button>
      </div>
    </div>
  );
}
