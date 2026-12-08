import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, CircleHelp, CircleCheck } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { Empty, PageHeader, StatusChip } from "@/components/ui";
import { openMonth } from "@/app/actions";
import { currentWorkPeriod, monthName } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import type { PeriodStatus } from "@/lib/types";

export const metadata: Metadata = { title: "งานรายเดือน" };

const COLUMNS: { title: string; statuses: PeriodStatus[]; tone: string }[] = [
  { title: "รอเอกสาร", statuses: ["waiting_docs", "docs_incomplete"], tone: "bg-amber-100" },
  { title: "ทำบัญชี", statuses: ["docs_complete", "bookkeeping"], tone: "bg-sky-100" },
  { title: "รอหัวหน้าตรวจ", statuses: ["in_review"], tone: "bg-indigo-100" },
  { title: "รอลูกค้ายืนยัน", statuses: ["awaiting_client"], tone: "bg-brand-100" },
  { title: "ยื่นแล้ว · รอชำระ", statuses: ["filed"], tone: "bg-emerald-100" },
  { title: "เสร็จ", statuses: ["paid", "closed"], tone: "bg-slate-100" },
];

export default async function WorkBoard({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireStaff();
  const { m } = await searchParams;
  const wp = currentWorkPeriod();
  const [y, mo] = m && /^\d{4}-\d{1,2}$/.test(m) ? m.split("-").map(Number) : [wp.year, wp.month];
  const repo = await getRepo();
  const [periods, clients, profiles] = await Promise.all([repo.listPeriods({ year: y, month: mo }), repo.listClients(), repo.listProfiles()]);
  const shift = (d: number) => {
    const t = y * 12 + (mo - 1) + d;
    return `/work?m=${Math.floor(t / 12)}-${(t % 12) + 1}`;
  };
  const missing = clients.length - periods.length;
  const nameOf = (id: string | null) => profiles.find((p) => p.id === id)?.full_name.split(" ")[0];

  return (
    <div>
      <PageHeader title="งานรายเดือน" sub="ลากสายตาจากซ้ายไปขวา: งานแต่ละรายเดินจากรอเอกสารจนเสร็จ">
        <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-soft">
          <Link href={shift(-1)} className="grid size-10 place-items-center rounded-full hover:bg-brand-50" aria-label="เดือนก่อน"><ChevronLeft size={18} /></Link>
          <span className="min-w-28 text-center font-semibold">{monthName(y, mo)}</span>
          <Link href={shift(1)} className="grid size-10 place-items-center rounded-full hover:bg-brand-50" aria-label="เดือนถัดไป"><ChevronRight size={18} /></Link>
        </div>
      </PageHeader>

      {missing > 0 && (
        <div className="card mb-6 flex flex-wrap items-center gap-4 bg-amber-100/60">
          <p className="flex-1">
            ยังไม่ได้เปิดงวด {monthName(y, mo, "long")} ให้ลูกค้า <b>{missing} ราย</b> กดเปิดงวดแล้วระบบจะสร้าง Checklist และส่งขอเอกสารทาง LINE + Email ให้อัตโนมัติ
          </p>
          <div className="w-full sm:w-auto"><ActionButton run={openMonth.bind(null, y, mo)} label={`เปิดงวด ${monthName(y, mo)}`} /></div>
        </div>
      )}

      {periods.length === 0 ? (
        <div className="card"><Empty title="ยังไม่มีงานในเดือนนี้" /></div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
          <div className="grid min-w-[1100px] grid-cols-6 gap-3">
            {COLUMNS.map((col) => {
              const list = periods.filter((p) => col.statuses.includes(p.status));
              return (
                <section key={col.title} className={`rounded-[20px] ${col.tone} p-2.5`}>
                  <h2 className="flex items-center justify-between px-2 pt-1 pb-2.5 text-[15px] font-semibold">
                    {col.title}
                    <span className="chip bg-white/80 text-ink">{list.length}</span>
                  </h2>
                  <div className="space-y-2">
                    {list.map((p) => (
                      <Link key={p.id} href={`/work/${p.id}`} className="block rounded-[14px] bg-white p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-md">
                        <div className="mb-1 text-[13px] text-muted">{p.client.code}</div>
                        <div className="leading-snug font-medium">{p.client.name}</div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <StatusChip status={p.status} />
                          {p.client_question && <span className="chip bg-rose-100 text-rose-800"><CircleHelp size={13} />มีคำถาม</span>}
                          {p.status === "awaiting_client" && p.client_confirmed_at && <span className="chip bg-emerald-100 text-emerald-800"><CircleCheck size={13} />ยืนยันแล้ว</span>}
                        </div>
                        {nameOf(p.client.accountant_id) && <div className="mt-2 text-[13px] text-muted">ผู้ดูแล: {nameOf(p.client.accountant_id)}</div>}
                      </Link>
                    ))}
                    {!list.length && <p className="px-2 py-4 text-center text-[13px] text-ink/50">ว่าง</p>}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
