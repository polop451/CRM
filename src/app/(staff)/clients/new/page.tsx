import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { ClientForm } from "@/components/ClientForm";
import { getRepo, requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "เพิ่มลูกค้า" };

export default async function NewClient() {
  await requireStaff(["owner", "manager", "accountant"]);
  const profiles = await (await getRepo()).listProfiles();
  return (
    <div className="max-w-3xl">
      <Link href="/clients" className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600"><ChevronLeft size={16} />ลูกค้า</Link>
      <h1 className="mt-2 mb-1 text-[30px] font-bold">เพิ่มลูกค้าใหม่</h1>
      <p className="mb-6 text-muted">ข้อมูล VAT และจำนวนพนักงานใช้กำหนดว่าต้องยื่นแบบไหน และ Checklist เอกสารประจำเดือน</p>
      <div className="card"><ClientForm accountants={profiles.filter((p) => p.role === "accountant" || p.role === "manager")} /></div>
    </div>
  );
}
