"use client";
import { useActionState, useOptimistic, useRef, useState, useTransition } from "react";
import { Check, Upload, X } from "lucide-react";
import { classifyDoc, saveTaxes, toggleChecklist, uploadDocs, type Result } from "@/app/actions";
import type { ChecklistItem, DocCategory, TaxItem } from "@/lib/types";
import { DOC_LABEL, FORM_LABEL } from "@/lib/types";

export function Msg({ r }: { r: Result | null }) {
  if (!r?.message) return null;
  return (
    <p role="status" className={`rounded-[14px] px-3 py-2 text-[13px] ${r.ok ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
      {r.message.split("|")[0]}
    </p>
  );
}

export function Checklist({ items, periodId, editable }: { items: ChecklistItem[]; periodId: string; editable: boolean }) {
  const [opt, setOpt] = useOptimistic(items, (cur, { id, v }: { id: string; v: boolean }) => cur.map((i) => (i.id === id ? { ...i, received: v } : i)));
  const [, start] = useTransition();
  return (
    <ul className="space-y-2">
      {opt.map((it) => (
        <li key={it.id}>
          <label className={`flex min-h-12 items-center gap-3 rounded-[14px] border px-3.5 py-2 transition ${it.received ? "border-emerald-200 bg-emerald-50" : "border-line bg-white"} ${editable ? "cursor-pointer hover:border-brand-200" : ""}`}>
            <input
              type="checkbox"
              className="peer sr-only"
              checked={it.received}
              disabled={!editable}
              onChange={(e) => {
                const v = e.target.checked;
                start(async () => {
                  setOpt({ id: it.id, v });
                  await toggleChecklist(it.id, periodId, v);
                });
              }}
            />
            <span className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200 ${it.received ? "border-emerald-500 bg-emerald-500 text-white" : "border-brand-200 bg-white"}`}>
              {it.received && <Check size={15} strokeWidth={3} />}
            </span>
            <span className={`flex-1 ${it.received ? "text-emerald-900" : ""}`}>{it.label}</span>
            <span className="text-[13px] text-muted">{it.received ? "ได้รับแล้ว" : "ยังไม่ได้รับ"}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function TaxForm({ periodId, taxes, editable, dueLabel }: { periodId: string; taxes: TaxItem[]; editable: boolean; dueLabel: Record<string, string> }) {
  const [r, action, pending] = useActionState((_: Result | null, f: FormData) => saveTaxes(periodId, f), null);
  const [vals, setVals] = useState(() => Object.fromEntries(taxes.map((t) => [t.id, String(t.amount)])));
  const total = Object.values(vals).reduce((s, v) => s + (Number(v.replace(/,/g, "")) || 0), 0);
  return (
    <form action={action} className="space-y-3">
      <div className="overflow-x-auto">
        <table className="table-cute">
          <thead>
            <tr><th>แบบ</th><th>ครบกำหนด (e-Filing)</th><th className="text-right">ยอด (บาท)</th></tr>
          </thead>
          <tbody>
            {taxes.map((t) => (
              <tr key={t.id}>
                <td className="font-medium whitespace-nowrap">{FORM_LABEL[t.form]}</td>
                <td className="whitespace-nowrap text-muted">{dueLabel[t.id]}</td>
                <td className="text-right">
                  {editable ? (
                    <input
                      name={`tax:${t.id}`}
                      inputMode="decimal"
                      className="input ml-auto max-w-40 text-right tabular-nums"
                      value={vals[t.id]}
                      onChange={(e) => setVals({ ...vals, [t.id]: e.target.value })}
                      aria-label={`ยอด ${FORM_LABEL[t.form]}`}
                    />
                  ) : (
                    <span className="tabular-nums">{Number(t.amount).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</span>
                  )}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={2} className="font-semibold">รวม</td>
              <td className="text-right text-lg font-bold tabular-nums text-brand-600">
                {total.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {editable && (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-soft" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกยอดภาษี"}</button>
          <Msg r={r} />
        </div>
      )}
    </form>
  );
}

export function UploadBox({
  clientId,
  periodId,
  categories,
  compact = false,
}: {
  clientId?: string;
  periodId?: string | null;
  categories: DocCategory[];
  compact?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [names, setNames] = useState<string[]>([]);
  const [r, action, pending] = useActionState(async (_: Result | null, f: FormData) => {
    const res = await uploadDocs(f);
    if (res.ok) {
      ref.current?.reset();
      setNames([]);
    }
    return res;
  }, null);
  return (
    <form ref={ref} action={action} className="space-y-3">
      {clientId && <input type="hidden" name="client_id" value={clientId} />}
      {periodId && <input type="hidden" name="period_id" value={periodId} />}
      <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-brand-200 bg-brand-50/60 text-center transition hover:border-brand-300 hover:bg-brand-50 ${compact ? "py-5" : "py-9"}`}>
        <span className="grid size-12 place-items-center rounded-[14px] bg-white text-brand-500 shadow-soft"><Upload size={22} /></span>
        <span className="font-medium">{names.length ? `${names.length} ไฟล์: ${names.slice(0, 2).join(", ")}${names.length > 2 ? "…" : ""}` : "แตะเพื่อเลือกไฟล์ หรือถ่ายรูปเอกสาร"}</span>
        <span className="text-[13px] text-muted">PDF, JPG, PNG ไฟล์ละไม่เกิน 15 MB</span>
        <input
          type="file"
          name="files"
          multiple
          accept="image/*,application/pdf,.xlsx,.xls,.csv"
          className="sr-only"
          onChange={(e) => setNames(Array.from(e.target.files ?? []).map((f) => f.name))}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <select name="category" className="input w-auto flex-1" defaultValue={categories[0]} aria-label="ประเภทเอกสาร">
          {categories.map((c) => (
            <option key={c} value={c}>{DOC_LABEL[c]}</option>
          ))}
        </select>
        <button className="btn-primary" disabled={pending || !names.length}>{pending ? "กำลังอัปโหลด…" : "อัปโหลด"}</button>
      </div>
      <Msg r={r} />
    </form>
  );
}

export function DocClassify({ docId, current, categories }: { docId: string; current: DocCategory; categories: DocCategory[] }) {
  const [cat, setCat] = useState<DocCategory>(current === "other" ? categories[0] : current);
  const [pending, start] = useTransition();
  const [r, setR] = useState<Result | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  if (r?.ok) return <Msg r={r} />;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <select className="input min-h-10 w-auto py-1 text-sm" value={cat} onChange={(e) => setCat(e.target.value as DocCategory)} aria-label="ประเภทเอกสาร">
          {categories.map((c) => (
            <option key={c} value={c}>{DOC_LABEL[c]}</option>
          ))}
        </select>
        <button className="btn min-h-10 bg-emerald-100 px-4 text-sm text-emerald-800 hover:bg-emerald-200" disabled={pending}
          onClick={() => start(async () => setR(await classifyDoc(docId, cat, "accepted")))}>
          <Check size={16} /> รับ
        </button>
        <button className="btn-danger min-h-10 px-4 text-sm" disabled={pending} onClick={() => setRejecting((v) => !v)}>
          <X size={16} /> ขอใหม่
        </button>
      </div>
      {rejecting && (
        <div className="flex flex-wrap gap-2">
          <input className="input min-h-10 flex-1 text-sm" placeholder="เหตุผล เช่น รูปไม่ชัด, ไม่ใช่ใบกำกับเต็มรูป" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn-danger min-h-10 text-sm" disabled={pending}
            onClick={() => start(async () => setR(await classifyDoc(docId, cat, "rejected", note)))}>
            ส่ง LINE ขอเอกสารใหม่
          </button>
        </div>
      )}
      <Msg r={r} />
    </div>
  );
}
