import Link from "next/link";
import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "การแจ้งเตือน" };
const TABS = [["", "ทั้งหมด"], ["line", "LINE"], ["email", "Email"], ["internal", "ภายใน"]] as const;
const STATUS: Record<string, [string, string]> = {
  sent: ["ส่งแล้ว", "bg-emerald-100 text-emerald-800"], failed: ["ล้มเหลว", "bg-rose-100 text-rose-800"],
  skipped: ["ไม่ได้ส่ง", "bg-amber-100 text-amber-800"], queued: ["รอส่ง", "bg-slate-100 text-slate-600"],
};

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ ch?: string }> }) {
  await requireStaff();
  const { ch = "" } = await searchParams;
  const all = await (await getRepo()).listNotifications({ limit: 300 });
  const list = all.filter((n) => !ch || n.channel === ch);
  return (
    <div>
      <PageHeader title="การแจ้งเตือน" sub="ทุกข้อความที่ระบบส่งถึงลูกค้า เก็บไว้เป็นหลักฐานว่าแจ้งเมื่อไรและส่งสำเร็จหรือไม่" />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <Link key={k} href={k ? `/notifications?ch=${k}` : "/notifications"} className={`chip min-h-10 px-4 text-sm ${ch === k ? "bg-brand-500 text-white" : "bg-white text-ink shadow-soft hover:bg-brand-50"}`}>
            {l} <span className="opacity-70">{k ? all.filter((n) => n.channel === k).length : all.length}</span>
          </Link>
        ))}
      </div>
      <div className="card overflow-x-auto p-2 sm:p-4">
        <table className="table-cute min-w-[720px]">
          <thead><tr><th>เวลา</th><th>ลูกค้า</th><th>ช่องทาง</th><th>ข้อความ</th><th>ผล</th></tr></thead>
          <tbody>
            {list.map((n) => (
              <tr key={n.id}>
                <td className="text-sm whitespace-nowrap text-muted">{fmtDate(n.created_at, true)}</td>
                <td className="text-sm whitespace-nowrap">{n.client?.code ?? "—"}</td>
                <td className="text-sm">{n.channel === "line" ? "LINE" : n.channel === "email" ? "Email" : "ภายใน"}</td>
                <td>{n.title}{n.error && <div className="text-[13px] text-muted">{n.error}</div>}</td>
                <td><span className={`chip ${STATUS[n.status][1]}`}>{STATUS[n.status][0]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="p-6 text-center text-muted">ยังไม่มีข้อความ</p>}
      </div>
    </div>
  );
}
