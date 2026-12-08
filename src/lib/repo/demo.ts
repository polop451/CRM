/* โหมดเดโม: ข้อมูลตัวอย่างในหน่วยความจำ (หายเมื่อรีสตาร์ทเซิร์ฟเวอร์) */
import type {
  Annual,
  ChecklistItem,
  Client,
  DeadlineRule,
  Doc,
  Notification,
  Period,
  PeriodStatus,
  Profile,
  TaxItem,
} from "@/lib/types";
import { checklistFor, taxesFor } from "@/lib/workflow";
import { currentWorkPeriod } from "@/lib/format";
import type { Repo } from "./types";

interface Store {
  profiles: Profile[];
  clients: Client[];
  periods: Period[];
  checklist: ChecklistItem[];
  docs: Doc[];
  taxes: TaxItem[];
  annual: Annual[];
  notifications: Notification[];
  rules: DeadlineRule[];
}

const uid = () => crypto.randomUUID();
const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();

export const DEMO_USERS: Profile[] = [
  { id: "u-owner", full_name: "รวีภัทร์ กลางสาทร", email: "owner@rvp.demo", role: "owner", client_id: null, avatar_url: "/brand/team/ravipat.png" },
  { id: "u-manager", full_name: "หัวหน้าทีมบัญชี", email: "manager@rvp.demo", role: "manager", client_id: null, avatar_url: "/brand/team/member-1.jpg" },
  { id: "u-acc1", full_name: "นักบัญชีอาวุโส", email: "acc1@rvp.demo", role: "accountant", client_id: null, avatar_url: "/brand/team/member-2.jpg" },
  { id: "u-acc2", full_name: "นักบัญชีภาษี", email: "acc2@rvp.demo", role: "accountant", client_id: null, avatar_url: "/brand/team/member-6.jpg" },
  { id: "u-clerk", full_name: "ฝ่ายรับเอกสาร", email: "clerk@rvp.demo", role: "clerk", client_id: null, avatar_url: "/brand/team/member-3.jpg" },
  { id: "u-client", full_name: "มานพ หวานใจ", email: "manop@baankanom.demo", role: "client", client_id: "c1" },
];

const RULES: DeadlineRule[] = [
  { form: "PND1", label: "ภ.ง.ด.1", paper_day: 7, efiling_day: 15, note: "ภาษีหัก ณ ที่จ่าย เงินเดือน" },
  { form: "PND3", label: "ภ.ง.ด.3", paper_day: 7, efiling_day: 15, note: "หัก ณ ที่จ่าย บุคคลธรรมดา" },
  { form: "PND53", label: "ภ.ง.ด.53", paper_day: 7, efiling_day: 15, note: "หัก ณ ที่จ่าย นิติบุคคล" },
  { form: "PP30", label: "ภ.พ.30", paper_day: 15, efiling_day: 23, note: "ภาษีมูลค่าเพิ่ม" },
  { form: "SSO", label: "สปส.1-10", paper_day: 15, efiling_day: 15, note: "เงินสมทบประกันสังคม" },
];

