import Link from "next/link";
import type { Metadata } from "next";
import { Bell, ChevronRight, ClipboardList, Inbox, Users, Wallet } from "lucide-react";
import { CardTitle, Empty, Progress, Stat, StatusChip } from "@/components/ui";
import { currentWorkPeriod, daysUntil, fmtDate, money, monthName, todayISO } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { ROLE_LABEL, STATUS_LABEL, STATUS_ORDER, type PeriodStatus } from "@/lib/types";
import { ACTIONS, deadlinesFor } from "@/lib/workflow";

export const metadata: Metadata = { title: "ภาพรวม" };

const BAR: Record<PeriodStatus, string> = {
  waiting_docs: "bg-amber-300", docs_incomplete: "bg-rose-300", docs_complete: "bg-brand-200", bookkeeping: "bg-brand-300",
  in_review: "bg-brand-400", awaiting_client: "bg-brand-500", filed: "bg-brand-700", paid: "bg-emerald-500", closed: "bg-slate-400",
};

export default async function Dashboard() {
  const s = await requireStaff();
  const repo = await getRepo();
  const wp = currentWorkPeriod();
  const [clients, periods, newDocs, notes, rules, profiles] = await Promise.all([
    repo.listClients(), repo.listPeriods({ year: wp.year, month: wp.month }), repo.listDocs({ status: "new" }),
    repo.listNotifications({ limit: 6 }), repo.listRules(), repo.listProfiles(),
  ]);
  const count = (st: PeriodStatus) => periods.filter((p) => p.status === st).length;
  const done = periods.filter((p) => ["filed", "paid", "closed"].includes(p.status)).length;
  const upcoming = deadlinesFor(rules, wp.year, wp.month).filter((d) => !d.paper && d.date >= todayISO());
  const next = upcoming[0];
  const mine = periods
    .filter((p) => ACTIONS[p.status].some((a) => a.roles.includes(s.role)))
    .filter((p) => s.role !== "accountant" || !p.client.accountant_id || p.client.accountant_id === s.id)
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
    .slice(0, 6);
  const nameOf = (id: string | null) => profiles.find((p) => p.id === id)?.full_name.split(" ")[0] ?? "—";
  const revenue = clients.reduce((a, c) => a + Number(c.monthly_fee), 0);

  return (
    <div className="space-y-6">
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-[28px] border border-line bg-linear-160 from-white to-brand-50 px-6 py-8 sm:px-9">
          <span className="eyebrow">สวัสดี คุณ{s.name.split(" ")[0]} · {ROLE_LABEL[s.role]}</span>
          <h1 className="mt-4 text-[30px] leading-[1.2] font-bold sm:text-[40px]">
            {next ? (
              <>
                อีก {daysUntil(next.date)} วัน
                <span className="block bg-linear-90 from-brand-700 to-brand-500 bg-clip-text text-transparent">ถึงกำหนดยื่น {next.forms.length > 2 ? `${next.forms.length} แบบ` : next.forms.join(", ")}</span>
              </>
            ) : (
              <>งวด {monthName(wp.year, wp.month)} <span className="block text-brand-600">ผ่านกำหนดยื่นครบแล้ว</span></>
            )}
          </h1>
          <div className="mt-5 border-l-4 border-brand-500 pl-4 font-medium text-brand-700">
            งวดภาษี {monthName(wp.year, wp.month, "long")} ยื่นแล้ว {done} จาก {periods.length} ราย
            {next && <span className="block text-ink/70">ครบกำหนด {fmtDate(next.date)}: {next.forms.join(", ")}</span>}
          </div>
          <div className="mt-5 max-w-md"><Progress value={periods.length ? (done / periods.length) * 100 : 0} /></div>
          <div className="pointer-events-none absolute -top-16 -right-16 size-64 rounded-full border-[28px] border-brand-100/60" />
        </div>
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-navy-800 p-6 text-white shadow-card sm:p-7">
          <div className="absolute -top-20 -right-20 size-56 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <span className="text-sm text-slate-300">กำหนดยื่นที่ใกล้ถึง</span>
            <Link href="/calendar" className="rounded-full bg-white/10 px-3 py-1 text-[13px] font-medium hover:bg-white/20">ปฏิทินภาษี</Link>
          </div>
          <ul className="relative mt-4 divide-y divide-white/10">
            {upcoming.slice(0, 3).map((d) => {
              const left = daysUntil(d.date);
              return (
                <li key={d.date} className="flex items-center gap-4 py-3">
                  <span className="w-14 shrink-0 text-[40px] leading-none font-bold">{Number(d.date.slice(8))}</span>
                  <span className="min-w-0 flex-1 text-sm"><b className="block font-semibold">{d.forms.join(", ")}</b><span className="text-slate-400">{fmtDate(d.date)}</span></span>
                  <span className={`chip ${left <= 3 ? "bg-amber-400 text-navy-900" : "bg-white/10 text-brand-300"}`}>{left === 0 ? "วันนี้" : `อีก ${left} วัน`}</span>
                </li>
              );
            })}
            {!upcoming.length && <li className="py-3 text-sm text-slate-400">ไม่มีกำหนดยื่นค้างในงวดนี้</li>}
          </ul>
          <dl className="relative mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
            {([["รอเอกสาร", count("waiting_docs") + count("docs_incomplete")], ["รอหัวหน้าตรวจ", count("in_review")], ["รอลูกค้ายืนยัน", count("awaiting_client")]] as const).map(([l, v]) => (
              <div key={l}>
                <dt className="text-[13px] text-slate-400">{l}</dt>
                <dd className="text-2xl font-bold text-brand-300">{v} <span className="text-sm font-normal text-slate-400">ราย</span></dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="ลูกค้าทั้งหมด" value={clients.length} note={`${clients.filter((c) => c.line_user_id).length} รายผูก LINE แล้ว`} icon={<Users size={20} />} />
        <Stat label="เอกสารรอคัดแยก" value={newDocs.length} note={<Link href="/inbox" className="text-brand-600 hover:underline">ไปที่เอกสารเข้า</Link>} icon={<Inbox size={20} />} />
        <Stat label="รอตรวจ / รอลูกค้า" value={`${count("in_review")} / ${count("awaiting_client")}`} note="หัวหน้าตรวจ / ลูกค้ายืนยันยอด" icon={<ClipboardList size={20} />} />
        {s.role === "owner" ? (
          <Stat label="ค่าบริการต่อเดือน" value={money(revenue)} note={`เฉลี่ย ${money(clients.length ? revenue / clients.length : 0)} ต่อราย`} icon={<Wallet size={20} />} />
        ) : (
          <Stat label="ยื่นแล้วงวดนี้" value={`${done}/${periods.length}`} note="ยื่นแล้ว ชำระแล้ว หรือปิดงวด" icon={<Wallet size={20} />} />
        )}
      </div>

      <section className="card">
        <CardTitle href="/work" action="เปิดบอร์ดงาน">สถานะงานงวด {monthName(wp.year, wp.month)}</CardTitle>
        {periods.length ? (
          <>
            <div className="flex h-5 overflow-hidden rounded-full">
              {STATUS_ORDER.map((st) => count(st) > 0 && (
                <div key={st} className={BAR[st]} style={{ width: `${(count(st) / periods.length) * 100}%` }} title={`${STATUS_LABEL[st]} ${count(st)}`} />
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
              {STATUS_ORDER.map((st) => (
                <div key={st} className="flex items-center gap-2 text-sm">
                  <span className={`size-3 shrink-0 rounded-full ${BAR[st]}`} />
                  <span className="flex-1 text-ink/80">{STATUS_LABEL[st]}</span>
                  <span className="font-semibold tabular-nums">{count(st)}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <Empty title="ยังไม่ได้เปิดงวดนี้">ไปที่ งานรายเดือน แล้วกด “เปิดงวดใหม่” เพื่อส่ง Checklist ให้ลูกค้าทุกราย</Empty>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="card">
          <CardTitle href="/work">งานที่รอคุณทำต่อ</CardTitle>
          {mine.length ? (
            <ul className="divide-y divide-line">
              {mine.map((p) => (
                <li key={p.id}>
                  <Link href={`/work/${p.id}`} className="-mx-2 flex items-center gap-3 rounded-[14px] px-2 py-3 hover:bg-canvas">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-brand-50 text-sm font-bold text-brand-700">{p.client.code.slice(-3)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.client.name}</span>
                      <span className="block text-[13px] text-muted">
                        ถัดไป: {ACTIONS[p.status].find((a) => a.primary)?.label} · ผู้ดูแล {nameOf(p.client.accountant_id)}
                      </span>
                    </span>
                    <StatusChip status={p.status} />
                    <ChevronRight size={18} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="ไม่มีงานค้าง">พักจิบชาได้เลย</Empty>
          )}
        </section>

        <div className="space-y-6">
          <section className="card">
            <CardTitle href="/notifications"><span className="inline-flex items-center gap-2"><Bell size={18} />ส่งถึงลูกค้าล่าสุด</span></CardTitle>
            <ul className="space-y-2.5">
              {notes.map((n) => (
                <li key={n.id} className="flex gap-3 text-sm">
                  <span className={`chip h-fit ${n.channel === "line" ? "bg-emerald-100 text-emerald-800" : n.channel === "email" ? "bg-sky-100 text-sky-800" : "bg-indigo-100 text-indigo-800"}`}>
                    {n.channel === "line" ? "LINE" : n.channel === "email" ? "Email" : "ภายใน"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{n.title}</span>
                    <span className="text-[13px] text-muted">{n.client?.name} · {fmtDate(n.created_at, true)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
