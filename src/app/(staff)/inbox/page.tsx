import Link from "next/link";
import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { DocClassify } from "@/components/forms";
import { Empty, PageHeader } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { getRepo, requireStaff } from "@/lib/session";
import { DOC_LABEL, INCOMING_CATS, SOURCE_LABEL } from "@/lib/types";

export const metadata: Metadata = { title: "เอกสารเข้า" };

export default async function InboxPage() {
  await requireStaff();
  const repo = await getRepo();
  const [docs, recent] = await Promise.all([repo.listDocs({ status: "new" }), repo.listDocs({})]);
  const handled = recent.filter((d) => d.status !== "new").slice(0, 8);
  return (
    <div className="space-y-6">
      <PageHeader title="เอกสารเข้า" sub="เอกสารที่ลูกค้าส่งมาทาง LINE, อีเมล หรืออัปโหลด รอคัดแยกประเภท เมื่อกด “รับ” ระบบติ๊ก Checklist ให้อัตโนมัติ" />
      <section className="card">
        {docs.length ? (
          <ul className="divide-y divide-line">
            {docs.map((d) => (
              <li key={d.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-amber-100 text-amber-800"><FileText size={19} /></span>
                  <span className="min-w-0">
                    <a href={`/api/files/${d.id}`} className="block truncate font-medium hover:text-brand-600">{d.file_name}</a>
                    <span className="text-[13px] text-muted">
                      <Link href={`/clients/${d.client.id}`} className="hover:underline">{d.client.name}</Link> · ส่งทาง {SOURCE_LABEL[d.source]} · {fmtDate(d.created_at, true)}
                    </span>
                  </span>
                </div>
                <DocClassify docId={d.id} current={d.category} categories={INCOMING_CATS} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="คัดแยกครบแล้ว">เอกสารใหม่จาก LINE และอีเมลจะมาแสดงที่นี่</Empty>
        )}
      </section>
      {handled.length > 0 && (
        <section className="card">
          <h2 className="mb-3 text-lg font-semibold">จัดการล่าสุด</h2>
          <div className="overflow-x-auto">
            <table className="table-cute">
              <thead><tr><th>ไฟล์</th><th>ลูกค้า</th><th>ประเภท</th><th>ผล</th></tr></thead>
              <tbody>
                {handled.map((d) => (
                  <tr key={d.id}>
                    <td className="max-w-60 truncate">{d.file_name}</td>
                    <td className="whitespace-nowrap">{d.client.code}</td>
                    <td className="whitespace-nowrap">{DOC_LABEL[d.category]}</td>
                    <td><span className={`chip ${d.status === "accepted" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>{d.status === "accepted" ? "รับแล้ว" : "ขอใหม่"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
