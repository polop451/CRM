import Link from "next/link";
import type { Metadata } from "next";
import { MessageCircle, Plus } from "lucide-react";
import { PageHeader, StatusChip } from "@/components/ui";
import { currentWorkPeriod, money } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "ลูกค้า" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaff();
  const { q = "" } = await searchParams;
  const repo = await getRepo();
  const wp = currentWorkPeriod();
  const [clients, periods, profiles] = await Promise.all([repo.listClients(), repo.listPeriods(wp), repo.listProfiles()]);
  const term = q.trim().toLowerCase();
  const list = clients.filter((c) => !term || [c.name, c.code, c.tax_id, c.contact_name].some((v) => v?.toLowerCase().includes(term)));
  return (
    <div>
      <PageHeader title="ลูกค้า" sub={`${clients.length} ราย`}>
        <Link href="/clients/new" className="btn-primary"><Plus size={18} />เพิ่มลูกค้า</Link>
      </PageHeader>
      <form className="mb-4">
        <input name="q" defaultValue={q} className="input max-w-md" placeholder="ค้นหาชื่อ รหัส เลขผู้เสียภาษี หรือผู้ติดต่อ" aria-label="ค้นหาลูกค้า" />
      </form>
      <div className="card overflow-x-auto p-2 sm:p-4">
        <table className="table-cute min-w-[760px]">
          <thead>
            <tr><th>ลูกค้า</th><th>ประเภท</th><th>ผู้ดูแล</th><th>งวดปัจจุบัน</th><th>LINE</th><th className="text-right">ค่าบริการ/เดือน</th></tr>
          </thead>
          <tbody>
            {list.map((c) => {
              const p = periods.find((x) => x.client_id === c.id);
              return (
                <tr key={c.id} className="hover:bg-brand-50/50">
                  <td>
                    <Link href={`/clients/${c.id}`} className="font-medium hover:text-brand-600">{c.name}</Link>
                    <div className="text-[13px] text-muted">{c.code}</div>
                  </td>
                  <td className="text-sm">{c.business_type}<div className="text-[13px] text-muted">{c.vat_registered ? "VAT" : "ไม่จด VAT"} · พนักงาน {c.employee_count}</div></td>
                  <td className="text-sm whitespace-nowrap">{profiles.find((x) => x.id === c.accountant_id)?.full_name ?? "—"}</td>
                  <td>{p ? <Link href={`/work/${p.id}`}><StatusChip status={p.status} /></Link> : <span className="text-[13px] text-muted">ยังไม่เปิด</span>}</td>
                  <td>{c.line_user_id ? <span className="chip bg-emerald-100 text-emerald-800"><MessageCircle size={13} />ผูกแล้ว</span> : <span className="chip bg-slate-100 text-slate-600">ยังไม่ผูก</span>}</td>
                  <td className="text-right tabular-nums whitespace-nowrap">{money(c.monthly_fee)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <p className="p-6 text-center text-muted">ไม่พบลูกค้าที่ตรงกับ “{q}”</p>}
      </div>
    </div>
  );
}
