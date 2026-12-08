"use server";
import { revalidatePath } from "next/cache";
import { IS_DEMO, SITE_URL } from "@/lib/env";
import { notify, taxSummaryFlex, taxSummaryText } from "@/lib/notify";
import { getRepo, getSession, type Session } from "@/lib/session";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { ACTIONS, type ActionKey } from "@/lib/workflow";
import type { AnnualStage, Client, DocCategory, DocStatus, Role, TaxForm } from "@/lib/types";
import { ANNUAL_STAGES, FORM_LABEL, INCOMING_CATS, OUTGOING_CATS, STAFF_ROLES } from "@/lib/types";
import { fmtDate, monthName, money } from "@/lib/format";

export type Result = { ok: boolean; message?: string };
const ok = (message?: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });

async function staff(roles?: Role[]): Promise<Session> {
  const s = await getSession();
  if (!s || s.role === "client") throw new Error("ไม่มีสิทธิ์");
  if (roles && !roles.includes(s.role)) throw new Error("บทบาทของคุณทำขั้นนี้ไม่ได้");
  return s;
}
const wrap = async (fn: () => Promise<Result>): Promise<Result> => {
  try {
    return await fn();
  } catch (e) {
    return fail((e as Error).message);
  }
};
const refresh = (...paths: string[]) => paths.forEach((p) => revalidatePath(p));

/* ─────────────── ขั้นตอนงานรายเดือน ─────────────── */

