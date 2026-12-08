"use client";
import { useState, useTransition } from "react";
import type { Result } from "@/app/actions";

/** ปุ่มเรียก Server Action พร้อมข้อความผลลัพธ์ และช่องหมายเหตุ (ถ้าต้องใช้) */
export function ActionButton({
  run,
  label,
  className = "btn-primary",
  needsNote = false,
  notePlaceholder = "ระบุรายละเอียด",
  hint,
  icon,
}: {
  run: (note?: string) => Promise<Result>;
  label: string;
  className?: string;
  needsNote?: boolean;
  notePlaceholder?: string;
  hint?: string;
  icon?: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  const go = () =>
    start(async () => {
      const r = await run(needsNote ? note : undefined);
      setMsg(r);
      if (r.ok) {
        setOpen(false);
        setNote("");
      }
    });

  return (
    <div className="space-y-2">
      {needsNote && open ? (
        <div className="space-y-2 rounded-[14px] bg-brand-50 p-3">
          <textarea className="input min-h-20 py-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder={notePlaceholder} autoFocus />
          <div className="flex gap-2">
            <button className={className} onClick={go} disabled={pending}>{pending ? "กำลังทำ…" : `ยืนยัน: ${label}`}</button>
            <button className="btn-ghost" onClick={() => setOpen(false)}>ยกเลิก</button>
          </div>
        </div>
      ) : (
        <button className={`${className} w-full`} disabled={pending} onClick={() => (needsNote ? setOpen(true) : go())}>
          {icon}
          {pending ? "กำลังทำ…" : label}
        </button>
      )}
      {hint && !msg && <p className="px-2 text-[13px] text-muted">{hint}</p>}
      {msg?.message && (
        <p role="status" className={`rounded-[14px] px-3 py-2 text-[13px] ${msg.ok ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
          {msg.message.split("|")[0]}
        </p>
      )}
    </div>
  );
}
