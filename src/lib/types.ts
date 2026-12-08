export type Role = "owner" | "manager" | "accountant" | "clerk" | "client";
export type PeriodStatus =
  | "waiting_docs"
  | "docs_incomplete"
  | "docs_complete"
  | "bookkeeping"
  | "in_review"
  | "awaiting_client"
  | "filed"
  | "paid"
  | "closed";
export type DocCategory =
  | "sales_invoice"
  | "purchase_invoice"
  | "expense_receipt"
  | "bank_statement"
  | "payroll"
  | "wht_cert"
  | "tax_receipt"
  | "monthly_report"
  | "financial_statement"
  | "other";
export type DocStatus = "new" | "accepted" | "rejected";
export type DocSource = "line" | "email" | "upload" | "walk_in" | "office";
export type TaxForm = "PND1" | "PND3" | "PND53" | "PP30" | "SSO";
export type AnnualStage = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "done";
export type Channel = "line" | "email" | "internal";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  role: Role;
  client_id: string | null;
  /** รูปโปรไฟล์ (path ใน public/ หรือ URL) */
  avatar_url?: string | null;
}

export interface Client {
  id: string;
  code: string;
  name: string;
  tax_id: string | null;
  business_type: string | null;
  vat_registered: boolean;
  employee_count: number;
  fiscal_year_end_month: number;
  package: string;
  monthly_fee: number;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  line_user_id: string | null;
  line_link_code: string | null;
  accountant_id: string | null;
  created_at: string;
}

export interface Period {
  id: string;
  client_id: string;
  year: number;
  month: number;
  status: PeriodStatus;
  prepared_by: string | null;
  reviewed_by: string | null;
  review_note: string | null;
  client_confirmed_at: string | null;
  client_question: string | null;
  filed_at: string | null;
  paid_at: string | null;
  reports_sent_at: string | null;
  closed_at: string | null;
  created_at: string;
}

export interface ChecklistItem {
  id: string;
  period_id: string;
  label: string;
  category: DocCategory;
  received: boolean;
  sort: number;
}

export interface Doc {
  id: string;
  client_id: string;
  period_id: string | null;
  category: DocCategory;
  status: DocStatus;
  source: DocSource;
  file_name: string;
  file_path: string | null;
  note: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export interface TaxItem {
  id: string;
  period_id: string;
  form: TaxForm;
  amount: number;
  due_date: string;
}

export interface Annual {
  id: string;
  client_id: string;
  fiscal_year: number;
  stage: AnnualStage;
  agm_date: string | null;
  cit_amount: number | null;
  auditor: string | null;
  updated_at: string;
}

export interface Notification {
  id: string;
  client_id: string | null;
  period_id: string | null;
  channel: Channel;
  event: string;
  title: string;
  body: string | null;
  status: "queued" | "sent" | "failed" | "skipped";
  error: string | null;
  created_at: string;
}

export interface DeadlineRule {
  form: TaxForm;
  label: string;
  paper_day: number;
  efiling_day: number;
  note: string | null;
}

export type PeriodWithClient = Period & { client: Client };
export interface PeriodDetail extends PeriodWithClient {
  checklist: ChecklistItem[];
  docs: Doc[];
  taxes: TaxItem[];
  notifications: Notification[];
}

/* ─────────────── ป้ายภาษาไทย ─────────────── */

export const ROLE_LABEL: Record<Role, string> = {
  owner: "เจ้าของ",
  manager: "หัวหน้า",
  accountant: "นักบัญชี",
  clerk: "ธุรการ",
  client: "ลูกค้า",
};
export const STAFF_ROLES: Role[] = ["owner", "manager", "accountant", "clerk"];
export const isStaff = (r: Role) => r !== "client";

export const STATUS_ORDER: PeriodStatus[] = [
  "waiting_docs",
  "docs_incomplete",
  "docs_complete",
  "bookkeeping",
  "in_review",
  "awaiting_client",
  "filed",
  "paid",
  "closed",
];
export const STATUS_LABEL: Record<PeriodStatus, string> = {
  waiting_docs: "รอเอกสาร",
  docs_incomplete: "เอกสารไม่ครบ",
  docs_complete: "เอกสารครบ",
  bookkeeping: "กำลังบันทึก",
  in_review: "รอหัวหน้าตรวจ",
  awaiting_client: "รอลูกค้ายืนยัน",
  filed: "ยื่นแล้ว · รอชำระ",
  paid: "ชำระแล้ว",
  closed: "ปิดงวด",
};
/** สีป้ายสถานะ */
export const STATUS_TONE: Record<PeriodStatus, string> = {
  waiting_docs: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  docs_incomplete: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  docs_complete: "bg-brand-50 text-brand-700 ring-1 ring-brand-200",
  bookkeeping: "bg-brand-50 text-brand-700 ring-1 ring-brand-200",
  in_review: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  awaiting_client: "bg-brand-100 text-brand-800 ring-1 ring-brand-300",
  filed: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  closed: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

export const DOC_LABEL: Record<DocCategory, string> = {
  sales_invoice: "ใบกำกับภาษีขาย",
  purchase_invoice: "ใบกำกับภาษีซื้อ",
  expense_receipt: "ใบเสร็จค่าใช้จ่าย",
  bank_statement: "Statement ธนาคาร",
  payroll: "เงินเดือน",
  wht_cert: "หนังสือรับรอง 50 ทวิ",
  tax_receipt: "ใบเสร็จภาษี",
  monthly_report: "รายงานประจำเดือน",
  financial_statement: "งบการเงิน",
  other: "อื่น ๆ",
};
export const INCOMING_CATS: DocCategory[] = [
  "sales_invoice",
  "purchase_invoice",
  "expense_receipt",
  "bank_statement",
  "payroll",
  "wht_cert",
  "other",
];
export const OUTGOING_CATS: DocCategory[] = ["tax_receipt", "monthly_report", "financial_statement"];

export const SOURCE_LABEL: Record<DocSource, string> = {
  line: "LINE",
  email: "อีเมล",
  upload: "อัปโหลด",
  walk_in: "ส่งที่สำนักงาน",
  office: "สำนักงาน",
};

export const FORM_LABEL: Record<TaxForm, string> = {
  PND1: "ภ.ง.ด.1",
  PND3: "ภ.ง.ด.3",
  PND53: "ภ.ง.ด.53",
  PP30: "ภ.พ.30",
  SSO: "สปส.1-10",
};

export const ANNUAL_STAGES: { key: AnnualStage; label: string; short: string }[] = [
  { key: "A", label: "ปิดบัญชีสิ้นปี", short: "ปิดบัญชี" },
  { key: "B", label: "ร่างงบการเงิน", short: "ร่างงบ" },
  { key: "C", label: "ผู้สอบบัญชีตรวจ", short: "CPA ตรวจ" },
  { key: "D", label: "คำนวณ ภ.ง.ด.50", short: "ภ.ง.ด.50" },
  { key: "E", label: "ลูกค้าอนุมัติ + ประชุมผู้ถือหุ้น", short: "อนุมัติ/AGM" },
  { key: "F", label: "ยื่นงบ DBD + ภ.ง.ด.50", short: "ยื่น" },
  { key: "G", label: "ส่งมอบงบให้ลูกค้า", short: "ส่งมอบ" },
  { key: "done", label: "เสร็จสิ้น", short: "เสร็จ" },
];