export async function runAction(periodId: string, key: ActionKey, note?: string): Promise<Result> {
  return wrap(async () => {
    const repo = await getRepo();
    const p = await repo.getPeriodDetail(periodId);
    if (!p) return fail("ไม่พบงวดงาน");
    const act = ACTIONS[p.status].find((a) => a.key === key);
    if (!act) return fail("ขั้นนี้ทำไม่ได้ในสถานะปัจจุบัน");
    const s = await staff(act.roles);
    const now = new Date().toISOString();
    const label = monthName(p.year, p.month, "long");
    const missing = p.checklist.filter((c) => !c.received).map((c) => `• ${c.label}`);
    const total = p.taxes.reduce((a, t) => a + Number(t.amount), 0);

    switch (key) {
      case "docs_ok":
        if (missing.length) return fail(`ยังขาดเอกสาร ${missing.length} รายการใน Checklist`);
        break;
      case "mark_incomplete":
      case "remind_docs":
        if (!missing.length) return fail("Checklist ครบทุกข้อแล้ว");
        await notify(repo, {
          client: p.client, periodId, event: "docs_missing", title: `เอกสารงวด ${label} ยังขาด ${missing.length} รายการ`,
          text: `${missing.join("\n")}\n\nส่งรูปหรือไฟล์ในแชตนี้ได้เลย หรืออัปโหลดที่ ${SITE_URL}/portal/documents`,
        });
        break;
      case "start":
        await repo.updatePeriod(periodId, { prepared_by: s.id });
        break;
      case "submit_review":
        if (p.taxes.some((t) => Number(t.amount) < 0)) return fail("ยอดภาษีติดลบไม่ได้");
        if (!p.prepared_by) await repo.updatePeriod(periodId, { prepared_by: s.id });
        break;
      case "approve":
        if (p.prepared_by === s.id) return fail("ผู้ตรวจต้องไม่ใช่คนเดียวกับผู้ทำ (Maker-Checker)");
        await repo.updatePeriod(periodId, { reviewed_by: s.id, review_note: null });
        await notify(repo, {
          client: p.client, periodId, event: "tax_summary", title: `ยอดภาษีงวด ${label} รวม ${money(total)}`,
          text: taxSummaryText(p.year, p.month, p.taxes), email: true, lineMessages: taxSummaryFlex(periodId, p.year, p.month, p.taxes),
        });
        break;
      case "reject":
        if (!note?.trim()) return fail("กรุณาระบุสิ่งที่ต้องแก้");
        await repo.updatePeriod(periodId, { review_note: note.trim() });
        break;
      case "client_confirm_manual":
        await repo.updatePeriod(periodId, { client_confirmed_at: now, client_question: null });
        break;
      case "file":
        if (!p.client_confirmed_at) return fail("ลูกค้ายังไม่ได้ยืนยันยอด กดปุ่ม \"ลูกค้ายืนยันทางโทรศัพท์\" ถ้ายืนยันช่องทางอื่นแล้ว");
        await repo.updatePeriod(periodId, { filed_at: now });
        await notify(repo, {
          client: p.client, periodId, event: "payment", title: `ยื่นแบบงวด ${label} แล้ว กรุณาชำระภาษี`,
          text: p.taxes.filter((t) => t.amount > 0).map((t) => `• ${FORM_LABEL[t.form]} ${money(t.amount)} ภายใน ${fmtDate(t.due_date)}`).join("\n") +
            `\n\nดู QR / ใบแจ้งชำระได้ที่ ${SITE_URL}/portal`,
          email: true,
        });
        break;
      case "remind_pay": {
        const next = p.taxes.filter((t) => t.amount > 0).sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
        await notify(repo, {
          client: p.client, periodId, event: "payment_reminder", title: "เตือนชำระภาษี",
          text: next ? `${FORM_LABEL[next.form]} ${money(next.amount)} ครบกำหนด ${fmtDate(next.due_date)}` : "กรุณาชำระภาษีตามใบแจ้ง",
        });
        break;
      }
      case "paid":
        await repo.updatePeriod(periodId, { paid_at: now });
        break;
      case "send_reports":
        await repo.updatePeriod(periodId, { reports_sent_at: now });
        await notify(repo, {
          client: p.client, periodId, event: "reports", title: `หลักฐานการยื่นและรายงานงวด ${label}`,
          text: `ส่งใบเสร็จภาษี แบบที่ยื่น และรายงานประจำเดือนแล้ว ดาวน์โหลดได้ที่ ${SITE_URL}/portal/reports`, email: true,
        });
        break;
      case "close":
        if (!p.reports_sent_at) return fail("ส่งหลักฐานและรายงานให้ลูกค้าก่อนปิดงวด");
        await repo.updatePeriod(periodId, { closed_at: now });
        await notify(repo, {
          client: p.client, periodId, event: "invoice", title: `ใบแจ้งหนี้ค่าทำบัญชีงวด ${label}`,
          text: `ค่าบริการ ${money(p.client.monthly_fee)} รายละเอียดอยู่ในอีเมล`, email: true,
        });
        break;
    }
    if (act.to) await repo.updatePeriod(periodId, { status: act.to });
    refresh(`/work/${periodId}`, "/work", "/dashboard");
    return ok(`${act.label} เรียบร้อย`);
  });
}

export async function toggleChecklist(itemId: string, periodId: string, received: boolean): Promise<Result> {
  return wrap(async () => {
    await staff();
    await (await getRepo()).setChecklist(itemId, received);
    refresh(`/work/${periodId}`);
    return ok();
  });
}

export async function saveTaxes(periodId: string, form: FormData): Promise<Result> {
  return wrap(async () => {
    await staff(["owner", "manager", "accountant"]);
    const repo = await getRepo();
    for (const [k, v] of form.entries()) {
      if (!k.startsWith("tax:")) continue;
      const n = Number(String(v).replace(/,/g, ""));
      if (!Number.isFinite(n) || n < 0) return fail("ยอดภาษีต้องเป็นตัวเลขไม่ติดลบ");
      await repo.setTaxAmount(k.slice(4), n);
    }
    refresh(`/work/${periodId}`);
    return ok("บันทึกยอดภาษีแล้ว");
  });
}

/* ─────────────── เอกสาร ─────────────── */

