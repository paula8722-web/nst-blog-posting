// 초안 수정 저장: 고친 제목과 본문을 저장한다. (로그인은 proxy.ts에서 확인)
import { NextResponse, type NextRequest } from "next/server";
import { getDraftById, updateDraft } from "@/lib/drafts";
import { checkDraft } from "@/lib/draft-rules";

const MAX_TEXT = 5000; // 실수로 아주 긴 글이 저장되지 않게 막는 상한

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/drafts/[id]">) {
  const { id } = await ctx.params;
  const input = (await request.json().catch(() => null)) as { title?: unknown; body?: unknown } | null;
  const title = typeof input?.title === "string" ? input.title.trim() : null;
  const body = typeof input?.body === "string" ? input.body.trim() : null;
  if (title === null || body === null) return NextResponse.json({ error: "제목과 본문을 보내 주세요." }, { status: 400 });
  if (!title || !body) return NextResponse.json({ error: "제목과 본문은 비워 둘 수 없어요." }, { status: 400 });
  if (title.length > MAX_TEXT || body.length > MAX_TEXT) {
    return NextResponse.json({ error: "글이 너무 길어요." }, { status: 400 });
  }

  const draft = await getDraftById(id);
  if (!draft) return NextResponse.json({ error: "초안을 찾을 수 없어요." }, { status: 404 });

  try {
    const saved = await updateDraft(id, { title, body, status: "ready" });
    return NextResponse.json({ ok: true, updated_at: saved.updated_at, problems: checkDraft({ title, body }).problems });
  } catch (e) {
    console.error("[초안 저장 실패]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
  }
}
