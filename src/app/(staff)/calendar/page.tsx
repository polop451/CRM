import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { currentWorkPeriod, daysUntil, fmtDate, monthName, todayTH } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { deadlinesFor } from "@/lib/workflow";

export const metadata: Metadata = { title: "ปฏิทินภาษี" };
const DOW = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

export default async function CalendarPage() {
  await requireStaff();
  const repo = await getRepo();
  const rules = await repo.listRules();
  const wp = currentWorkPeriod();
  const t = todayTH();
  const dl = deadlinesFor(rules, wp.year, wp.month);
  const first = new Date(Date.UTC(t.y, t.m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(t.y, t.m, 0)).getUTCDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const on = (d: number) => dl.filter((x) => Number(x.date.slice(8)) === d && Number(x.date.slice(5, 7)) === t.m);
  const DOC_DUE = 5;
  return (
    <div>
      <PageHeader title={`ปฏิทินภาษี ${monthName(t.y, t.m, "long")}`} sub={`กำหนดยื่นของงวด ${monthName(wp.year, wp.month, "long")} · แก้วันได้ที่หน้าตั้งค่า`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card overflow-x-auto">
          <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
            {DOW.map((d) => <div key={d} className="pb-1 text-center text-[13px] text-muted">{d}</div>)}
            {cells.map((d, i) => {
              const ev = d ? on(d) : [];
              const today = d === t.d;
              return (
                <div key={i} className={`min-h-24 rounded-[14px] p-2 ${!d ? "" : ev.some((e) => !e.paper) ? "bg-brand-100" : today ? "bg-indigo-100" : "bg-canvas"}`}>
                  {d && (
                    <>
                      <div className={`text-sm font-semibold ${today ? "text-indigo-800" : ""}`}>{d}{today && <span className="ml-1 text-[12px] font-normal">วันนี้</span>}</div>
                      {d === DOC_DUE && <div className="mt-1 rounded-lg bg-amber-100 px-1.5 py-0.5 text-[12px] text-amber-800">ปิดรับเอกสาร</div>}
                      {ev.map((e) => (
                        <div key={e.date + e.paper} className={`mt-1 rounded-lg px-1.5 py-0.5 text-[12px] leading-snug ${e.paper ? "bg-white text-muted" : "bg-brand-500 text-white"}`}>
                          {e.paper ? "กระดาษ: " : ""}{e.forms.join(", ")}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <section className="card">
          <h2 className="mb-3 text-lg font-semibold">ไล่ตามวัน</h2>
          <ol className="space-y-3">
            <li className="flex gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-amber-100 text-xl font-bold text-amber-800">{DOC_DUE}</span><span className="text-sm"><b className="block">ลูกค้าส่งเอกสารครบ</b>ระบบเตือนวันที่ 3 และ 5 ถ้ายังไม่ครบ</span></li>
            {dl.map((e) => {
              const left = daysUntil(e.date);
              return (
                <li key={e.date + e.paper} className="flex gap-3">
                  <span className={`grid size-12 shrink-0 place-items-center rounded-[14px] text-xl font-bold ${e.paper ? "bg-slate-100 text-slate-600" : "bg-brand-100 text-brand-600"}`}>{Number(e.date.slice(8))}</span>
                  <span className="text-sm">
                    <b className="block">{e.forms.join(", ")}</b>
                    {e.paper ? "ยื่นแบบกระดาษ" : "ยื่น e-Filing"} · {fmtDate(e.date)} {left >= 0 ? `· อีก ${left} วัน` : "· ผ่านแล้ว"}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 rounded-[14px] bg-canvas p-3 text-[13px] text-muted">ช่วงขยายเวลา e-Filing กรมสรรพากรประกาศต่ออายุเป็นรอบ ๆ ตรวจประกาศล่าสุดแล้วแก้วันในหน้าตั้งค่า</p>
        </section>
      </div>
    </div>
  );
}