export async function classifyDoc(docId: string, category: DocCategory, status: DocStatus, note?: string): Promise<Result> {
  return wrap(async () => {
    await staff();
    const repo = await getRepo();
    const doc = await repo.getDoc(docId);
    if (!doc) return fail("ไม่พบเอกสาร");
    await repo.updateDoc(docId, { category, status, note: note ?? doc.note });
    if (status === "rejected") {
      const client = await repo.getClient(doc.client_id);
      if (client)
        await notify(repo, {
          client, periodId: doc.period_id, event: "doc_rejected", title: "ขอเอกสารใหม่ 1 รายการ",
          text: `ไฟล์ "${doc.file_name}" ${note?.trim() || "ไม่ชัดหรือไม่ถูกต้อง"} รบกวนส่งใหม่อีกครั้ง`,
        });
    }
    if (status === "accepted" && doc.period_id && INCOMING_CATS.includes(category) && category !== "other") {
      const p = await repo.getPeriodDetail(doc.period_id);
      const item = p?.checklist.find((c) => c.category === category && !c.received);
      if (item) await repo.setChecklist(item.id, true);
    }
    refresh("/inbox", "/dashboard", doc.period_id ? `/work/${doc.period_id}` : "/work");
    return ok(status === "accepted" ? "รับเอกสารแล้ว" : status === "rejected" ? "แจ้งลูกค้าขอเอกสารใหม่แล้ว" : "บันทึกแล้ว");
  });
}

export async function uploadDocs(form: FormData): Promise<Result> {
  return wrap(async () => {
    const s = await getSession();
    if (!s) return fail("กรุณาเข้าสู่ระบบ");
    const repo = await getRepo();
    const clientId = s.role === "client" ? s.clientId! : String(form.get("client_id"));
    const periodId = String(form.get("period_id") || "") || null;
    const category = String(form.get("category") || "other") as DocCategory;
    const allowed = s.role === "client" ? INCOMING_CATS : [...INCOMING_CATS, ...OUTGOING_CATS];
    if (!allowed.includes(category)) return fail("ประเภทเอกสารไม่ถูกต้อง");
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return fail("เลือกไฟล์อย่างน้อย 1 ไฟล์");
    if (files.some((f) => f.size > 15 * 1024 * 1024)) return fail("ไฟล์ละไม่เกิน 15 MB");

    const sb = IS_DEMO ? null : await supabaseServer();
    for (const f of files) {
      let file_path: string | null = null;
      if (sb) {
        file_path = `${clientId}/${periodId ?? "general"}/${crypto.randomUUID()}-${f.name.replace(/[^\w.\-ก-๙]/g, "_")}`;
        const { error } = await sb.storage.from("documents").upload(file_path, f, { contentType: f.type });
        if (error) return fail(`อัปโหลดไม่สำเร็จ: ${error.message}`);
      }
      const isOutgoing = OUTGOING_CATS.includes(category);
      await repo.addDoc({
        client_id: clientId, period_id: periodId, category, file_name: f.name, file_path,
        status: s.role === "client" ? "new" : isOutgoing ? "accepted" : "new",
        source: s.role === "client" ? "upload" : "office", uploaded_by: IS_DEMO ? null : s.id,
      });
    }
    refresh("/inbox", "/portal", "/portal/documents", "/portal/reports", periodId ? `/work/${periodId}` : "/work");
    return ok(`อัปโหลด ${files.length} ไฟล์แล้ว`);
  });
}

/* ─────────────── เปิดงวดใหม่ ─────────────── */

export async function openMonth(year: number, month: number): Promise<Result> {
  return wrap(async () => {
    await staff(["owner", "manager", "accountant", "clerk"]);
    const repo = await getRepo();
    const [clients, rules] = await Promise.all([repo.listClients(), repo.listRules()]);
    let created = 0;
    for (const c of clients) {
      const r = await repo.openPeriod(c, year, month, rules);
      if (r.created) {
        created++;
        await sendDocsRequest(c, r.period.id, year, month);
      }
    }
    refresh("/work", "/dashboard");
    return ok(created ? `เปิดงวด ${monthName(year, month)} ให้ลูกค้า ${created} ราย และส่ง Checklist แล้ว` : "ทุกลูกค้ามีงวดนี้อยู่แล้ว");
  });
}

