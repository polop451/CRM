"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { saveClient, type Result } from "@/app/actions";
import type { Client, Profile } from "@/lib/types";
import { Msg } from "./forms";

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

function F({ name, label, type = "text", def, ph }: { name: string; label: string; type?: string; def?: string | number | null; ph?: string }) {
return (
  <div>
    <label className="label" htmlFor={name}>{label}</label>
    <input id={name} name={name} type={type} defaultValue={def ?? ""} placeholder={ph} className="input" />
  </div>
);
}

export function ClientForm({ client, accountants }: { client?: Client; accountants: Profile[] }) {
  const router = useRouter();
  const [r, action, pending] = useActionState((prev: Result | null, f: FormData) => saveClient(client?.id ?? null, prev, f), null);
  useEffect(() => {
    const id = r?.ok && r.message?.split("|")[1];
    if (id) router.push(`/clients/${id}`);
  }, [r, router]);
  const c = client;
  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><F name="name" label="ชื่อบริษัท / ห้างร้าน *" def={c?.name} ph="บริษัท ตัวอย่าง จำกัด" /></div>
        <F name="tax_id" label="เลขประจำตัวผู้เสียภาษี" def={c?.tax_id} ph="13 หลัก" />
        <F name="business_type" label="ประเภทกิจการ" def={c?.business_type} ph="เช่น ร้านอาหาร" />
        <F name="employee_count" label="จำนวนพนักงาน" type="number" def={c?.employee_count ?? 0} />
        <div>
          <label className="label" htmlFor="fiscal_year_end_month">เดือนปิดรอบปีบัญชี</label>
          <select id="fiscal_year_end_month" name="fiscal_year_end_month" defaultValue={c?.fiscal_year_end_month ?? 12} className="input">
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[14px] border border-line bg-white px-4 sm:col-span-2">
          <input type="checkbox" name="vat_registered" defaultChecked={c?.vat_registered ?? true} className="size-5 accent-brand-500" />
          จดทะเบียนภาษีมูลค่าเพิ่ม (ต้องยื่น ภ.พ.30)
        </label>
      </div>
      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
        <F name="contact_name" label="ผู้ติดต่อ" def={c?.contact_name} />
        <F name="contact_email" label="อีเมล (ส่งรายงาน)" type="email" def={c?.contact_email} />
        <F name="contact_phone" label="โทรศัพท์" def={c?.contact_phone} />
      </div>
      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="package">แพ็กเกจ</label>
          <select id="package" name="package" defaultValue={c?.package ?? "มาตรฐาน"} className="input">
            {["เริ่มต้น", "มาตรฐาน", "พรีเมียม"].map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <F name="monthly_fee" label="ค่าบริการต่อเดือน (บาท)" type="number" def={c?.monthly_fee ?? 0} />
        <div>
          <label className="label" htmlFor="accountant_id">นักบัญชีผู้ดูแล</label>
          <select id="accountant_id" name="accountant_id" defaultValue={c?.accountant_id ?? ""} className="input">
            <option value="">ยังไม่กำหนด</option>
            {accountants.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก…" : client ? "บันทึกการแก้ไข" : "เพิ่มลูกค้า"}</button>
        <Msg r={r} />
      </div>
    </form>
  );
}
