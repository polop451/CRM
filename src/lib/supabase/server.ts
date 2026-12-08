import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_ANON, SUPABASE_URL } from "@/lib/env";

/** Client ฝั่ง server ที่ใช้ session ของผู้ใช้ (RLS ทำงาน) */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* เรียกจาก Server Component: proxy จะ refresh session ให้แทน */
        }
      },
    },
  });
}

/** Client สิทธิ์ service role: ใช้เฉพาะ webhook / cron / งานผู้ดูแล ห้ามส่งไปฝั่ง browser */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("ยังไม่ได้ตั้งค่า SUPABASE_SERVICE_ROLE_KEY");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
}