export async function sendDocsRequest(client: Client, periodId: string, year: number, month: number) {
  const repo = await getRepo();
  const p = await repo.getPeriodDetail(periodId);
  await notify(repo, {
    client, periodId, event: "docs_request", title: `ขอเอกสารงวด ${monthName(year, month, "long")}`,
    text: `${p?.checklist.map((c) => `• ${c.label}`).join("\n")}\n\nกรุณาส่งภายในวันที่ 5 ส่งรูปในแชตนี้ได้เลย หรืออัปโหลดที่ ${SITE_URL}/portal/documents`,
    email: true,
  });
}

/* ─────────────── ลูกค้า ─────────────── */

function clientFromForm(form: FormData): Partial<Client> {
  const str = (k: string) => String(form.get(k) ?? "").trim() || null;
  return {
    name: str("name") ?? "", tax_id: str("tax_id"), business_type: str("business_type"),
    vat_registered: form.get("vat_registered") === "on", employee_count: Number(form.get("employee_count") || 0),
    fiscal_year_end_month: Number(form.get("fiscal_year_end_month") || 12), package: str("package") ?? "มาตรฐาน",
    monthly_fee: Number(form.get("monthly_fee") || 0), contact_name: str("contact_name"), contact_email: str("contact_email"),
    contact_phone: str("contact_phone"), accountant_id: str("accountant_id"),
  };
}

export async function saveClient(id: string | null, _: Result | null, form: FormData): Promise<Result> {
  return wrap(async () => {
    await staff(["owner", "manager", "accountant"]);
    const data = clientFromForm(form);
    if (!data.name) return fail("กรุณากรอกชื่อบริษัท");
    const repo = await getRepo();
    if (id) {
      await repo.updateClient(id, data);
      refresh(`/clients/${id}`, "/clients");
      return ok("บันทึกข้อมูลลูกค้าแล้ว");
    }
    const c = await repo.createClient(data);
    await repo.ensureAnnual(c.id, new Date().getFullYear());
    refresh("/clients");
    return ok(`เพิ่มลูกค้า ${c.code} แล้ว|${c.id}`);
  });
}

/* ─────────────── ปิดงบรายปี ─────────────── */

export async function moveAnnual(id: string, stage: AnnualStage): Promise<Result> {
  return wrap(async () => {
    await staff(["owner", "manager", "accountant"]);
    const repo = await getRepo();
    await repo.updateAnnual(id, { stage });
    const a = (await repo.listAnnual()).find((x) => x.id === id);
    if (a && (stage === "E" || stage === "G")) {
      await notify(repo, {
        client: a.client, event: stage === "E" ? "annual_approve" : "annual_delivered",
        title: stage === "E" ? `ร่างงบการเงินปี ${a.fiscal_year + 543} พร้อมให้อนุมัติ` : `ส่งมอบงบการเงินปี ${a.fiscal_year + 543} แล้ว`,
        text: stage === "E" ? "กรุณาตรวจร่างงบ และนัดประชุมผู้ถือหุ้นภายใน 4 เดือนหลังปิดรอบปีบัญชี" : "งบการเงินฉบับสมบูรณ์ หลักฐานการยื่น และใบเสร็จภาษี อยู่ในอีเมลและหน้าลูกค้า",
        email: true,
      });
    }
    refresh("/annual");
    return ok(`ย้ายไปขั้น "${ANNUAL_STAGES.find((x) => x.key === stage)?.label}" แล้ว`);
  });
}

export async function openAnnualYear(fy: number): Promise<Result> {
  return wrap(async () => {
    await staff(["owner", "manager"]);
    const repo = await getRepo();
    let n = 0;
    for (const c of await repo.listClients()) if (await repo.ensureAnnual(c.id, fy)) n++;
    refresh("/annual");
    return ok(n ? `สร้างงานปิดงบปี ${fy + 543} ให้ลูกค้า ${n} ราย` : "ทุกลูกค้ามีงานปีนี้แล้ว");
  });
}

