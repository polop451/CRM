import type { ChecklistItem, Client, DeadlineRule, DocCategory, PeriodStatus, Role, TaxForm, TaxItem } from "./types";
import { iso } from "./format";

/** กำหนดยื่น e-Filing ของแบบ (ยื่นในเดือนถัดจากงวด) */
export function dueDate(rule: DeadlineRule, year: number, month: number, efiling = true) {
  const y = month === 12 ? year + 1 : year;
  const m = month === 12 ? 1 : month + 1;
  return iso(y, m, efiling ? rule.efiling_day : rule.paper_day);
}

export function formsFor(client: Client): TaxForm[] {
  const f: TaxForm[] = [];
  if (client.employee_count > 0) f.push("PND1");
  f.push("PND3", "PND53");
  if (client.vat_registered) f.push("PP30");
  if (client.employee_count > 0) f.push("SSO");
  return f;
}

export function checklistFor(client: Client): Pick<ChecklistItem, "label" | "category" | "sort">[] {
  const items: [string, DocCategory][] = [];
  if (client.vat_registered) {
    items.push(["สำเนาใบกำกับภาษีขาย", "sales_invoice"], ["ใบกำกับภาษีซื้อ", "purchase_invoice"]);
  } else {
    items.push(["บิลขาย / ใบเสร็จรับเงิน", "sales_invoice"]);
  }
  items.push(["ใบเสร็จค่าใช้จ่าย", "expense_receipt"], ["Statement ธนาคารทุกบัญชี", "bank_statement"]);
  if (client.employee_count > 0) items.push(["รายการเงินเดือนพนักงาน", "payroll"]);
  items.push(["สำเนา 50 ทวิ ที่ออกให้ผู้รับเงิน", "wht_cert"]);
  return items.map(([label, category], sort) => ({ label, category, sort }));
}

export function taxesFor(client: Client, rules: DeadlineRule[], year: number, month: number): Pick<TaxItem, "form" | "amount" | "due_date">[] {
  return formsFor(client).map((form) => {
    const rule = rules.find((r) => r.form === form)!;
    return { form, amount: 0, due_date: dueDate(rule, year, month) };
  });
}

/* ─────────────── ปุ่มขั้นถัดไปของงวด ─────────────── */

export type ActionKey =
  | "mark_incomplete"
  | "remind_docs"
  | "docs_ok"
  | "start"
  | "submit_review"
  | "approve"
  | "reject"
  | "client_confirm_manual"
  | "file"
  | "remind_pay"
  | "paid"
  | "send_reports"
  | "close";

export interface FlowAction {
  key: ActionKey;
  label: string;
  hint: string;
  to?: PeriodStatus;
  roles: Role[];
  primary?: boolean;
  danger?: boolean;
  needsNote?: boolean;
}

const ALL: Role[] = ["owner", "manager", "accountant", "clerk"];
const BOOK: Role[] = ["owner", "manager", "accountant"];
const BOSS: Role[] = ["owner", "manager"];

export const ACTIONS: Record<PeriodStatus, FlowAction[]> = {
  waiting_docs: [
    { key: "docs_ok", label: "เอกสารครบแล้ว", hint: "ตรวจ Checklist ครบทุกข้อ", to: "docs_complete", roles: ALL, primary: true },
    { key: "mark_incomplete", label: "แจ้งเอกสารขาด", hint: "ส่ง LINE บอกลูกค้าว่าขาดอะไร", to: "docs_incomplete", roles: ALL },
  ],
  docs_incomplete: [
    { key: "docs_ok", label: "เอกสารครบแล้ว", hint: "ลูกค้าส่งเพิ่มครบแล้ว", to: "docs_complete", roles: ALL, primary: true },
    { key: "remind_docs", label: "ทวงเอกสารอีกครั้ง", hint: "ส่ง LINE รายการที่ยังขาด", roles: ALL },
  ],
  docs_complete: [
    { key: "start", label: "เริ่มบันทึกบัญชี", hint: "ระบบบันทึกว่าคุณเป็นผู้ทำ", to: "bookkeeping", roles: BOOK, primary: true },
  ],
  bookkeeping: [
    { key: "submit_review", label: "ส่งให้หัวหน้าตรวจ", hint: "กรอกยอดภาษีให้ครบก่อนส่ง", to: "in_review", roles: BOOK, primary: true },
  ],
  in_review: [
    { key: "approve", label: "อนุมัติ + ส่งยอดให้ลูกค้า", hint: "ส่งการ์ดสรุปยอดทาง LINE และ PDF ทาง Email", to: "awaiting_client", roles: BOSS, primary: true },
    { key: "reject", label: "ตีกลับให้แก้", hint: "ระบุสิ่งที่ต้องแก้", to: "bookkeeping", roles: BOSS, danger: true, needsNote: true },
  ],
  awaiting_client: [
    { key: "file", label: "บันทึกว่ายื่นแบบแล้ว", hint: "ส่ง QR / ใบแจ้งชำระให้ลูกค้า", to: "filed", roles: BOOK, primary: true },
    { key: "client_confirm_manual", label: "ลูกค้ายืนยันทางโทรศัพท์", hint: "บันทึกการยืนยันแทนลูกค้า", roles: BOOK },
  ],
  filed: [
    { key: "paid", label: "ลูกค้าชำระแล้ว", hint: "ได้รับใบเสร็จภาษีแล้ว", to: "paid", roles: ALL, primary: true },
    { key: "remind_pay", label: "เตือนชำระภาษี", hint: "ส่ง LINE เตือนวันครบกำหนด", roles: ALL },
  ],
  paid: [
    { key: "send_reports", label: "ส่งหลักฐาน + รายงาน", hint: "ส่ง Email แนบใบเสร็จและรายงานประจำเดือน", roles: ALL, primary: true },
    { key: "close", label: "ปิดงวด", hint: "ล็อกงวดและออกใบแจ้งหนี้ค่าบริการ", to: "closed", roles: BOSS },
  ],
  closed: [],
};

/** ขั้นแบบย่อที่ลูกค้าเห็นใน Portal */
export const CLIENT_STEPS: { label: string; done: PeriodStatus[] }[] = [
  { label: "ส่งเอกสาร", done: ["docs_complete", "bookkeeping", "in_review", "awaiting_client", "filed", "paid", "closed"] },
  { label: "สำนักงานทำบัญชี", done: ["awaiting_client", "filed", "paid", "closed"] },
  { label: "ยืนยันยอดภาษี", done: ["filed", "paid", "closed"] },
  { label: "ชำระภาษี", done: ["paid", "closed"] },
  { label: "รับรายงาน", done: ["closed"] },
];

/** กำหนดยื่นของงวด รวมแบบที่ครบกำหนดวันเดียวกันไว้ด้วยกัน */
export function deadlinesFor(rules: DeadlineRule[], year: number, month: number) {
  const map = new Map<string, { date: string; forms: string[]; paper: boolean }>();
  for (const r of rules) {
    for (const efiling of [true, false]) {
      const date = dueDate(r, year, month, efiling);
      const key = `${date}-${efiling}`;
      const cur = map.get(key) ?? { date, forms: [], paper: !efiling };
      cur.forms.push(r.label);
      map.set(key, cur);
    }
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date) || Number(a.paper) - Number(b.paper));
}
