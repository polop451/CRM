import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, ChevronLeft, CircleHelp, FileText, MessageCircle } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { Checklist, DocClassify, TaxForm, UploadBox } from "@/components/forms";
import { Avatar, CardTitle, Empty, StatusChip } from "@/components/ui";
import { runAction } from "@/app/actions";
import { daysUntil, fmtDate, monthName } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { DOC_LABEL, INCOMING_CATS, OUTGOING_CATS, SOURCE_LABEL, STATUS_LABEL, STATUS_ORDER } from "@/lib/types";
import { ACTIONS } from "@/lib/workflow";

export const metadata: Metadata = { title: "รายละเอียดงาน" };

export default async function WorkDetail({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireStaff();
  const { id } = await params;
  const repo = await getRepo();
  const [p, profiles] = await Promise.all([repo.getPeriodDetail(id), repo.listProfiles()]);
  if (!p) notFound();

  const nameOf = (uid: string | null) => {
    const who = profiles.find((x) => x.id === uid);
    return who ? <span className="inline-flex items-center gap-2"><Avatar name={who.full_name} src={who.avatar_url} size={26} />{who.full_name}</span> : "—";
  };
  const step = STATUS_ORDER.indexOf(p.status);
  const actions = ACTIONS[p.status];
  const dueLabel = Object.fromEntries(
    p.taxes.map((t) => {
      const d = daysUntil(t.due_date);
      return [t.id, `${fmtDate(t.due_date)}${p.status !== "closed" && p.status !== "paid" ? (d < 0 ? " · เลยกำหนด" : ` · อีก ${d} วัน`) : ""}`];
    }),
  );
  const received = p.checklist.filter((c) => c.received).length;
  const stamps: [string, string | null][] = [
    ["ลูกค้ายืนยันยอด", p.client_confirmed_at],
    ["ยื่นแบบ", p.filed_at],
    ["ชำระภาษี", p.paid_at],
    ["ส่งรายงาน", p.reports_sent_at],
    ["ปิดงวด", p.closed_at],
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/work?m=${p.year}-${p.month}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600">
          <ChevronLeft size={16} /> งานรายเดือน
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-tight font-bold sm:text-[32px]">{p.client.name}</h1>
          <StatusChip status={p.status} />
        </div>
        <p className="mt-1 text-muted">
          {p.client.code} · งวด {monthName(p.year, p.month, "long")} ·{" "}
          <Link href={`/clients/${p.client.id}`} className="text-brand-600 hover:underline">ข้อมูลลูกค้า</Link>
        </p>
      </div>

      {/* แถบขั้นตอน */}
      <div className="card overflow-x-auto py-4">
        <ol className="flex min-w-[860px] items-center">
          {STATUS_ORDER.map((st, i) => (
            <li key={st} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <span className={`grid size-8 place-items-center rounded-full text-sm font-bold ${i < step ? "bg-emerald-500 text-white" : i === step ? "bg-brand-500 text-white ring-4 ring-brand-100" : "bg-brand-50 text-muted"}`}>
                  {i + 1}
                </span>
                <span className={`text-center text-[13px] leading-tight whitespace-nowrap ${i === step ? "font-semibold text-brand-700" : "text-muted"}`}>{STATUS_LABEL[st]}</span>
              </div>
              {i < STATUS_ORDER.length - 1 && <span className={`mx-1 mb-6 h-1 flex-1 rounded-full ${i < step ? "bg-emerald-200" : "bg-brand-50"}`} />}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="card">
            <CardTitle>Checklist เอกสาร ({received}/{p.checklist.length})</CardTitle>
            <Checklist items={p.checklist} periodId={p.id} editable={["waiting_docs", "docs_incomplete", "docs_complete"].includes(p.status)} />
          </section>

          <section className="card">
            <CardTitle>ยอดภาษีงวดนี้</CardTitle>
            <TaxForm periodId={p.id} taxes={p.taxes} editable={["docs_complete", "bookkeeping"].includes(p.status) && s.role !== "clerk"} dueLabel={dueLabel} />
            {p.status === "in_review" && <p className="mt-3 text-[13px] text-muted">ระหว่างรอตรวจแก้ยอดไม่ได้ ถ้าต้องแก้ให้หัวหน้ากด “ตีกลับให้แก้”</p>}
          </section>

          <section className="card">
            <CardTitle>เอกสาร ({p.docs.length})</CardTitle>
            {p.docs.length ? (
              <ul className="divide-y divide-line">
                {p.docs.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-indigo-100 text-indigo-800"><FileText size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <a href={`/api/files/${d.id}`} className="block truncate font-medium hover:text-brand-600">{d.file_name}</a>
                      <span className="text-[13px] text-muted">{DOC_LABEL[d.category]} · {SOURCE_LABEL[d.source]} · {fmtDate(d.created_at, true)}</span>
                    </span>
                    {d.status === "new" ? (
                      <DocClassify docId={d.id} current={d.category} categories={INCOMING_CATS} />
                    ) : (
                      <span className={`chip ${d.status === "accepted" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>{d.status === "accepted" ? "รับแล้ว" : "ขอใหม่"}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="ยังไม่มีเอกสาร">ลูกค้าส่งทาง LINE หรืออัปโหลดได้ หรืออัปโหลดแทนลูกค้าด้านล่าง</Empty>
            )}
            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 text-sm font-medium">อัปโหลดเอกสาร (รับจากลูกค้า หรือใบเสร็จภาษี/รายงานที่จะส่งให้ลูกค้า)</p>
              <UploadBox clientId={p.client_id} periodId={p.id} categories={[...OUTGOING_CATS, ...INCOMING_CATS]} compact />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card border-brand-200 bg-brand-50/60">
            <CardTitle>ขั้นต่อไป</CardTitle>
            {p.review_note && p.status === "bookkeeping" && (
              <p className="mb-3 rounded-[14px] bg-rose-100 px-3 py-2 text-sm text-rose-800"><b>หัวหน้าให้แก้:</b> {p.review_note}</p>
            )}
            {p.client_question && (
              <p className="mb-3 flex gap-2 rounded-[14px] bg-amber-100 px-3 py-2 text-sm text-amber-800"><CircleHelp size={18} className="shrink-0" /><span><b>ลูกค้าถาม:</b> {p.client_question}</span></p>
            )}
            {p.status === "awaiting_client" && (
              <p className="mb-3 text-sm">{p.client_confirmed_at ? `ลูกค้ายืนยันยอดแล้วเมื่อ ${fmtDate(p.client_confirmed_at, true)}` : "รอลูกค้ากดยืนยันยอดใน LINE หรือหน้าเว็บ"}</p>
            )}
            {actions.length ? (
              <div className="space-y-3">
                {actions.map((a) =>
                  a.roles.includes(s.role) ? (
                    <ActionButton
                      key={a.key}
                      run={runAction.bind(null, p.id, a.key)}
                      label={a.label}
                      hint={a.hint}
                      needsNote={a.needsNote}
                      notePlaceholder="เช่น ภ.พ.30 ภาษีซื้อเดือนนี้ขาดใบกำกับ 2 ใบ"
                      className={a.primary ? "btn-primary" : a.danger ? "btn-danger" : "btn-ghost"}
                      icon={a.primary ? <ArrowRight size={17} /> : undefined}
                    />
                  ) : (
                    <p key={a.key} className="rounded-[14px] bg-white px-3 py-2 text-[13px] text-muted">“{a.label}” ทำได้โดย {a.roles.includes("manager") && !a.roles.includes("accountant") ? "หัวหน้าหรือเจ้าของ" : "นักบัญชีขึ้นไป"}</p>
                  ),
                )}
              </div>
            ) : (
              <p className="text-sm text-emerald-800">งวดนี้ปิดเรียบร้อยแล้ว</p>
            )}
          </section>

          <section className="card">
            <CardTitle>ผู้รับผิดชอบ</CardTitle>
            <dl className="grid grid-cols-[7em_1fr] items-center gap-y-2.5 text-sm">
              <dt className="text-muted">ผู้ดูแลลูกค้า</dt><dd>{nameOf(p.client.accountant_id)}</dd>
              <dt className="text-muted">ผู้ทำ</dt><dd>{nameOf(p.prepared_by)}</dd>
              <dt className="text-muted">ผู้ตรวจ</dt><dd>{nameOf(p.reviewed_by)}</dd>
              {stamps.map(([l, v]) => (
                <div key={l} className="contents"><dt className="text-muted">{l}</dt><dd>{fmtDate(v, true)}</dd></div>
              ))}
            </dl>
          </section>

          <section className="card">
            <CardTitle><span className="inline-flex items-center gap-2"><MessageCircle size={18} />ข้อความที่ส่งในงวดนี้</span></CardTitle>
            {p.notifications.length ? (
              <ul className="space-y-3">
                {p.notifications.map((n) => (
                  <li key={n.id} className="text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`chip ${n.channel === "line" ? "bg-emerald-100 text-emerald-800" : n.channel === "email" ? "bg-sky-100 text-sky-800" : "bg-indigo-100 text-indigo-800"}`}>
                        {n.channel === "line" ? "LINE" : n.channel === "email" ? "Email" : "ภายใน"}
                      </span>
                      <span className="text-[13px] text-muted">{fmtDate(n.created_at, true)}</span>
                      {n.status !== "sent" && <span className="text-[13px] text-rose-800">{n.error ?? n.status}</span>}
                    </div>
                    <p className="mt-1">{n.title}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">ยังไม่มี</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
