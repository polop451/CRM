import { NextResponse } from "next/server";
import { IS_DEMO, SITE_URL } from "@/lib/env";
import { currentWorkPeriod, daysUntil, fmtDate, money, monthName, todayTH } from "@/lib/format";
import { notify } from "@/lib/notify";
import { supabaseRepo } from "@/lib/repo/supabase";
import { supabaseAdmin } from "@/lib/supabase/server";
import { FORM_LABEL } from "@/lib/types";

/* งานอัตโนมัติรายวัน (Vercel Cron 08:00 น. เวลาไทย)
   วันที่ 1: เปิดงวดใหม่ + ส่ง Checklist | วันที่ 3, 5: ทวงเอกสาร | วันที่ 6: แจ้งพนักงานโทรตาม
   ทุกวัน: เตือนชำระภาษี 3 วันก่อนครบกำหนด และวันครบกำหนด */
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("unauthorized", { status: 401 });
  if (IS_DEMO) return NextResponse.json({ ok: true, demo: true });

  const repo = supabaseRepo(supabaseAdmin());
  const { d } = todayTH();
  const wp = currentWorkPeriod();
  const label = monthName(wp.year, wp.month, "long");
  const log: string[] = [];

  if (d === 1) {
    const [clients, rules] = await Promise.all([repo.listClients(), repo.listRules()]);
    for (const c of clients) {
      const { period, created } = await repo.openPeriod(c, wp.year, wp.month, rules);
      if (!created) continue;
      const p = await repo.getPeriodDetail(period.id);
      await notify(repo, {
        client: c, periodId: period.id, event: "docs_request", title: `ขอเอกสารงวด ${label}`, email: true,
        text: `${p?.checklist.map((i) => `• ${i.label}`).join("\n")}\n\nกรุณาส่งภายในวันที่ 5 ส่งรูปในแชตนี้ได้เลย หรืออัปโหลดที่ ${SITE_URL}/portal/documents`,
      });
      log.push(`open ${c.code}`);
    }
  }

  const periods = await repo.listPeriods({ year: wp.year, month: wp.month });

  if (d === 3 || d === 5 || d === 6) {
    for (const p of periods.filter((x) => x.status === "waiting_docs" || x.status === "docs_incomplete")) {
      const det = await repo.getPeriodDetail(p.id);
      const missing = det?.checklist.filter((c) => !c.received) ?? [];
      if (!missing.length) continue;
      if (d === 6) {
        await repo.addNotification({ client_id: p.client_id, period_id: p.id, channel: "internal", event: "escalate", title: `เลยวันที่ 5 แล้ว ${p.client.name} ยังขาดเอกสาร ${missing.length} รายการ: โทรตาม`, body: null, status: "sent", error: null });
      } else {
        await notify(repo, {
          client: p.client, periodId: p.id, event: "docs_reminder", title: `เตือน: เอกสารงวด ${label} ยังขาด ${missing.length} รายการ`,
          text: `${missing.map((c) => `• ${c.label}`).join("\n")}\n\nกรุณาส่งภายในวันที่ 5`,
        });
      }
      log.push(`docs d${d} ${p.client.code}`);
    }
  }

  for (const p of periods.filter((x) => x.status === "filed")) {
    const det = await repo.getPeriodDetail(p.id);
    for (const t of det?.taxes.filter((x) => Number(x.amount) > 0) ?? []) {
      const left = daysUntil(t.due_date);
      if (left !== 3 && left !== 0) continue;
      await notify(repo, {
        client: p.client, periodId: p.id, event: "payment_reminder", title: left === 0 ? "วันนี้ครบกำหนดชำระภาษี" : "อีก 3 วันครบกำหนดชำระภาษี",
        text: `${FORM_LABEL[t.form]} ${money(t.amount)} ครบกำหนด ${fmtDate(t.due_date)}`,
      });
      log.push(`pay ${p.client.code} ${t.form}`);
    }
  }
  return NextResponse.json({ ok: true, day: d, actions: log });
}
