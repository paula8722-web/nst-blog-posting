// 사진 + 메모를 받아 내일 날짜 초안으로 저장한다. (로그인은 proxy.ts에서 확인)
import { NextResponse, type NextRequest } from "next/server";
import { tomorrowKst } from "@/lib/dates";
import { MAX_MEMO_LENGTH, MAX_PHOTOS, createDraft } from "@/lib/drafts";

const MAX_PHOTO_BYTES = 3 * 1024 * 1024; // 줄인 사진 1장 최대 3MB

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const memo = String(form.get("memo") ?? "").trim();
  const photos = form.getAll("photos").filter((p): p is File => p instanceof File && p.size > 0);

  if (!memo) return fail("메모를 한 줄 이상 적어 주세요.");
  if (memo.length > MAX_MEMO_LENGTH) return fail(`메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있어요.`);
  if (photos.length === 0) return fail("사진을 1장 이상 골라 주세요.");
  if (photos.length > MAX_PHOTOS) return fail(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.`);
  if (photos.some((p) => !p.type.startsWith("image/"))) return fail("사진 파일만 올릴 수 있어요.");
  if (photos.some((p) => p.size > MAX_PHOTO_BYTES)) return fail("사진 용량이 너무 커요. 다시 골라 주세요.");

  const date = tomorrowKst();
  try {
    const draft = await createDraft(date, memo, photos);
    if (!draft) return fail("내일 초안이 이미 있어요. 첫 화면에서 열어 확인해 주세요.", 409);
    return NextResponse.json({ id: draft.id, date });
  } catch (e) {
    console.error("[초안 저장 실패]", e instanceof Error ? e.message : e);
    return fail("저장 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.", 500);
  }
}
