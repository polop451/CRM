/* ส่งข้อความถึงลูกค้าผ่าน LINE Messaging API และ Email (Resend) พร้อมบันทึก Log ทุกครั้ง */
import { IS_DEMO, SITE_URL, COMPANY } from "./env";
import type { Client, TaxItem } from "./types";
import { FORM_LABEL } from "./types";
import { fmtDate, money, monthName } from "./format";
import type { Repo } from "./repo/types";

type LineMessage = Record<string, unknown>;

export interface Outgoing {
  client: Client;
  periodId?: string | null;
  event: string;
  title: string;
  /** ข้อความสั้นสำหรับ LINE (และใช้เป็นเนื้อ Email ถ้าไม่มี html) */
  text: string;
  line?: boolean;
  email?: boolean;
  lineMessages?: LineMessage[];
  emailHtml?: string;
}

export async function linePush(to: string, messages: LineMessage[]) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) throw new Error("ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN");
  const r = await fetch("https://api.line.me/v2/bot/message/push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to, messages }),
  });
  if (!r.ok) throw new Error(`LINE ${r.status}: ${await r.text()}`);
}

/** ตอบกลับข้อความที่ลูกค้าส่งมา (ไม่นับโควตา Push) */
export async function lineReply(replyToken: string, messages: LineMessage[]) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) return;
  await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ replyToken, messages }),
  });
}

export async function sendEmail(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("ยังไม่ได้ตั้งค่า RESEND_API_KEY");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? `${COMPANY} <onboarding@resend.dev>`, to, subject, html }),
  });
  if (!r.ok) throw new Error(`Email ${r.status}: ${await r.text()}`);
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function emailLayout(title: string, bodyText: string) {
  const body = escapeHtml(bodyText).replace(/\n/g, "<br>");
  return `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;background:#f8fafc;border-radius:16px">
  <h2 style="color:#0284c7;margin:0 0 12px">${escapeHtml(title)}</h2>
  <p style="color:#0f172a;line-height:1.7">${body}</p>
  <p><a href="${SITE_URL}/portal" style="display:inline-block;background:#0284c7;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">เปิดหน้าลูกค้า</a></p>
  <p style="color:#64748b;font-size:13px">${COMPANY}</p></div>`;
}

/** ส่งทุกช่องทางที่เลือก แล้วบันทึกผลลง notifications */
export async function notify(repo: Repo, o: Outgoing) {
  const results: { channel: "line" | "email"; ok: boolean; error?: string }[] = [];
  const log = (channel: "line" | "email", status: "sent" | "failed" | "skipped", error: string | null) =>
    repo.addNotification({ client_id: o.client.id, period_id: o.periodId ?? null, channel, event: o.event, title: o.title, body: o.text, status, error });

  if (o.line !== false) {
    if (IS_DEMO) await log("line", "skipped", "โหมดเดโม: ไม่ได้ส่งจริง");
    else if (!o.client.line_user_id) await log("line", "skipped", "ลูกค้ายังไม่ได้ผูก LINE");
    else {
      try {
        await linePush(o.client.line_user_id, o.lineMessages ?? [{ type: "text", text: `${o.title}\n\n${o.text}` }]);
        await log("line", "sent", null);
        results.push({ channel: "line", ok: true });
      } catch (e) {
        await log("line", "failed", (e as Error).message);
        results.push({ channel: "line", ok: false, error: (e as Error).message });
      }
    }
  }
  if (o.email) {
    if (IS_DEMO) await log("email", "skipped", "โหมดเดโม: ไม่ได้ส่งจริง");
    else if (!o.client.contact_email) await log("email", "skipped", "ไม่มีอีเมลลูกค้า");
    else {
      try {
        await sendEmail(o.client.contact_email, `[${COMPANY}] ${o.title}`, o.emailHtml ?? emailLayout(o.title, o.text));
        await log("email", "sent", null);
        results.push({ channel: "email", ok: true });
      } catch (e) {
        await log("email", "failed", (e as Error).message);
        results.push({ channel: "email", ok: false, error: (e as Error).message });
      }
    }
  }
  return results;
}

/* ─────────────── ข้อความสำเร็จรูป ─────────────── */

export function taxSummaryText(year: number, month: number, taxes: TaxItem[]) {
  const lines = taxes.filter((t) => t.amount > 0).map((t) => `• ${FORM_LABEL[t.form]} ${money(t.amount)} (ภายใน ${fmtDate(t.due_date)})`);
  const total = taxes.reduce((s, t) => s + Number(t.amount), 0);
  return `ยอดภาษีงวด ${monthName(year, month, "long")}\n${lines.join("\n")}\nรวม ${money(total)}\n\nกรุณากดยืนยันยอด เพื่อให้สำนักงานยื่นแบบต่อได้`;
}

/** การ์ด Flex: สรุปยอดภาษี + ปุ่มยืนยัน / มีคำถาม (postback กลับมาที่ webhook) */
export function taxSummaryFlex(periodId: string, year: number, month: number, taxes: TaxItem[]): LineMessage[] {
  const total = taxes.reduce((s, t) => s + Number(t.amount), 0);
  const row = (l: string, r: string, bold = false) => ({
    type: "box", layout: "horizontal", contents: [
      { type: "text", text: l, size: "sm", color: "#64748b", flex: 3, weight: bold ? "bold" : "regular" },
      { type: "text", text: r, size: "sm", align: "end", flex: 2, weight: bold ? "bold" : "regular", color: "#0f172a" },
    ],
  });
  return [{
    type: "flex",
    altText: `ยอดภาษีงวด ${monthName(year, month)} รวม ${money(total)}`,
    contents: {
      type: "bubble",
      header: { type: "box", layout: "vertical", backgroundColor: "#e0f2fe", contents: [
        { type: "text", text: COMPANY, size: "xs", color: "#0284c7" },
        { type: "text", text: `ยอดภาษีงวด ${monthName(year, month, "long")}`, weight: "bold", size: "md", color: "#0f172a" },
      ] },
      body: { type: "box", layout: "vertical", spacing: "sm", contents: [
        ...taxes.filter((t) => t.amount > 0).map((t) => row(`${FORM_LABEL[t.form]} · ภายใน ${fmtDate(t.due_date)}`, money(t.amount))),
        { type: "separator", margin: "md" },
        row("รวมทั้งหมด", money(total), true),
      ] },
      footer: { type: "box", layout: "vertical", spacing: "sm", contents: [
        { type: "button", style: "primary", color: "#0284c7", action: { type: "postback", label: "ยืนยันยอด", data: `confirm:${periodId}`, displayText: "ยืนยันยอดภาษี" } },
        { type: "button", style: "secondary", action: { type: "postback", label: "มีคำถาม", data: `question:${periodId}`, displayText: "มีคำถามเรื่องยอดภาษี" } },
        { type: "button", style: "link", action: { type: "uri", label: "ดูรายละเอียด", uri: `${SITE_URL}/portal` } },
      ] },
    },
  }];
}
