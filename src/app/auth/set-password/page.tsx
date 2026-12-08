import { redirect } from "next/navigation";
import Image from "next/image";
import { supabaseServer } from "@/lib/supabase/server";

async function setPassword(form: FormData) {
  "use server";
  const pw = String(form.get("password") ?? "");
  if (pw.length < 8) redirect("/auth/set-password?e=short");
  const sb = await supabaseServer();
  const { error } = await sb.auth.updateUser({ password: pw });
  redirect(error ? "/auth/set-password?e=fail" : "/");
}

export default async function SetPassword({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form action={setPassword} className="card w-full max-w-sm space-y-4 text-center">
        <Image src="/brand/rvp-icon.png" alt="RVP" width={72} height={72} className="mx-auto" />
        <h1 className="text-2xl font-bold">ตั้งรหัสผ่านของคุณ</h1>
        <input name="password" type="password" minLength={8} required className="input" placeholder="อย่างน้อย 8 ตัวอักษร" aria-label="รหัสผ่านใหม่" />
        {e && <p className="rounded-[14px] bg-rose-100 px-3 py-2 text-sm text-rose-800">{e === "short" ? "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" : "ตั้งรหัสผ่านไม่สำเร็จ ลิงก์อาจหมดอายุ"}</p>}
        <button className="btn-primary w-full">บันทึกและเข้าสู่ระบบ</button>
      </form>
    </main>
  );
}
