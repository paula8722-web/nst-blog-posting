// 저장된 사진 + 메모로 AI 초안을 만들어 저장한다. (로그인은 proxy.ts에서 확인)
import { NextResponse, type NextRequest } from "next/server";
import { generateDraft } from "@/lib/ai";
import { downloadPhoto, getDraftById, updateDraft } from "@/lib/drafts";

export async function POST(_request: NextRequest, ctx: RouteContext<"/api/drafts/[id]/generate">) {
  const { id } = await ctx.params;
  const draft = await getDraftById(id);
  if (!draft) return NextResponse.json({ error: "초안을 찾을 수 없어요." }, { status: 404 });

  try {
    const photos = await Promise.all(draft.photo_paths.map(downloadPhoto));
    const result = await generateDraft(draft.memo, photos);
    await updateDraft(id, { title: result.title, body: result.body, status: "ready" });
    return NextResponse.json({ ok: true, problems: result.problems });
  } catch (e) {
    console.error("[AI 초안 실패]", e instanceof Error ? e.message : e);
    await updateDraft(id, { status: "failed" }).catch(() => {});
    return NextResponse.json({ error: "AI가 초안을 쓰지 못했어요. '다시 만들기'를 눌러 주세요." }, { status: 502 });
  }
}
