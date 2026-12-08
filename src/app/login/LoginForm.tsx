"use client";
import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">อีเมล</label>
        <input id="email" name="email" type="email" autoComplete="email" className="input" placeholder="you@company.com" />
      </div>
      <div>
        <label className="label" htmlFor="password">รหัสผ่าน</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="input" placeholder="••••••••" />
      </div>
      {error && <p className="rounded-[14px] bg-rose-50 px-4 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</button>
    </form>
  );
}
