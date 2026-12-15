import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { IS_DEMO, SITE_URL } from "@/lib/env";
import { storagePath } from "@/lib/format";
import { lineReply } from "@/lib/notify";
import { supabaseRepo } from "@/lib/repo/supabase";
import { supabaseAdmin } from "@/lib/supabase/server";

/* LINE Messaging API webhook
   - follow: ทักทาย + วิธีผูกบัญชี
   - ข้อความ "ผูก ABC123": ผูก LINE กับบริษัทลูกค้า
   - รูป/ไฟล์: เก็บเข้า Storage และสร้างเอกสารรอคัดแยกในงวดล่าสุด
   - postback confirm:/question: จากการ์ดสรุปยอดภาษี */

type LineEvent = {
  type: string;
  replyToken?: string;
  source: { userId?: string };
  message?: { id: string; type: string; text?: string; fileName?: string };
  postback?: { data: string };
};

function verify(body: string, signature: string | null) {
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret || !signature) return false;
  const mac = createHmac("sha256", secret).update(body).digest();
  const sig = Buffer.from(signature, "base64");
  return sig.length === mac.length && timingSafeEqual(mac, sig);
}
const text = (t: string) => [{ type: "text", text: t }];

export async function POST(req: Request) {
  const body = await req.text();
  if (!verify(body, req.headers.get("x-line-signature"))) return new NextResponse("bad signature", { status: 401 });
  if (IS_DEMO) return NextResponse.json({ ok: true, demo: true });

  const admin = supabaseAdmin();
  const repo = supabaseRepo(admin);
  const { events } = JSON.parse(body) as { events: LineEvent[] };

  for (const ev of events) {
    const userId = ev.source.userId;
    if (!userId) continue;
    const reply = (t: string) => (ev.replyToken ? lineReply(ev.replyToken, text(t)) : Promise.resolve());
    const client = await repo.findClientByLine(userId);

    if (ev.type === "follow") {
      await reply(client ? `ยินดีต้อนรับกลับ ${client.name}\nส่งรูปเอกสารในแชตนี้ได้เลย` : "สวัสดีจาก RVP Accounting\nพิมพ์ \"ผูก\" ตามด้วยรหัสที่สำนักงานให้ เช่น ผูก ABC123 เพื่อเริ่มใช้งาน");
      continue;
    }

    if (ev.type === "message" && ev.message?.type === "text") {
      const m = ev.message.text?.trim().match(/^ผูก\s*([A-Za-z0-9]{6})$/);
      if (m) {
        const target = await repo.findClientByLinkCode(m[1]);
        if (!target) await reply("ไม่พบรหัสนี้ กรุณาตรวจสอบกับสำนักงาน");
        else {
          await repo.updateClient(target.id, { line_user_id: userId, line_link_code: null });
          await reply(`ผูกบัญชีกับ ${target.name} เรียบร้อย\nต่อไปส่งรูปเอกสารในแชตนี้ได้เลย`);
        }
        continue;
      }
      if (!client) await reply("ยังไม่ได้ผูกบัญชี พิมพ์ \"ผูก\" ตามด้วยรหัสที่สำนักงานให้");
      continue;
    }

    if (ev.type === "message" && ["image", "file"].includes(ev.message?.type ?? "")) {
      if (!client) {
        await reply("ยังไม่ได้ผูกบัญชี จึงรับเอกสารไม่ได้ พิมพ์ \"ผูก\" ตามด้วยรหัสก่อน");
        continue;
      }
      const res = await fetch(`https://api-data.line.me/v2/bot/message/${ev.message!.id}/content`, {
        headers: { Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}` },
      });
      if (!res.ok) {
        console.error("LINE content fetch failed", res.status, await res.text());
        await reply("ดาวน์โหลดไฟล์ไม่สำเร็จ ลองส่งอีกครั้ง");
        continue;
      }
      const type = res.headers.get("content-type") ?? "application/octet-stream";
      const ext = type.includes("pdf") ? "pdf" : type.includes("png") ? "png" : "jpg";
      const name = ev.message!.fileName ?? `LINE-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "")}.${ext}`;
      const period = (await repo.listPeriods({ clientId: client.id })).find((p) => p.status !== "closed");
      const path = storagePath(client.id, period?.id ?? null, name);
      const up = await admin.storage.from("documents").upload(path, await res.arrayBuffer(), { contentType: type });
      if (up.error) {
        console.error("LINE upload failed", up.error.message);
        await reply("บันทึกไฟล์ไม่สำเร็จ สำนักงานจะตรวจสอบให้");
        continue;
      }
      await repo.addDoc({ client_id: client.id, period_id: period?.id ?? null, file_name: name, file_path: path, source: "line", status: "new" });
      await reply("ได้รับเอกสารแล้ว ขอบคุณที่ส่งมา\nดูสถานะเอกสารได้ที่ " + `${SITE_URL}/portal/documents`);
      continue;
    }

    if (ev.type === "postback" && ev.postback) {
      const [kind, periodId] = ev.postback.data.split(":");
      const p = periodId ? await repo.getPeriodDetail(periodId) : null;
      if (!client || !p || p.client_id !== client.id) continue;
      if (p.status !== "awaiting_client") {
        await reply("งวดนี้ดำเนินการต่อไปแล้ว");
        continue;
      }
      if (kind === "confirm") {
        await repo.updatePeriod(p.id, { client_confirmed_at: new Date().toISOString(), client_question: null });
        await repo.addNotification({ client_id: client.id, period_id: p.id, channel: "internal", event: "client_confirmed", title: "ลูกค้ายืนยันยอดภาษีผ่าน LINE", body: null, status: "sent", error: null });
        await reply("รับการยืนยันแล้ว สำนักงานจะยื่นแบบและส่ง QR ชำระภาษีให้");
      } else if (kind === "question") {
        await repo.updatePeriod(p.id, { client_question: "ลูกค้ากด \"มีคำถาม\" ใน LINE" });
        await repo.addNotification({ client_id: client.id, period_id: p.id, channel: "internal", event: "client_question", title: "ลูกค้ามีคำถามเรื่องยอดภาษี (LINE)", body: null, status: "sent", error: null });
        await reply("พิมพ์คำถามได้เลย หรือรอเจ้าหน้าที่โทรกลับ");
      }
    }
  }
  return NextResponse.json({ ok: true });
}
