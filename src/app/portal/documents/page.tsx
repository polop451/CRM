import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { UploadBox } from "@/components/forms";
import { CardTitle, Empty } from "@/components/ui";
import { fmtDate, monthName } from "@/lib/format";
import { getRepo, requireClient } from "@/lib/session";
import { DOC_LABEL, INCOMING_CATS, SOURCE_LABEL } from "@/lib/types";

export const metadata: Metadata = { title: "ส่งเอกสาร" };
const ST = { new: ["รอตรวจ", "bg-amber-100 text-amber-800"], accepted: ["รับแล้ว", "bg-emerald-100 text-emerald-800"], rejected: ["ขอใหม่", "bg-rose-100 text-rose-800"] } as const;

export default async function PortalDocs() {
  const s = await requireClient();
  const repo = await getRepo();
  const [periods, docs] = await Promise.all([repo.listPeriods({ clientId: s.clientId }), repo.listDocs({ clientId: s.clientId })]);
  const open = periods.find((p) => p.status !== "closed") ?? periods[0];
  const mine = docs.filter((d) => INCOMING_CATS.includes(d.category) || d.status === "new");
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <section className="card h-fit">
        <CardTitle>ส่งเอกสาร{open ? ` งวด ${monthName(open.year, open.month)}` : ""}</CardTitle>
        <UploadBox periodId={open?.id} categories={INCOMING_CATS} />
      </section>
      <section className="card">
        <CardTitle>เอกสารที่ส่งแล้ว</CardTitle>
        {mine.length ? (
          <ul className="divide-y divide-line">
            {mine.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-indigo-100 text-indigo-800"><FileText size={18} /></span>
                <span className="min-w-0 flex-1">
                  <a href={`/api/files/${d.id}`} className="block truncate font-medium hover:text-brand-600">{d.file_name}</a>
                  <span className="text-[13px] text-muted">{DOC_LABEL[d.category]} · {SOURCE_LABEL[d.source]} · {fmtDate(d.created_at, true)}</span>
                  {d.status === "rejected" && d.note && <span className="block text-[13px] text-rose-800">เหตุผล: {d.note}</span>}
                </span>
                <span className={`chip ${ST[d.status][1]}`}>{ST[d.status][0]}</span>
              </li>
            ))}
          </ul>
        ) : <Empty title="ยังไม่ได้ส่งเอกสาร" />}
      </section>
    </div>
  );
}
