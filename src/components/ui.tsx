import Image from "next/image";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import type { PeriodStatus } from "@/lib/types";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/types";

export function StatusChip({ status }: { status: PeriodStatus }) {
  return <span className={`chip ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function PageHeader({ title, sub, eyebrow, children }: { title: string; sub?: React.ReactNode; eyebrow?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <span className="eyebrow mb-3">{eyebrow}</span>}
        <h1 className="text-[28px] leading-tight font-bold sm:text-[34px]">{title}</h1>
        {sub && <p className="mt-1.5 max-w-3xl text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** ตัวเลขสำคัญแบบหน้าเว็บบริษัท: เส้นฟ้าสั้นด้านบน + ตัวเลขใหญ่ */
export function Stat({ label, value, note, icon }: { label: string; value: React.ReactNode; note?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="card relative overflow-hidden pt-6">
      <span className="absolute top-0 left-5 h-1 w-10 rounded-b-full bg-linear-90 from-brand-700 to-brand-400" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm text-muted">{label}</div>
          <div className="mt-1 text-[28px] leading-tight font-bold whitespace-nowrap text-ink">{value}</div>
          {note && <div className="mt-1 text-[13px] text-muted">{note}</div>}
        </div>
        {icon && <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-brand-50 text-brand-600">{icon}</span>}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-500 ring-8 ring-brand-50/50"><FolderOpen size={28} /></span>
      <div className="mt-2 text-lg font-semibold">{title}</div>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}

export function CardTitle({ children, href, action }: { children: React.ReactNode; href?: string; action?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{children}</h2>
      {href && (
        <Link href={href} className="text-sm font-semibold text-brand-600 hover:underline">
          {action ?? "ดูทั้งหมด"}
        </Link>
      )}
    </div>
  );
}

export function Progress({ value, tone = "bg-linear-90 from-brand-700 to-brand-400" }: { value: number; tone?: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-100/70">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function DemoBanner() {
  return (
    <div className="bg-amber-50 px-4 py-2 text-center text-[13px] text-amber-800">
      โหมดเดโม: ใช้ข้อมูลตัวอย่าง ไม่ได้ส่ง LINE/Email จริง ตั้งค่า Supabase ใน <code>.env.local</code> เพื่อใช้งานจริง
    </div>
  );
}

/** รูปโปรไฟล์วงกลม ถ้าไม่มีรูปจะแสดงอักษรตัวแรกของชื่อ */
export function Avatar({ name, src, size = 40, className = "" }: { name: string; src?: string | null; size?: number; className?: string }) {
  const box = { width: size, height: size };
  if (src) {
    return (
      <Image src={src} alt={name} width={size * 2} height={size * 2} unoptimized={/^https?:/.test(src)} style={box}
        className={`shrink-0 rounded-full bg-brand-50 object-cover object-[50%_12%] ring-2 ring-white shadow-sm ${className}`} />
    );
  }
  return (
    <span style={{ ...box, fontSize: size * 0.4 }} className={`grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700 ${className}`}>
      {name.slice(0, 1)}
    </span>
  );
}
