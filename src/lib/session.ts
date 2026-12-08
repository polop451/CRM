import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { IS_DEMO } from "./env";
import type { Role } from "./types";
import type { Repo } from "./repo/types";
import { DEMO_USERS, demoRepo } from "./repo/demo";
import { supabaseRepo } from "./repo/supabase";
import { supabaseServer } from "./supabase/server";

export const DEMO_COOKIE = "rvp_demo_user";

export interface Session {
  id: string;
  name: string;
  email: string | null;
  role: Role;
  clientId: string | null;
  avatar: string | null;
  demo: boolean;
}

export const getSession = cache(async (): Promise<Session | null> => {
  if (IS_DEMO) {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    const p = DEMO_USERS.find((u) => u.id === id);
    return p ? { id: p.id, name: p.full_name, email: p.email, role: p.role, clientId: p.client_id, avatar: p.avatar_url ?? null, demo: true } : null;
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await sb.from("profiles").select("full_name,email,role,client_id,avatar_url").eq("id", data.user.id).maybeSingle();
  if (!p) return null;
  return { id: data.user.id, name: p.full_name, email: p.email, role: p.role, clientId: p.client_id, avatar: p.avatar_url ?? null, demo: false };
});

/** Repo ตามสิทธิ์ผู้ใช้ปัจจุบัน (Supabase + RLS หรือเดโม) */
export const getRepo = cache(async (): Promise<Repo> => (IS_DEMO ? demoRepo : supabaseRepo(await supabaseServer())));

export async function requireSession() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}
export async function requireStaff(roles?: Role[]) {
  const s = await requireSession();
  if (s.role === "client") redirect("/portal");
  if (roles && !roles.includes(s.role)) redirect("/dashboard");
  return s;
}
export async function requireClient() {
  const s = await requireSession();
  if (s.role !== "client") redirect("/dashboard");
  if (!s.clientId) redirect("/login?e=nolink");
  return s as Session & { clientId: string };
}
