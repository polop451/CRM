import type { Metadata } from "next";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { RuleRow } from "@/components/admin";
import { CardTitle, PageHeader } from "@/components/ui";
import { IS_DEMO, SITE_URL } from "@/lib/env";
import { getRepo, requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "ตั้งค่า" };

export default async function SettingsPage() {
  const s = await requireStaff(["owner", "manager"]);
  const rules = await (await getRepo()).listRules();
  const checks: [string, boolean, string][] = [
    ["ฐานข้อมูล Supabase", !IS_DEMO, "NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY"],
    ["Service role (webhook, cron, เชิญผู้ใช้)", !!process.env.SUPABASE_SERVICE_ROLE_KEY, "SUPABASE_SERVICE_ROLE_KEY"],
    ["LINE Messaging API", !!process.env.LINE_CHANNEL_ACCESS_TOKEN && !!process.env.LINE_CHANNEL_SECRET, "LINE_CHANNEL_ACCESS_TOKEN และ LINE_CHANNEL_SECRET"],
    ["Email (Resend)", !!process.env.RESEND_API_KEY, "RESEND_API_KEY และ EMAIL_FROM"],
    ["Cron แจ้งเตือนรายวัน", !!process.env.CRON_SECRET && process.env.CRON_SECRET !== "change-me", "CRON_SECRET"],
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="ตั้งค่า" />
      <section className="card">
        <CardTitle>วันครบกำหนดยื่นแบบ</CardTitle>
        <p className="mb-2 text-sm text-muted">ใช้คำนวณวันครบกำหนดของงวดที่เปิดใหม่ และวันเตือนลูกค้า ช่วงขยายเวลา e-Filing เปลี่ยนตามประกาศกรมสรรพากร</p>
        {rules.map((r) => <RuleRow key={r.form} rule={r} editable={["owner", "manager"].includes(s.role)} />)}
      </section>
      <section className="card">
        <CardTitle>การเชื่อมต่อ</CardTitle>
        <ul className="space-y-2">
          {checks.map(([name, ok, env]) => (
            <li key={name} className={`flex items-start gap-3 rounded-[14px] px-3 py-2.5 ${ok ? "bg-emerald-50" : "bg-amber-100/60"}`}>
              {ok ? <CircleCheck size={20} className="mt-0.5 shrink-0 text-emerald-500" /> : <TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber-800" />}
              <span className="text-sm"><b className="block">{name}</b><span className="text-muted">{ok ? "ตั้งค่าแล้ว" : `ยังไม่ได้ตั้งค่า: ${env}`}</span></span>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-[14px] bg-canvas p-4 text-sm">
          <p><b>Webhook URL สำหรับ LINE Developers:</b></p>
          <code className="mt-1 block rounded-xl bg-white px-3 py-2 break-all">{SITE_URL}/api/line/webhook</code>
          <p className="mt-3"><b>Cron รายวัน (Vercel Cron เรียกอัตโนมัติ 08:00 น.):</b></p>
          <code className="mt-1 block rounded-xl bg-white px-3 py-2 break-all">{SITE_URL}/api/cron/daily</code>
        </div>
      </section>
    </div>
  );
}
