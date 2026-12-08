import Link from "next/link";
import type { Metadata } from "next";
import { Check, Upload } from "lucide-react";
import { ConfirmBox } from "@/components/ConfirmBox";
import Image from "next/image";
import { CardTitle, Empty } from "@/components/ui";
import { daysUntil, fmtDate, money, monthName } from "@/lib/format";
import { getRepo, requireClient } from "@/lib/session";
import { FORM_LABEL } from "@/lib/types";
import { CLIENT_STEPS } from "@/lib/workflow";

export const metadata: Metadata = { title: "หน้าลูกค้า" };

export default async function PortalHome() {
  const s = await requireClient();
  const repo = await getRepo();
  const periods = await repo.listPeriods({ clientId: s.clientId });
  const latest = periods[0];
  const p = latest ? await repo.getPeriodDetail(latest.id) : null;
  const notes = (await repo.listNotifications({ clientId: s.clientId, limit: 5 })).filter((n) => n.channel !== "internal");
  if (!p) return <div className="card"><Empty title="ยังไม่มีงวดงาน">สำนักงานจะเปิดงวดและส่ง Checklist ให้ทาง LINE และ Email</Empty></div>;

  const label = monthName(p.year, p.month, "long");
  const missing = p.checklist.filter((c) => !c.received);
  const taxes = p.taxes.filter((t) => Number(t.amount) > 0);
  const total = taxes.reduce((a, t) => a + Number(t.amount), 0);
  const stepIdx = CLIENT_STEPS.findIndex((st) => !st.done.includes(p.status));
  const headline: Record<string, string> = {
    waiting_docs: `ส่งเอกสารงวด ${label} ภายในวันที่ 5`,
    docs_incomplete: `เอกสารยังขาดอีก ${missing.length} รายการ`,
    docs_complete: "ได้รับเอกสารครบแล้ว สำนักงานกำลังทำบัญชี",
    bookkeeping: "สำนักงานกำลังทำบัญชีงวดนี้",
    in_review: "หัวหน้ากำลังตรวจยอดภาษี",
    awaiting_client: p.client_confirmed_at ? "ยืนยันยอดแล้ว รอสำนักงานยื่นแบบ" : `ยอดภาษีพร้อมแล้ว รวม ${money(total)}`,
    filed: `ยื่นแบบแล้ว กรุณาชำระ ${money(total)}`,
    paid: "ชำระภาษีแล้ว รอรับรายงานประจำเดือน",
    closed: `งวด ${label} เรียบร้อยครบทุกขั้น`,
  };

  return (
    <div className="space-y-6">
      <section className="grid overflow-hidden rounded-[28px] border border-line bg-linear-160 from-white to-brand-50 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="px-6 py-8 sm:px-9">
          <span className="eyebrow">สวัสดี คุณ{s.name.split(" ")[0]} · งวด {label}</span>
          <h1 className="mt-4 text-[28px] leading-[1.25] font-bold sm:text-[36px]">{headline[p.status]}</h1>
          <ol className="mt-7 grid grid-cols-5 gap-1.5 sm:max-w-xl">
            {CLIENT_STEPS.map((st, i) => {
              const done = st.done.includes(p.status);
              const cur = i === stepIdx;
              return (
                <li key={st.label} className="relative text-center">
                  {i > 0 && <span className={`absolute top-[18px] right-1/2 h-0.5 w-full ${done || cur ? "bg-brand-400" : "bg-line"}`} />}
                  <div className={`relative mx-auto grid size-9 place-items-center rounded-full text-sm font-bold ${done ? "bg-brand-500 text-white" : cur ? "bg-white text-brand-700 ring-[3px] ring-brand-500" : "bg-white text-muted ring-1 ring-line"}`}>
                    {done ? <Check size={17} strokeWidth={3} /> : i + 1}
                  </div>
                  <div className={`mt-1.5 text-[12px] leading-tight sm:text-[13px] ${cur ? "font-semibold text-brand-700" : "text-muted"}`}>{st.label}</div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="relative hidden min-h-64 md:block">
          <Image src="/brand/team-advisory.jpg" alt="ทีมงาน RVP" fill sizes="(min-width: 768px) 40vw, 0px" className="object-cover" />
          <div className="absolute inset-0 bg-linear-90 from-white/70 via-transparent to-transparent" />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {(p.status === "awaiting_client" || p.status === "filed" || p.status === "paid" || p.status === "closed") && taxes.length > 0 && (
          <section className={`card ${p.status === "awaiting_client" && !p.client_confirmed_at ? "border-brand-300 ring-4 ring-brand-100 shadow-glow" : ""}`}>
            <CardTitle>ยอดภาษีงวด {label}</CardTitle>
            <ul className="space-y-2">
              {taxes.map((t) => {
                const left = daysUntil(t.due_date);
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 rounded-[14px] bg-canvas px-4 py-3">
                    <span><b className="block">{FORM_LABEL[t.form]}</b><span className="text-[13px] text-muted">ภายใน {fmtDate(t.due_date)}{p.status === "filed" && left >= 0 ? ` · อีก ${left} วัน` : ""}</span></span>
                    <span className="text-lg font-bold tabular-nums">{money(t.amount)}</span>
                  </li>
                );
              })}
              <li className="flex items-center justify-between px-4 pt-1">
                <b>รวม</b><span className="text-2xl font-bold text-brand-600 tabular-nums">{money(total)}</span>
              </li>
            </ul>
            <div className="mt-4">
              {p.status === "awaiting_client" && !p.client_confirmed_at && <ConfirmBox periodId={p.id} />}
              {p.status === "awaiting_client" && p.client_confirmed_at && <p className="rounded-[14px] bg-emerald-100 px-3 py-2 text-sm text-emerald-800">ยืนยันแล้วเมื่อ {fmtDate(p.client_confirmed_at, true)}</p>}
              {p.client_question && <p className="mt-2 rounded-[14px] bg-amber-100 px-3 py-2 text-sm text-amber-800">คำถามของคุณ: {p.client_question} (สำนักงานจะติดต่อกลับ)</p>}
              {p.status === "filed" && <p className="rounded-[14px] bg-brand-50 px-3 py-2 text-sm">สำนักงานส่ง QR / ใบแจ้งชำระทาง LINE แล้ว ชำระก่อนวันครบกำหนดเพื่อเลี่ยงเงินเพิ่ม</p>}
            </div>
          </section>
        )}

        <section className="card">
          <CardTitle>เอกสารงวด {label}</CardTitle>
          <ul className="space-y-2">
            {p.checklist.map((c) => (
              <li key={c.id} className={`flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 ${c.received ? "bg-emerald-50" : "bg-amber-100/60"}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-lg ${c.received ? "bg-emerald-500 text-white" : "border-2 border-amber-200 bg-white"}`}>{c.received && <Check size={15} strokeWidth={3} />}</span>
                <span className="flex-1">{c.label}</span>
                <span className="text-[13px] text-muted">{c.received ? "ได้รับแล้ว" : "ยังขาด"}</span>
              </li>
            ))}
          </ul>
          {missing.length > 0 && (
            <Link href="/portal/documents" className="btn-primary mt-4 w-full"><Upload size={18} />ส่งเอกสารที่ยังขาด</Link>
          )}
          <p className="mt-3 text-[13px] text-muted">ส่งรูปเอกสารในแชต LINE ของสำนักงานได้เช่นกัน</p>
        </section>

        <section className="card lg:col-span-2">
          <CardTitle>ข้อความจากสำนักงาน</CardTitle>
          {notes.length ? (
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                  <span>{n.title}</span>
                  <span className="text-[13px] text-muted">{n.channel === "line" ? "LINE" : "Email"} · {fmtDate(n.created_at, true)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">ยังไม่มีข้อความ</p>}
        </section>
      </div>
    </div>
  );
}
