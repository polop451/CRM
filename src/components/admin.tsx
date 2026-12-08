"use client";
import { useActionState, useState, useTransition } from "react";
import { inviteUser, saveRule, setRole, type Result } from "@/app/actions";
import type { Client, DeadlineRule, Role } from "@/lib/types";
import { ROLE_LABEL } from "@/lib/types";
import { Msg } from "./forms";

const ROLES: Role[] = ["owner", "manager", "accountant", "clerk", "client"];

export function RoleEditor({ id, role, clientId, clients, self }: { id: string; role: Role; clientId: string | null; clients: Pick<Client, "id" | "name">[]; self: boolean }) {
  const [r, setR] = useState<Role>(role);
  const [c, setC] = useState(clientId ?? "");
  const [res, setRes] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  const dirty = r !== role || (r === "client" && c !== (clientId ?? ""));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className="input min-h-10 w-auto py-1 text-sm" value={r} disabled={self} onChange={(e) => setR(e.target.value as Role)} aria-label="บทบาท">
        {ROLES.map((x) => <option key={x} value={x}>{ROLE_LABEL[x]}</option>)}
      </select>
      {r === "client" && (
        <select className="input min-h-10 w-auto max-w-56 py-1 text-sm" value={c} onChange={(e) => setC(e.target.value)} aria-label="บริษัท">
          <option value="">เลือกบริษัท</option>
          {clients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      )}
      {dirty && <button className="btn-soft min-h-10 text-sm" disabled={pending} onClick={() => start(async () => setRes(await setRole(id, r, c || null)))}>บันทึก</button>}
      <Msg r={res} />
    </div>
  );
}

export function InviteForm({ clients }: { clients: Pick<Client, "id" | "name">[] }) {
  const [r, action, pending] = useActionState(inviteUser, null);
  const [role, setRoleV] = useState<Role>("accountant");
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div><label className="label" htmlFor="full_name">ชื่อ-นามสกุล</label><input id="full_name" name="full_name" className="input" /></div>
      <div><label className="label" htmlFor="email">อีเมล</label><input id="email" name="email" type="email" className="input" /></div>
      <div>
        <label className="label" htmlFor="role">บทบาท</label>
        <select id="role" name="role" className="input" value={role} onChange={(e) => setRoleV(e.target.value as Role)}>
          {ROLES.map((x) => <option key={x} value={x}>{ROLE_LABEL[x]}</option>)}
        </select>
      </div>
      {role === "client" && (
        <div>
          <label className="label" htmlFor="client_id">บริษัทลูกค้า</label>
          <select id="client_id" name="client_id" className="input"><option value="">เลือกบริษัท</option>{clients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>{pending ? "กำลังส่ง…" : "ส่งคำเชิญทางอีเมล"}</button>
        <Msg r={r} />
      </div>
    </form>
  );
}

export function RuleRow({ rule, editable }: { rule: DeadlineRule; editable: boolean }) {
  const [r, action, pending] = useActionState((prev: Result | null, f: FormData) => saveRule(rule.form, prev, f), null);
  return (
    <form action={action} className="grid items-center gap-3 border-b border-line py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]">
      <div><b>{rule.label}</b><div className="text-[13px] text-muted">{rule.note}</div></div>
      <label className="text-[13px] text-muted">กระดาษ วันที่<input name="paper_day" type="number" min={1} max={28} defaultValue={rule.paper_day} disabled={!editable} className="input mt-1 text-center" /></label>
      <label className="text-[13px] text-muted">e-Filing วันที่<input name="efiling_day" type="number" min={1} max={28} defaultValue={rule.efiling_day} disabled={!editable} className="input mt-1 text-center" /></label>
      <div className="flex items-center gap-2">{editable && <button className="btn-soft" disabled={pending}>บันทึก</button>}<Msg r={r} /></div>
    </form>
  );
}
