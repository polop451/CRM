import { LogOut, MessageCircle } from "lucide-react";
import { Logo, TopStrip } from "@/components/Brand";
import { PortalNav } from "@/components/PortalNav";
import { DemoBanner } from "@/components/ui";
import { COMPANY_SITE, IS_DEMO } from "@/lib/env";
import { getRepo, requireClient } from "@/lib/session";
import { logout } from "../login/actions";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const s = await requireClient();
  const client = await (await getRepo()).getClient(s.clientId);
  return (
    <div className="flex min-h-screen flex-col">
      <TopStrip>
        <span className="flex items-center gap-2"><MessageCircle size={15} className="text-emerald-400" />ส่งรูปเอกสารในแชต LINE ของสำนักงานได้ตลอด 24 ชั่วโมง</span>
        <a href={COMPANY_SITE} className="rounded-lg border border-white/15 px-3 py-1 font-medium text-white hover:bg-white/10">เว็บไซต์บริษัท ↗</a>
      </TopStrip>
      {IS_DEMO && <DemoBanner />}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo href="/portal" sub="หน้าสำหรับลูกค้า" />
          <div className="flex items-center gap-3">
            <span className="hidden text-right text-sm leading-tight md:block">
              <b className="block">{s.name}</b>
              <span className="text-muted">{client?.name}</span>
            </span>
            <form action={logout}><button className="btn-ghost min-h-10 px-4 text-sm"><LogOut size={16} />ออก</button></form>
          </div>
        </div>
        <div className="mx-auto max-w-[1240px] px-4 pb-3 sm:px-6"><PortalNav /></div>
      </header>
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-7 sm:px-6">{children}</main>
      <footer className="border-t border-line bg-white py-6 text-center text-[13px] text-muted">
        บริษัท อาร์วีพี แอ็คเค้าท์ แอนด์ ซิสเต็ม จำกัด · <a href={COMPANY_SITE} className="hover:text-brand-600">rvpaccount.com</a>
      </footer>
    </div>
  );
}