function seed(): Store {
  const mk = (
    id: string, code: string, name: string, business_type: string, vat: boolean, emp: number, fee: number,
    contact: string, fye: number, acc: string, line: boolean,
  ): Client => ({
    id, code, name, business_type, vat_registered: vat, employee_count: emp, monthly_fee: fee,
    tax_id: "0105" + code.slice(-3).padStart(9, "5"), fiscal_year_end_month: fye,
    package: fee >= 5500 ? "พรีเมียม" : fee >= 4000 ? "มาตรฐาน" : "เริ่มต้น",
    contact_name: contact, contact_email: `${id}@example.com`, contact_phone: "081-555-0" + code.slice(-3),
    line_user_id: line ? "U" + id.padEnd(32, "0") : null, line_link_code: "LK" + code.slice(-3) + "Q",
    accountant_id: acc, created_at: ago(400),
  });
  const clients = [
    mk("c1", "RVP-001", "บริษัท บ้านขนมหวาน จำกัด", "ร้านเบเกอรี่", true, 6, 4500, "มานพ หวานใจ", 12, "u-acc1", true),
    mk("c2", "RVP-002", "บริษัท สยามคลีน เซอร์วิส จำกัด", "บริการทำความสะอาด", true, 18, 6500, "อรุณี ใสสะอาด", 8, "u-acc1", true),
    mk("c3", "RVP-003", "ห้างหุ้นส่วนจำกัด ช่างดีการไฟฟ้า", "รับเหมางานไฟฟ้า", true, 4, 3500, "สมชาย ช่างดี", 12, "u-acc2", true),
    mk("c4", "RVP-004", "บริษัท ใบชา ดีไซน์ สตูดิโอ จำกัด", "ออกแบบกราฟิก", false, 2, 2500, "ใบชา นวลจันทร์", 12, "u-acc2", false),
    mk("c5", "RVP-005", "บริษัท เกษตรรุ่งเรือง เทรดดิ้ง จำกัด", "ค้าส่งปุ๋ยและเมล็ดพันธุ์", true, 9, 5500, "ประยุทธ ไร่ทอง", 6, "u-acc1", true),
    mk("c6", "RVP-006", "บริษัท มูนไลท์ โฮสเทล จำกัด", "ที่พักรายวัน", true, 7, 5000, "จันทร์เพ็ญ แสงนวล", 9, "u-acc2", true),
    mk("c7", "RVP-007", "บริษัท โค้ดแมว ซอฟต์แวร์ จำกัด", "พัฒนาซอฟต์แวร์", true, 12, 6000, "ภูมิ แมวเหมียว", 9, "u-acc1", true),
    mk("c8", "RVP-008", "ห้างหุ้นส่วนจำกัด ครัวคุณยาย", "ร้านอาหาร", false, 5, 3000, "บุญมี อิ่มอร่อย", 12, "u-acc2", false),
  ];

  const s: Store = { profiles: [...DEMO_USERS], clients, periods: [], checklist: [], docs: [], taxes: [], annual: [], notifications: [], rules: RULES.map((r) => ({ ...r })) };
  const cur = currentWorkPeriod();
  const prev = cur.month === 1 ? { year: cur.year - 1, month: 12 } : { year: cur.year, month: cur.month - 1 };
  const nowStatus: Record<string, PeriodStatus> = {
    c1: "awaiting_client", c2: "in_review", c3: "docs_incomplete", c4: "waiting_docs",
    c5: "bookkeeping", c6: "filed", c7: "paid", c8: "docs_complete",
  };
  const after = (st: PeriodStatus, ref: PeriodStatus) =>
    ["waiting_docs", "docs_incomplete", "docs_complete", "bookkeeping", "in_review", "awaiting_client", "filed", "paid", "closed"].indexOf(st) >=
    ["waiting_docs", "docs_incomplete", "docs_complete", "bookkeeping", "in_review", "awaiting_client", "filed", "paid", "closed"].indexOf(ref);

  clients.forEach((c, ci) => {
    for (const [p, st] of [[prev, "closed"], [cur, nowStatus[c.id]]] as const) {
      const id = `p-${c.id}-${p.year}-${p.month}`;
      const isCur = p === cur;
      s.periods.push({
        id, client_id: c.id, year: p.year, month: p.month, status: st,
        prepared_by: after(st, "bookkeeping") ? c.accountant_id : null,
        reviewed_by: after(st, "awaiting_client") ? "u-manager" : null,
        review_note: null,
        client_confirmed_at: after(st, "filed") ? ago(isCur ? 2 : 30) : null,
        client_question: null,
        filed_at: after(st, "filed") ? ago(isCur ? 1 : 28) : null,
        paid_at: after(st, "paid") ? ago(isCur ? 0 : 26, 3) : null,
        reports_sent_at: st === "closed" ? ago(isCur ? 0 : 24) : null,
        closed_at: st === "closed" ? ago(isCur ? 0 : 22) : null,
        created_at: ago(isCur ? 6 : 36),
      });
      checklistFor(c).forEach((it, i) => {
        const received = st === "waiting_docs" ? i < 1 : st === "docs_incomplete" ? i % 3 !== 2 : true;
        s.checklist.push({ id: uid(), period_id: id, received, ...it });
      });
      taxesFor(c, RULES, p.year, p.month).forEach((t, i) => {
        const base = [3200, 1850, 4600, 12800, 2700][["PND1", "PND3", "PND53", "PP30", "SSO"].indexOf(t.form)];
        const amount = after(st, "bookkeeping") && st !== "bookkeeping" ? Math.round(base * (0.6 + ((ci * 7 + i * 3) % 9) / 10)) : 0;
        s.taxes.push({ id: uid(), period_id: id, ...t, amount });
      });
      if (isCur && after(st, "docs_complete")) {
        ["sales_invoice", "purchase_invoice", "bank_statement"].forEach((cat, i) =>
          s.docs.push({ id: uid(), client_id: c.id, period_id: id, category: cat as Doc["category"], status: "accepted",
            source: (["line", "upload", "email"] as const)[i], file_name: `${cat}-${p.month}.pdf`, file_path: null, note: null, uploaded_by: null, created_at: ago(5, i) }));
      }
    }
  });

  // เอกสารเข้าใหม่ รอคัดแยก
  const inbox: [string, string, Doc["source"], number][] = [
    ["c3", "IMG_2041.jpg", "line", 3], ["c3", "ใบเสร็จค่าน้ำมัน.jpg", "line", 5], ["c4", "statement-kbank.pdf", "email", 20],
    ["c4", "invoice-0112.pdf", "upload", 26], ["c5", "ภาษีซื้อ-ปุ๋ยตรามงกุฎ.pdf", "email", 30], ["c8", "บิลตลาด.jpg", "line", 40],
  ];
  inbox.forEach(([cid, name, source, mins]) =>
    s.docs.push({ id: uid(), client_id: cid, period_id: `p-${cid}-${cur.year}-${cur.month}`, category: "other", status: "new", source,
      file_name: name, file_path: null, note: null, uploaded_by: null, created_at: new Date(Date.now() - mins * 60000 * 12).toISOString() }));

  // ปิดงบรายปี
  const fy = cur.year;
  const stage: Record<string, Annual["stage"]> = { c1: "A", c2: "E", c3: "A", c4: "A", c5: "done", c6: "C", c7: "D", c8: "A" };
  clients.forEach((c) =>
    s.annual.push({ id: "a-" + c.id, client_id: c.id, fiscal_year: c.fiscal_year_end_month === 12 ? fy : fy, stage: stage[c.id],
      agm_date: c.id === "c2" ? `${fy}-12-20` : null, cit_amount: ["D", "E", "F", "G", "done"].includes(stage[c.id]) ? 48000 + c.monthly_fee * 9 : null,
      auditor: "สำนักงานสอบบัญชี ตัวอย่าง", updated_at: ago(3) }));

  // ประวัติการแจ้งเตือน
  const log: [string, Notification["channel"], string, string, number][] = [
    ["c1", "line", "tax_summary", "สรุปยอดภาษีงวด พร้อมปุ่มยืนยัน", 0.2],
    ["c1", "email", "tax_summary", "PDF สรุปภาษีประจำงวด", 0.2],
    ["c3", "line", "docs_missing", "แจ้งเอกสารที่ยังขาด 2 รายการ", 1],
    ["c6", "line", "payment", "QR ชำระภาษี + วันหมดเขต", 1.2],
    ["c4", "line", "docs_request", "Checklist เอกสารประจำเดือน", 6],
    ["c4", "email", "docs_request", "Checklist เอกสารประจำเดือน", 6],
  ];
  log.forEach(([cid, channel, event, title, d]) =>
    s.notifications.push({ id: uid(), client_id: cid, period_id: `p-${cid}-${cur.year}-${cur.month}`, channel, event, title, body: null,
      status: cid === "c4" && channel === "line" ? "skipped" : "sent", error: cid === "c4" && channel === "line" ? "ลูกค้ายังไม่ได้ผูก LINE" : null,
      created_at: ago(d) }));
  return s;
}

