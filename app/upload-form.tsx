"use client";
// 사진 + 메모 올리기 양식. 사진은 휴대폰에서 바로 크기를 줄인 뒤 보낸다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MAX_PHOTOS = 10;
const MAX_MEMO = 500;
const MAX_EDGE = 1600; // 긴 변 최대 1600px
const JPEG_QUALITY = 0.8;

type Picked = { file: File; preview: string };

// 사진을 긴 변 1600px 이하 JPEG로 줄인다. (휴대폰 원본은 수 MB라 그대로 보내면 느리고 서버 한도를 넘는다)
async function shrinkPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("사진 변환 실패"))), "image/jpeg", JPEG_QUALITY),
  );
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

export function UploadForm({ dateLabel }: { dateLabel: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 화면을 떠날 때 미리보기용 임시 주소를 정리한다
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.preview)), [photos]);

  async function onPick(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    const chosen = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (chosen.length > room) setError(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요. 앞의 ${room}장만 담았어요.`);
    setBusy("사진을 준비하고 있어요…");
    try {
      const shrunk = await Promise.all(chosen.slice(0, room).map(shrinkPhoto));
      setPhotos((prev) => [...prev, ...shrunk.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    } catch {
      setError("사진을 읽지 못했어요. 다른 사진으로 다시 골라 주세요.");
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  // 사진 순서 바꾸기: 앞(-1) 또는 뒤(+1) 사진과 자리를 바꾼다. AI는 이 순서대로 [사진 1], [사진 2]…를 쓴다
  function movePhoto(index: number, step: -1 | 1) {
    setPhotos((prev) => {
      const target = index + step;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (photos.length === 0) return setError("사진을 1장 이상 골라 주세요.");
    if (!memo.trim()) return setError("메모를 한 줄 이상 적어 주세요.");

    const body = new FormData();
    body.set("memo", memo.trim());
    photos.forEach((p) => body.append("photos", p.file));

    setBusy("사진과 메모를 올리고 있어요…");
    try {
      const res = await fetch("/api/drafts", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        setError(data.error ?? "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      setPhotos([]);
      setMemo("");
      router.push(`/drafts/${data.id}`);
    } catch {
      setError("인터넷 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5">
      {/* 사진 고르기 */}
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">현장 사진</h2>
          <span className="text-sm text-neutral-500">
            {photos.length}/{MAX_PHOTOS}장
          </span>
        </div>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          ⚠️ 고객 얼굴, 집 호수, 차량 번호판이 찍히지 않았는지 확인하세요.
        </p>
        {photos.length > 1 && (
          <p className="mt-2 text-xs text-neutral-500">← → 버튼으로 순서를 바꿀 수 있어요. 이 순서대로 글에 들어가요.</p>
        )}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <div key={p.preview} className="relative aspect-square overflow-hidden rounded-lg bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element -- 내 휴대폰의 임시 미리보기라 최적화가 필요 없다 */}
              <img src={p.preview} alt={`사진 ${i + 1}`} className="h-full w-full object-cover" />
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white">{i + 1}</span>
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`사진 ${i + 1} 빼기`}
                className="absolute right-1 top-1 h-6 w-6 rounded-full bg-black/60 text-sm text-white"
              >
                ✕
              </button>
              {photos.length > 1 && (
                <div className="absolute inset-x-1 bottom-1 flex justify-between">
                  <button
                    type="button"
                    onClick={() => movePhoto(i, -1)}
                    disabled={i === 0}
                    aria-label={`사진 ${i + 1}번을 앞으로`}
                    className="h-8 w-8 rounded-full bg-black/60 text-white disabled:invisible"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => movePhoto(i, 1)}
                    disabled={i === photos.length - 1}
                    aria-label={`사진 ${i + 1}번을 뒤로`}
                    className="h-8 w-8 rounded-full bg-black/60 text-white disabled:invisible"
                  >
                    →
                  </button>
                </div>
              )}
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 text-sm text-neutral-500">
              <span className="text-2xl">＋</span>
              사진 고르기
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => onPick(e.target.files)}
              />
            </label>
          )}
        </div>
      </section>

      {/* 메모 */}
      <section>
        <label htmlFor="memo" className="font-semibold">
          메모
        </label>
        <textarea
          id="memo"
          value={memo}
          onChange={(e) => setMemo(e.target.value.slice(0, MAX_MEMO))}
          rows={4}
          placeholder={"예) 분당 정자동 아파트 욕실 리모델링\n타일 철거 후 방수, 600각 포세린 타일 시공"}
          className="mt-2 w-full rounded-lg border border-neutral-300 p-3 text-base outline-none focus:border-neutral-900"
        />
        <p className="text-right text-xs text-neutral-500">
          {memo.length}/{MAX_MEMO}자 · 현장 위치, 공정, 자재를 적으면 글이 정확해져요
        </p>
      </section>

      {/* 발행일 (내일로 고정) */}
      <p className="text-sm text-neutral-600">
        발행일: <strong>{dateLabel} 아침 8시</strong> (내일로 고정)
      </p>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy !== null}
        className="h-12 rounded-lg bg-neutral-900 font-semibold text-white disabled:opacity-50"
      >
        {busy ?? "초안 만들기"}
      </button>
    </form>
  );
}
