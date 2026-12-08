"use client";
import { useState, useTransition } from "react";
import { CircleCheck, CircleHelp } from "lucide-react";
import { clientConfirm, type Result } from "@/app/actions";
import { Msg } from "./forms";

export function ConfirmBox({ periodId }: { periodId: string }) {
  const [pending, start] = useTransition();
  const [r, setR] = useState<Result | null>(null);
  const [asking, setAsking] = useState(false);
  const [q, setQ] = useState("");
  if (r?.ok) return <Msg r={r} />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary flex-1" disabled={pending} onClick={() => start(async () => setR(await clientConfirm(periodId)))}>
          <CircleCheck size={18} />ยืนยันยอดถูกต้อง
        </button>
        <button className="btn-ghost" disabled={pending} onClick={() => setAsking((v) => !v)}><CircleHelp size={18} />มีคำถาม</button>
      </div>
      {asking && (
        <div className="space-y-2">
          <textarea className="input min-h-20 py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder="เช่น ยอด ภ.พ.30 สูงกว่าเดือนก่อน เพราะอะไร" />
          <button className="btn-soft" disabled={pending || !q.trim()} onClick={() => start(async () => setR(await clientConfirm(periodId, q)))}>ส่งคำถามถึงสำนักงาน</button>
        </div>
      )}
      <Msg r={r} />
    </div>
  );
}
