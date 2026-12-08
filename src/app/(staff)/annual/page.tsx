import type { Metadata } from "next";
import { ActionButton } from "@/components/ActionButton";
import { Empty, PageHeader } from "@/components/ui";
import { moveAnnual, openAnnualYear } from "@/app/actions";
import { fmtDate, money, todayTH } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { ANNUAL_STAGES } from "@/lib/types";

export const metadata: Metadata = { title: "ปิดงบรายปี" };

/** วันปิดรอบปี + กำหนดตามกฎหมาย: ประชุมภายใน 4 เดือน, ภ.ง.ด.50 ภายใน 150 วัน */
function legal(fy: number, fyeMonth: number) {
  const end = new Date(Date.UTC(fy, fyeMonth, 0));
  const add = (d: number) => new Date(end.getTime() + d * 86400000).toISOString().slice(0, 10);
  const agm = new Date(Date.UTC(fy, fyeMonth + 4, 0)).toISOString().slice(0, 10);
  return { end: end.toISOString().slice(0, 10), agm, cit: add(150) };
}

export default async function AnnualPage() {
  const s = await requireStaff();
  const rows = await (await getRepo()).listAnnual();
  const fy = todayTH().y;
  return (
    <div>
      <PageHeader title="ปิดงบรายปี" sub="7 ขั้นตั้งแต่ปิดบัญชีสิ้นปีจนส่งมอบงบ ลูกค้าได้รับแจ้งอัตโนมัติเมื่อถึงขั้นอนุมัติงบและขั้นส่งมอบ">
        {["owner", "manager"].includes(s.role) && <ActionButton run={openAnnualYear.bind(null, fy)} label={`สร้างงานปี ${fy + 543} ให้ทุกลูกค้า`} className="btn-soft" />}
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2 text-[13px]">
        {ANNUAL_STAGES.slice(0, 7).map((st) => <span key={st.key} className="chip bg-white text-ink shadow-soft">{st.key}. {st.label}</span>)}
      </div>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((a) => {
            const idx = ANNUAL_STAGES.findIndex((x) => x.key === a.stage);
            const L = legal(a.fiscal_year, a.client.fiscal_year_end_month);
            const next = ANNUAL_STAGES[idx + 1];
            const prev = ANNUAL_STAGES[idx - 1];
            return (
              <section key={a.id} className="card grid gap-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,13rem)] lg:items-center">
                <div>
                  <div className="font-medium">{a.client.name}</div>
                  <div className="text-[13px] text-muted">ปีบัญชี {a.fiscal_year + 543} · ปิดรอบ {fmtDate(L.end)}</div>
                </div>
                <div>
                  <div className="flex gap-1.5">
                    {ANNUAL_STAGES.slice(0, 7).map((st, i) => (
                      <div key={st.key} className="flex-1">
                        <div className={`h-3 rounded-full ${a.stage === "done" || i < idx ? "bg-emerald-500" : i === idx ? "bg-brand-400" : "bg-brand-50"}`} />
                        <div className={`mt-1 hidden truncate text-center text-[12px] sm:block ${i === idx ? "font-semibold text-brand-700" : "text-muted"}`}>{st.short}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                    <span>ประชุมผู้ถือหุ้นภายใน {fmtDate(L.agm)}</span>
                    <span>ยื่น ภ.ง.ด.50 ภายใน {fmtDate(L.cit)}</span>
                    {a.cit_amount != null && <span className="text-ink">ภ.ง.ด.50 {money(a.cit_amount)}</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {a.stage === "done" ? (
                    <span className="chip justify-center bg-emerald-100 py-2 text-emerald-800">เสร็จสิ้นแล้ว</span>
                  ) : s.role !== "clerk" ? (
                    <>
                      {next && <ActionButton run={moveAnnual.bind(null, a.id, next.key)} label={next.key === "done" ? "ปิดงานปีนี้" : `ไปขั้น ${next.short}`} className="btn-primary" />}
                      {prev && <ActionButton run={moveAnnual.bind(null, a.id, prev.key)} label="ย้อนกลับ" className="btn-ghost min-h-9 text-sm" />}
                    </>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty title="ยังไม่มีงานปิดงบ" /></div>
      )}
    </div>
  );
}
