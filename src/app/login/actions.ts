"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { IS_DEMO } from "@/lib/env";
import { DEMO_COOKIE } from "@/lib/session";
import { DEMO_USERS } from "@/lib/repo/demo";
import { supabaseServer } from "@/lib/supabase/server";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return "กรุณากรอกอีเมลและรหัสผ่าน";
  if (IS_DEMO) return "โหมดเดโม: เลือกบทบาทด้านล่างเพื่อทดลองใช้";
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  redirect("/");
}

export async function demoLogin(form: FormData) {
  const id = String(form.get("user"));
  if (!IS_DEMO || !DEMO_USERS.some((u) => u.id === id)) redirect("/login");
  (await cookies()).set(DEMO_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/");
}

export async function logout() {
  if (IS_DEMO) (await cookies()).delete(DEMO_COOKIE);
  else await (await supabaseServer()).auth.signOut();
  redirect("/login");
}
