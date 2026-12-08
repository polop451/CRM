import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, Link2, Mail, MessageCircle, Phone } from "lucide-react";
import { ClientForm } from "@/components/ClientForm";
import { CardTitle, StatusChip } from "@/components/ui";
import { fmtDate, money, monthName } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { ANNUAL_STAGES, FORM_LABEL } from "@/lib/types";
import { formsFor } from "@/lib/workflow";

export const metadata: Metadata = { title: "ข้อมูลลูกค้า" };

export default async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const repo = await getRepo();
  const [c, periods, profiles, annual, notes] = await Promise.all([
    repo.getClient(id), repo.listPeriods({ clientId: id }), repo.listProfiles(), repo.listAnnual(), repo.listNotifications({ clientId: id, limit: 8 }),
  ]);
  if (!c) notFound();
  const a = annual.find((x) => x.client_id === id);
  const stage = ANNUAL_STAGES.findIndex((s) => s.key === a?.stage);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/clients" className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600"><ChevronLeft size={16} />ลูกค้า</Link>
        <h1 className="mt-2 text-[28px] leading-tight font-bold sm:text-[32px]">{c.name}</h1>
        <p className="mt-1 text-muted">{c.code} · {c.business_type} · ยื่น {formsFor(c).map((f) => FORM_LABEL[f]).join(", ")}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card"><CardTitle>ข้อมูลบริษัท</CardTitle><ClientForm client={c} accountants={profiles.filter((p) => p.role === "accountant" || p.role === "manager")} /></section>
        <div className="space-y-6">
          <section className="card">
            <CardTitle>ช่องทางติดต่อ</CardTitle>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2"><Phone size={16} className="text-muted" />{c.contact_name} · {c.contact_phone ?? "—"}</li>
              <li className="flex items-center gap-2"><Mail size={16} className="text-muted" />{c.contact_email ?? "ไม่มีอีเมล"}</li>
              <li className="flex items-center gap-2"><MessageCircle size={16} className="text-muted" />{c.line_user_id ? "ผูก LINE แล้ว" : "ยังไม่ผูก LINE"}</li>
            </ul>
            {!c.line_user_id && (
              <div className="mt-4 rounded-[14px] bg-emerald-50 p-4 text-sm">
                <p className="flex items-center gap-2 font-medium text-emerald-900"><Link2 size={16} />วิธีผูก LINE</p>
                <p className="mt-1 text-emerald-900/80">ให้ลูกค้าแอดเพื่อน LINE OA ของสำนักงาน แล้วพิมพ์</p>
                <p className="mt-2 rounded-xl bg-white px-3 py-2 text-center text-lg font-bold tracking-wider text-emerald-800">ผูก {c.line_link_code}</p>
              </div>
            )}
          </section>
          <section className="card">
            <CardTitle href="/annual" action="ดูทั้งหมด">ปิดงบรายปี {a ? a.fiscal_year + 543 : ""}</CardTitle>
            {a ? (
              <>
                <div className="flex gap-1">
                  {ANNUAL_STAGES.slice(0, 7).map((s, i) => (
                    <span key={s.key} title={s.label} className={`h-2.5 flex-1 rounded-full ${i < stage || a.stage === "done" ? "bg-emerald-500" : i === stage ? "bg-brand-400" : "bg-brand-50"}`} />
                  ))}
                </div>
                <p className="mt-2 text-sm">ขั้นปัจจุบัน: <b>{ANNUAL_STAGES[stage]?.label}</b>{a.cit_amount ? ` · ภ.ง.ด.50 ${money(a.cit_amount)}` : ""}</p>
              </>
            ) : <p className="text-sm text-muted">ยังไม่มีงานปิดงบ</p>}
          </section>
          <section className="card">
            <CardTitle>ประวัติงวดงาน</CardTitle>
            <ul className="divide-y divide-line">
              {periods.map((p) => (
                <li key={p.id}>
                  <Link href={`/work/${p.id}`} className="flex items-center justify-between py-2.5 hover:text-brand-600">
                    <span>{monthName(p.year, p.month, "long")}</span><StatusChip status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="card">
            <CardTitle>ข้อความล่าสุด</CardTitle>
            <ul className="space-y-2 text-sm">
              {notes.map((n) => <li key={n.id}><span className="text-muted">{fmtDate(n.created_at, true)} · {n.channel.toUpperCase()}</span><br />{n.title}</li>)}
              {!notes.length && <li className="text-muted">ยังไม่มี</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
