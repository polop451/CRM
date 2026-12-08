import type { Metadata } from "next";
import { InviteForm, RoleEditor } from "@/components/admin";
import { Avatar, CardTitle, PageHeader } from "@/components/ui";
import { IS_DEMO } from "@/lib/env";
import { getRepo, requireStaff } from "@/lib/session";
import { ROLE_LABEL } from "@/lib/types";

export const metadata: Metadata = { title: "ทีมงาน" };

export default async function TeamPage() {
  const s = await requireStaff(["owner"]);
  const repo = await getRepo();
  const [profiles, clients] = await Promise.all([repo.listProfiles(), repo.listClients()]);
  const brief = clients.map((c) => ({ id: c.id, name: c.name }));
  const order = ["owner", "manager", "accountant", "clerk", "client"];
  return (
    <div className="space-y-6">
      <PageHeader title="ทีมงานและผู้ใช้" sub="เจ้าของกำหนดบทบาทได้ ผู้ใช้บทบาทลูกค้าต้องผูกกับบริษัทจึงจะเห็นข้อมูล" />
      <section className="card">
        <CardTitle>ผู้ใช้ทั้งหมด ({profiles.length})</CardTitle>
        <ul className="divide-y divide-line">
          {[...profiles].sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role)).map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
              <Avatar name={p.full_name} src={p.avatar_url} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{p.full_name}{p.id === s.id && <span className="ml-2 chip bg-brand-100 text-brand-800">คุณ</span>}</span>
                <span className="text-[13px] text-muted">{p.email} · {ROLE_LABEL[p.role]}{p.client_id ? ` · ${clients.find((c) => c.id === p.client_id)?.name ?? ""}` : ""}</span>
              </span>
              <RoleEditor id={p.id} role={p.role} clientId={p.client_id} clients={brief} self={p.id === s.id} />
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <CardTitle>เชิญผู้ใช้ใหม่</CardTitle>
        {IS_DEMO && <p className="mb-3 rounded-[14px] bg-amber-100 px-3 py-2 text-sm text-amber-800">โหมดเดโม: การเชิญต้องเชื่อม Supabase และตั้งค่า SUPABASE_SERVICE_ROLE_KEY ก่อน</p>}
        <InviteForm clients={brief} />
      </section>
    </div>
  );
}
