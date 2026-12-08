"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderOpen, House, Receipt } from "lucide-react";

const ITEMS = [
  { href: "/portal", label: "หน้าหลัก", icon: House },
  { href: "/portal/documents", label: "ส่งเอกสาร", icon: FolderOpen },
  { href: "/portal/reports", label: "รายงานและภาษี", icon: Receipt },
];

export function PortalNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto" aria-label="เมนูลูกค้า">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = path === href;
        return (
          <Link key={href} href={href} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] whitespace-nowrap transition ${active ? "bg-linear-135 from-brand-700 to-brand-500 font-semibold text-white shadow-soft" : "font-medium text-ink/75 hover:bg-brand-50"}`}>
            <Icon size={18} />{label}
          </Link>
        );
      })}
    </nav>
  );
}
