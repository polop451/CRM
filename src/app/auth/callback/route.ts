import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

/** ลิงก์จากอีเมลเชิญ / รีเซ็ตรหัสผ่าน → สร้าง session แล้วไปตั้งรหัสผ่าน */
export async function GET(req: NextRequest) {
  const u = req.nextUrl;
  const sb = await supabaseServer();
  const code = u.searchParams.get("code");
  const token_hash = u.searchParams.get("token_hash");
  const type = u.searchParams.get("type") as EmailOtpType | null;
  const { error } = code
    ? await sb.auth.exchangeCodeForSession(code)
    : token_hash && type
      ? await sb.auth.verifyOtp({ token_hash, type })
      : { error: new Error("missing token") };
  const dest = u.clone();
  dest.search = "";
  dest.pathname = error ? "/login" : type === "invite" || type === "recovery" ? "/auth/set-password" : "/";
  return NextResponse.redirect(dest);
}
