import { NextResponse } from "next/server";
import { IS_DEMO } from "@/lib/env";
import { getRepo, getSession } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase/server";

/** ดาวน์โหลดไฟล์: ตรวจสิทธิ์ผ่าน RLS แล้วส่งต่อไปยัง signed URL อายุ 5 นาที */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) return new NextResponse("กรุณาเข้าสู่ระบบ", { status: 401 });
  const { id } = await ctx.params;
  const doc = await (await getRepo()).getDoc(id);
  if (!doc || (s.role === "client" && doc.client_id !== s.clientId)) return new NextResponse("ไม่พบไฟล์", { status: 404 });
  if (IS_DEMO || !doc.file_path)
    return new NextResponse(`ไฟล์ตัวอย่าง: ${doc.file_name}\n(โหมดเดโมไม่ได้เก็บไฟล์จริง)`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const { data, error } = await (await supabaseServer()).storage.from("documents").createSignedUrl(doc.file_path, 300);
  if (error || !data) return new NextResponse("เปิดไฟล์ไม่ได้", { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
