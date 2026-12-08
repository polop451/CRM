import Image from "next/image";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Logo, TopStrip } from "@/components/Brand";
import { COMPANY_SITE, IS_DEMO } from "@/lib/env";
import { DEMO_USERS } from "@/lib/repo/demo";
import { ROLE_LABEL } from "@/lib/types";
import { demoLogin } from "./actions";
import { LoginForm } from "./LoginForm";
import { Avatar } from "@/components/ui";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

const STATS = [
  ["30+ ปี", "ประสบการณ์วิชาชีพ"],
  ["200+ องค์กร", "ให้ความไว้วางใจ"],
  ["CPA / TA", "ผู้สอบบัญชีและผู้สอบภาษี"],
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-linear-160 from-white via-canvas to-brand-50">
      <TopStrip>
        <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-brand-400" />ระบบงานบัญชีออนไลน์ สำหรับลูกค้าและทีมงาน RVP</span>
        <a href={COMPANY_SITE} className="rounded-lg border border-white/15 px-3 py-1 font-medium text-white hover:bg-white/10">เว็บไซต์บริษัท ↗</a>
      </TopStrip>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1240px] items-center px-4 py-3 sm:px-6"><Logo href="/login" /></div>
      </header>

      <main className="mx-auto grid w-full max-w-[1240px] flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)_420px]">
        <section>
          <span className="eyebrow">ระบบงานบัญชีออนไลน์ · RVP Account And System</span>
          <h1 className="mt-5 text-[34px] leading-[1.25] font-bold sm:text-[44px]">
            ส่งเอกสาร ติดตามงาน
            <span className="block bg-linear-90 from-brand-700 to-brand-500 bg-clip-text text-transparent">และยืนยันยอดภาษีได้ในที่เดียว</span>
          </h1>
          <div className="mt-6 border-l-4 border-brand-500 pl-4 text-[17px] font-medium text-brand-700">
            ลูกค้าเห็นสถานะงานทุกขั้นตอน
            <span className="block">ทีมงานรู้ว่างานไหนต้องทำก่อน ไม่พลาดกำหนดยื่น</span>
          </div>
          <p className="mt-5 max-w-xl text-muted">
            ส่งเอกสารผ่าน LINE หรือหน้าเว็บ รับการ์ดสรุปยอดภาษีพร้อมปุ่มยืนยัน และดาวน์โหลดใบเสร็จกับรายงานประจำเดือนได้ตลอดเวลา
          </p>
          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-6">
            {STATS.map(([v, l]) => (
              <div key={v}>
                <span className="mb-2 block h-1 w-8 rounded-full bg-brand-500" />
                <dt className="text-lg font-bold whitespace-nowrap sm:text-[22px]">{v}</dt>
                <dd className="text-[13px] text-muted">{l}</dd>
              </div>
            ))}
          </dl>
        </section>

        <figure className="relative hidden xl:block">
          <div className="absolute inset-x-0 bottom-10 mx-auto aspect-square w-[118%] -translate-x-[8%] rounded-full border border-brand-100 bg-radial from-brand-100 to-transparent" />
          <Image src="/brand/executive.png" alt="คุณรวีภัทร์ กลางสาทร ผู้บริหารบริษัท" width={720} height={737} priority className="relative mx-auto w-full" />
          <figcaption className="relative -mt-6 rounded-[20px] border border-line bg-white/95 p-4 shadow-card">
            <p className="font-accent text-[15px] text-brand-700 italic">“ ระบบบัญชีที่ดี คือรากฐานของธุรกิจที่มั่นคง ”</p>
            <p className="mt-2 border-l-[3px] border-brand-500 pl-2 text-sm leading-tight"><b className="block">คุณรวีภัทร์ กลางสาทร</b><span className="text-muted">ผู้บริหารบริษัท</span></p>
          </figcaption>
        </figure>

        <section className="order-first rounded-[28px] border border-line bg-white p-6 shadow-card sm:p-8 lg:order-none">
          <h2 className="text-[26px] font-bold">เข้าสู่ระบบ</h2>
          <p className="mt-1 mb-6 text-muted">สำหรับลูกค้า พนักงาน และผู้บริหาร</p>
          {e === "nolink" && (
            <p className="mb-4 rounded-[14px] bg-amber-50 px-4 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">
              บัญชีนี้ยังไม่ได้ผูกกับบริษัทลูกค้า กรุณาติดต่อสำนักงาน
            </p>
          )}
          <LoginForm />
          {IS_DEMO && (
            <div className="mt-7 rounded-[20px] bg-canvas p-4 ring-1 ring-line">
              <p className="mb-3 text-sm font-semibold text-brand-700">ทดลองใช้ (โหมดเดโม) เลือกบทบาท</p>
              <form action={demoLogin} className="grid grid-cols-2 gap-2">
                {DEMO_USERS.map((u) => (
                  <button key={u.id} name="user" value={u.id} className="flex items-center gap-2.5 rounded-[14px] border border-line bg-white px-2.5 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50">
                    <Avatar name={u.full_name} src={u.avatar_url} size={34} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{ROLE_LABEL[u.role]}</span>
                      <span className="block truncate text-[13px] text-muted">{u.full_name}</span>
                    </span>
                  </button>
                ))}
              </form>
            </div>
          )}
        </section>
      </main>
      <footer className="py-6 text-center text-[13px] text-muted">© {new Date().getFullYear()} RVP Account And System Co., Ltd.</footer>
    </div>
  );
}