/* ─────────────── Portal ลูกค้า ─────────────── */

export async function clientConfirm(periodId: string, question?: string): Promise<Result> {
  return wrap(async () => {
    const s = await getSession();
    if (!s || s.role !== "client") return fail("ไม่มีสิทธิ์");
    const repo = await getRepo();
    const p = await repo.getPeriodDetail(periodId);
    if (!p || p.client_id !== s.clientId || p.status !== "awaiting_client") return fail("งวดนี้ยืนยันไม่ได้แล้ว");
    const q = question?.trim() || null;
    if (IS_DEMO) await repo.updatePeriod(periodId, q ? { client_question: q } : { client_confirmed_at: new Date().toISOString(), client_question: null });
    else {
      const { error } = await (await supabaseServer()).rpc("client_confirm_period", { p_period: periodId, p_question: q });
      if (error) return fail(error.message);
    }
    await repo.addNotification({ client_id: p.client_id, period_id: periodId, channel: "internal", event: q ? "client_question" : "client_confirmed",
      title: q ? `ลูกค้ามีคำถาม: ${q}` : "ลูกค้ายืนยันยอดภาษีผ่านเว็บ", body: null, status: "sent", error: null });
    refresh("/portal", `/work/${periodId}`, "/work");
    return ok(q ? "ส่งคำถามถึงสำนักงานแล้ว" : "ยืนยันยอดเรียบร้อย ขอบคุณที่ยืนยัน");
  });
}

/* ─────────────── ตั้งค่า / ทีม ─────────────── */

export async function saveRule(form: TaxForm, _: Result | null, data: FormData): Promise<Result> {
  return wrap(async () => {
    await staff(["owner", "manager"]);
    const paper = Number(data.get("paper_day")), ef = Number(data.get("efiling_day"));
    if (![paper, ef].every((d) => Number.isInteger(d) && d >= 1 && d <= 28)) return fail("วันที่ต้องอยู่ระหว่าง 1–28");
    await (await getRepo()).updateRule(form, { paper_day: paper, efiling_day: ef });
    refresh("/settings", "/calendar");
    return ok(`บันทึก ${FORM_LABEL[form]} แล้ว`);
  });
}

export async function setRole(profileId: string, role: Role, clientId: string | null): Promise<Result> {
  return wrap(async () => {
    const s = await staff(["owner"]);
    if (profileId === s.id && role !== "owner") return fail("เปลี่ยนบทบาทของตัวเองไม่ได้");
    await (await getRepo()).updateProfile(profileId, { role, client_id: role === "client" ? clientId : null });
    refresh("/team");
    return ok("บันทึกบทบาทแล้ว");
  });
}

export async function inviteUser(_: Result | null, form: FormData): Promise<Result> {
  return wrap(async () => {
    await staff(["owner"]);
    const email = String(form.get("email") ?? "").trim();
    const full_name = String(form.get("full_name") ?? "").trim();
    const role = String(form.get("role")) as Role;
    const clientId = String(form.get("client_id") || "") || null;
    if (!email || !full_name) return fail("กรอกชื่อและอีเมล");
    if (role === "client" && !clientId) return fail("เลือกบริษัทของลูกค้า");
    if (![...STAFF_ROLES, "client"].includes(role)) return fail("บทบาทไม่ถูกต้อง");
    if (IS_DEMO) return fail("โหมดเดโม: เชื่อม Supabase ก่อนจึงเชิญผู้ใช้จริงได้");
    const admin = supabaseAdmin();
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { data: { full_name }, redirectTo: `${SITE_URL}/auth/callback` });
    if (error) return fail(error.message);
    // ตั้งบทบาทด้วย service role (trigger สร้าง profile เป็น client เสมอ)
    if (data.user) await admin.from("profiles").update({ role, client_id: role === "client" ? clientId : null }).eq("id", data.user.id);
    refresh("/team");
    return ok(`ส่งคำเชิญไปที่ ${email} แล้ว`);
  });
}
