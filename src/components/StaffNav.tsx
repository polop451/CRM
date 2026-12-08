"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpenCheck, CalendarDays, ClipboardList, Inbox, LayoutDashboard, Settings, UserCog, Users } from "lucide-react";
import type { Role } from "@/lib/types";

const ITEMS = [
  { href: "/dashboard", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/work", label: "งานรายเดือน", icon: ClipboardList },
  { href: "/inbox", label: "เอกสารเข้า", icon: Inbox, badge: "inbox" },
  { href: "/clients", label: "ลูกค้า", icon: Users },
  { href: "/annual", label: "ปิดงบรายปี", icon: BookOpenCheck },
  { href: "/calendar", label: "ปฏิทินภาษี", icon: CalendarDays },
  { href: "/notifications", label: "การแจ้งเตือน", icon: Bell },
  { href: "/team", label: "ทีมงาน", icon: UserCog, roles: ["owner"] as Role[] },
  { href: "/settings", label: "ตั้งค่า", icon: Settings, roles: ["owner", "manager"] as Role[] },
];

export function StaffNav({ role, inbox }: { role: Role; inbox: number }) {
  const path = usePathname();
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="เมนูหลัก">
      {ITEMS.filter((i) => !i.roles || i.roles.includes(role)).map(({ href, label, icon: Icon, badge }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={`flex min-h-12 shrink-0 items-center gap-2 border-b-[3px] px-3 text-[15px] whitespace-nowrap transition ${
              active ? "border-brand-500 font-semibold text-brand-700" : "border-transparent font-medium text-ink/70 hover:text-ink"
            }`}
          >
            <Icon size={17} strokeWidth={active ? 2.4 : 2} />
            <span>{label}</span>
            {badge && inbox > 0 && <span className="chip bg-brand-500 px-2 text-white">{inbox}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
