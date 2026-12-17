// 초안 읽기·저장과 사진 보관을 담당한다. 서버에서만 쓴다.
import "server-only";
import { PHOTO_BUCKET, supabaseAdmin } from "./supabase";

export type DraftStatus = "pending" | "ready" | "failed";

export type Draft = {
  id: string;
  publish_date: string;
  memo: string;
  title: string | null;
  body: string | null;
  photo_paths: string[];
  status: DraftStatus;
  updated_at: string;
};

export const MAX_PHOTOS = 10;
export const MAX_MEMO_LENGTH = 500;

// 발행일 하루의 초안을 읽는다. 없으면 null.
export async function getDraftByDate(date: string): Promise<Draft | null> {
  const { data, error } = await supabaseAdmin()
    .from("drafts")
    .select("*")
    .eq("publish_date", date)
    .maybeSingle();
  if (error) throw new Error(`초안 읽기 실패: ${error.message}`);
  return data as Draft | null;
}

export async function getDraftById(id: string): Promise<Draft | null> {
  const { data, error } = await supabaseAdmin().from("drafts").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`초안 읽기 실패: ${error.message}`);
  return data as Draft | null;
}

// 사진을 보관함에 올리고 초안(대기 상태)을 만든다. 같은 날짜 초안이 이미 있으면 null.
export async function createDraft(date: string, memo: string, photos: File[]): Promise<Draft | null> {
  const sb = supabaseAdmin();
  if (await getDraftByDate(date)) return null;

  const paths: string[] = [];
  for (const [i, photo] of photos.entries()) {
    const path = `${date}/${String(i + 1).padStart(2, "0")}-${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage
      .from(PHOTO_BUCKET)
      .upload(path, photo, { contentType: photo.type || "image/jpeg" });
    if (error) {
      await sb.storage.from(PHOTO_BUCKET).remove(paths);
      throw new Error(`사진 저장 실패: ${error.message}`);
    }
    paths.push(path);
  }

  const { data, error } = await sb
    .from("drafts")
    .insert({ publish_date: date, memo, photo_paths: paths, status: "pending" })
    .select("*")
    .single();
  if (error) {
    await sb.storage.from(PHOTO_BUCKET).remove(paths);
    // 동시에 두 번 누른 경우 등 같은 날짜가 먼저 저장됐으면 '이미 있음'으로 처리
    if (error.code === "23505") return null;
    throw new Error(`초안 저장 실패: ${error.message}`);
  }
  return data as Draft;
}

// 초안 내용을 고친다.
export async function updateDraft(
  id: string,
  fields: Partial<Pick<Draft, "title" | "body" | "status">>,
): Promise<Draft> {
  const { data, error } = await supabaseAdmin()
    .from("drafts")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(`초안 수정 실패: ${error.message}`);
  return data as Draft;
}

// 비공개 사진을 잠깐(1시간) 볼 수 있는 주소를 만든다.
export async function signedPhotoUrls(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  const { data, error } = await supabaseAdmin().storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
  if (error) throw new Error(`사진 주소 만들기 실패: ${error.message}`);
  return data.map((d) => d.signedUrl ?? "");
}

// 사진 원본을 내려받는다 (AI에게 보여 줄 때 사용).
export async function downloadPhoto(path: string): Promise<Blob> {
  const { data, error } = await supabaseAdmin().storage.from(PHOTO_BUCKET).download(path);
  if (error) throw new Error(`사진 읽기 실패: ${error.message}`);
  return data;
}
