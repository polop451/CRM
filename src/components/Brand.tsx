import Image from "next/image";
import Link from "next/link";
import { COMPANY, COMPANY_TH } from "@/lib/env";

/** โลโก้ + ชื่อบริษัท แบบหัวเว็บ rvpaccount.com (ไอคอน | เส้นคั่น | ชื่อบริษัท) */
export function Logo({ href = "/", sub }: { href?: string; sub?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <Image src="/brand/rvp-icon.png" alt="โลโก้ RVP" width={48} height={48} priority className="size-12 shrink-0 rounded-xl" />
      <span className="hidden h-8 w-px bg-line sm:block" />
      <span className="hidden leading-tight sm:block">
        <span className="block text-[15px] font-bold text-ink">{COMPANY_TH}</span>
        <span className="block text-[12px] text-muted">{sub ?? COMPANY}</span>
      </span>
    </Link>
  );
}

/** แถบบนสีกรมท่าแบบหน้าเว็บบริษัท */
export function TopStrip({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-navy-800 text-[13px] text-slate-300">
      <div className="mx-auto flex min-h-10 max-w-[1240px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 sm:px-6">{children}</div>
    </div>
  );
}
