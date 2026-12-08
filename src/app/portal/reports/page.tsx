import type { Metadata } from "next";
import { Download } from "lucide-react";
import { CardTitle, Empty, StatusChip } from "@/components/ui";
import { money, monthName, fmtDate } from "@/lib/format";
import { getRepo, requireClient } from "@/lib/session";
import { DOC_LABEL, OUTGOING_CATS } from "@/lib/types";

export const metadata: Metadata = { title: "รายงานและภาษี" };

export default async function PortalReports() {
  const s = await requireClient();
  const repo = await getRepo();
  const [periods, docs] = await Promise.all([repo.listPeriods({ clientId: s.clientId }), repo.listDocs({ clientId: s.clientId })]);
  const details = await Promise.all(periods.map((p) => repo.getPeriodDetail(p.id)));
  const files = docs.filter((d) => OUTGOING_CATS.includes(d.category));
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section className="card">
        <CardTitle>ภาษีแต่ละงวด</CardTitle>
        <div className="overflow-x-auto">
          <table className="table-cute">
            <thead><tr><th>งวด</th><th>สถานะ</th><th className="text-right">ยอดภาษีรวม</th></tr></thead>
            <tbody>
              {details.map((p) => p && (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">{monthName(p.year, p.month, "long")}</td>
                  <td><StatusChip status={p.status} /></td>
                  <td className="text-right tabular-nums whitespace-nowrap">{["waiting_docs", "docs_incomplete", "docs_complete", "bookkeeping", "in_review"].includes(p.status) ? "—" : money(p.taxes.reduce((a, t) => a + Number(t.amount), 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <CardTitle>ไฟล์จากสำนักงาน</CardTitle>
        {files.length ? (
          <ul className="space-y-2">
            {files.map((d) => (
              <li key={d.id}>
                <a href={`/api/files/${d.id}`} className="flex items-center gap-3 rounded-[14px] bg-canvas px-3 py-2.5 hover:bg-brand-50">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-emerald-100 text-emerald-800"><Download size={18} /></span>
                  <span className="min-w-0 flex-1"><b className="block truncate font-medium">{d.file_name}</b><span className="text-[13px] text-muted">{DOC_LABEL[d.category]} · {fmtDate(d.created_at)}</span></span>
                </a>
              </li>
            ))}
          </ul>
        ) : <Empty title="ยังไม่มีไฟล์">ใบเสร็จภาษี รายงานประจำเดือน และงบการเงินจะอยู่ที่นี่</Empty>}
      </section>
    </div>
  );
}
