import { LogOut, ShieldCheck } from "lucide-react";
import { Logo, TopStrip } from "@/components/Brand";
import { StaffNav } from "@/components/StaffNav";
import { Avatar, DemoBanner } from "@/components/ui";
import { COMPANY_SITE, IS_DEMO } from "@/lib/env";
import { fmtDate, todayISO } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { ROLE_LABEL } from "@/lib/types";
import { logout } from "../login/actions";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const s = await requireStaff();
  const repo = await getRepo();
  const inbox = (await repo.listDocs({ status: "new" })).length;
  return (
    <div className="min-h-screen">
      <TopStrip>
        <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-brand-400" />ระบบงานบัญชีภายใน สำหรับพนักงาน RVP · วันนี้ {fmtDate(todayISO())}</span>
        <a href={COMPANY_SITE} className="rounded-lg border border-white/15 px-3 py-1 font-medium text-white hover:bg-white/10">เว็บไซต์บริษัท ↗</a>
      </TopStrip>
      {IS_DEMO && <DemoBanner />}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo href="/dashboard" sub="ระบบงานบัญชีและภาษี" />
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2.5">
              <Avatar name={s.name} src={s.avatar} />
              <span className="hidden leading-tight md:block">
                <b className="block text-sm">{s.name}</b>
                <span className="text-[13px] text-muted">{ROLE_LABEL[s.role]}</span>
              </span>
            </span>
            <form action={logout}>
              <button className="btn-ghost min-h-10 px-4 text-sm" aria-label="ออกจากระบบ"><LogOut size={16} /><span className="hidden sm:inline">ออกจากระบบ</span></button>
            </form>
          </div>
        </div>
        <div className="mx-auto max-w-[1240px] px-2 sm:px-4">
          <StaffNav role={s.role} inbox={inbox} />
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 py-7 sm:px-6 lg:py-10">{children}</main>
      <footer className="border-t border-line bg-white py-6 text-center text-[13px] text-muted">
        © {new Date().getFullYear()} บริษัท อาร์วีพี แอ็คเค้าท์ แอนด์ ซิสเต็ม จำกัด · ใช้ภายในองค์กร
      </footer>
    </div>
  );
}