/** เปลี่ยนเลขเมื่อแก้ข้อมูลตัวอย่าง เพื่อให้ dev server สร้างข้อมูลใหม่ */
const SEED_VERSION = 2;
const g = globalThis as unknown as { __rvpDemo?: Store; __rvpDemoV?: number };
const db = () => {
  if (!g.__rvpDemo || g.__rvpDemoV !== SEED_VERSION) { g.__rvpDemo = seed(); g.__rvpDemoV = SEED_VERSION; }
  return g.__rvpDemo;
};
const clientOf = (id: string) => db().clients.find((c) => c.id === id)!;
const brief = (c: Client) => ({ id: c.id, code: c.code, name: c.name });

export const demoRepo: Repo = {
  async listProfiles() { return db().profiles; },
  async updateProfile(id, patch) { Object.assign(db().profiles.find((p) => p.id === id) ?? {}, patch); },

  async listClients() { return [...db().clients].sort((a, b) => a.code.localeCompare(b.code)); },
  async getClient(id) { return db().clients.find((c) => c.id === id) ?? null; },
  async findClientByLine(u) { return db().clients.find((c) => c.line_user_id === u) ?? null; },
  async findClientByLinkCode(code) { return db().clients.find((c) => c.line_link_code === code.toUpperCase()) ?? null; },
  async createClient(input) {
    const n = db().clients.length + 1;
    const c: Client = {
      id: uid(), code: input.code || `RVP-${String(n).padStart(3, "0")}`, name: input.name ?? "", tax_id: input.tax_id ?? null,
      business_type: input.business_type ?? null, vat_registered: input.vat_registered ?? true, employee_count: input.employee_count ?? 0,
      fiscal_year_end_month: input.fiscal_year_end_month ?? 12, package: input.package ?? "มาตรฐาน", monthly_fee: input.monthly_fee ?? 0,
      contact_name: input.contact_name ?? null, contact_email: input.contact_email ?? null, contact_phone: input.contact_phone ?? null,
      line_user_id: null, line_link_code: Math.random().toString(36).slice(2, 8).toUpperCase(), accountant_id: input.accountant_id ?? null,
      created_at: new Date().toISOString(),
    };
    db().clients.push(c);
    return c;
  },
  async updateClient(id, patch) { Object.assign(clientOf(id), patch); },

  async listPeriods(f) {
    return db().periods
      .filter((p) => (!f.year || p.year === f.year) && (!f.month || p.month === f.month) && (!f.clientId || p.client_id === f.clientId))
      .sort((a, b) => b.year * 13 + b.month - (a.year * 13 + a.month))
      .map((p) => ({ ...p, client: clientOf(p.client_id) }));
  },
  async getPeriodDetail(id) {
    const p = db().periods.find((x) => x.id === id);
    if (!p) return null;
    return {
      ...p, client: clientOf(p.client_id),
      checklist: db().checklist.filter((c) => c.period_id === id).sort((a, b) => a.sort - b.sort),
      docs: db().docs.filter((d) => d.period_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
      taxes: db().taxes.filter((t) => t.period_id === id),
      notifications: db().notifications.filter((n) => n.period_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    };
  },
  async updatePeriod(id, patch) { Object.assign(db().periods.find((p) => p.id === id)!, patch); },
  async openPeriod(client, year, month, rules) {
    const found = db().periods.find((p) => p.client_id === client.id && p.year === year && p.month === month);
    if (found) return { period: found, created: false };
    const period: Period = {
      id: `p-${client.id}-${year}-${month}`, client_id: client.id, year, month, status: "waiting_docs", prepared_by: null, reviewed_by: null,
      review_note: null, client_confirmed_at: null, client_question: null, filed_at: null, paid_at: null, reports_sent_at: null, closed_at: null,
      created_at: new Date().toISOString(),
    };
    db().periods.push(period);
    checklistFor(client).forEach((it) => db().checklist.push({ id: uid(), period_id: period.id, received: false, ...it }));
    taxesFor(client, rules, year, month).forEach((t) => db().taxes.push({ id: uid(), period_id: period.id, ...t }));
    return { period, created: true };
  },
  async setChecklist(itemId, received) { Object.assign(db().checklist.find((c) => c.id === itemId)!, { received }); },
  async setTaxAmount(id, amount) { Object.assign(db().taxes.find((t) => t.id === id)!, { amount }); },

  async listDocs(f) {
    return db().docs
      .filter((d) => (!f.status || d.status === f.status) && (!f.clientId || d.client_id === f.clientId) && (!f.periodId || d.period_id === f.periodId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((d) => ({ ...d, client: brief(clientOf(d.client_id)) }));
  },
  async getDoc(id) { return db().docs.find((d) => d.id === id) ?? null; },
  async addDoc(d) {
    const doc: Doc = { id: uid(), period_id: null, category: "other", status: "new", source: "upload", file_path: null, note: null,
      uploaded_by: null, created_at: new Date().toISOString(), ...d };
    db().docs.push(doc);
    return doc;
  },
  async updateDoc(id, patch) { Object.assign(db().docs.find((d) => d.id === id)!, patch); },

  async listAnnual() { return db().annual.map((a) => ({ ...a, client: clientOf(a.client_id) })).sort((a, b) => a.client.code.localeCompare(b.client.code)); },
  async updateAnnual(id, patch) { Object.assign(db().annual.find((a) => a.id === id)!, patch, { updated_at: new Date().toISOString() }); },
  async ensureAnnual(clientId, fiscalYear) {
    if (db().annual.some((a) => a.client_id === clientId && a.fiscal_year === fiscalYear)) return false;
    db().annual.push({ id: uid(), client_id: clientId, fiscal_year: fiscalYear, stage: "A", agm_date: null, cit_amount: null, auditor: null, updated_at: new Date().toISOString() });
    return true;
  },

  async listNotifications(f) {
    return db().notifications
      .filter((n) => (!f.clientId || n.client_id === f.clientId) && (!f.periodId || n.period_id === f.periodId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, f.limit ?? 200)
      .map((n) => ({ ...n, client: n.client_id ? brief(clientOf(n.client_id)) : null }));
  },
  async addNotification(n) { db().notifications.push({ id: uid(), created_at: new Date().toISOString(), ...n }); },

  async listRules() { return db().rules; },
  async updateRule(form, patch) { Object.assign(db().rules.find((r) => r.form === form)!, patch); },
};
