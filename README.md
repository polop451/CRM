# RVP Account And System: ระบบจัดการงานบัญชี

หน้าตา (โลโก้ สี ฟอนต์ เลย์เอาต์) ตาม https://rvpaccount.com: กรมท่า `#0F172A`, ฟ้า `#0284C7` → น้ำเงิน `#1E40AF`, ฟอนต์ Google Sans + Noto Sans Thai, ตัวเน้น Mali รูปและโลโก้อยู่ใน `public/brand/`

เว็บสำหรับ **เจ้าของ, พนักงาน (หัวหน้า / นักบัญชี / ธุรการ) และลูกค้า** ครอบคลุมตั้งแต่รับเอกสาร ทำบัญชี ตรวจ ยื่นภาษี จนส่งรายงานให้ลูกค้า แจ้งเตือนผ่าน LINE และ Email

- **Frontend + Backend:** Next.js 16 (App Router, Server Actions, Route Handlers)
- **Database / Auth / Storage:** Supabase (Postgres + Row Level Security)
- **แจ้งเตือน:** LINE Messaging API + Resend (Email)
- **Deploy:** Vercel (มี Cron รายวันใน `vercel.json`)

## ลองใช้ทันที (โหมดเดโม)

ถ้ายังไม่ได้ใส่ค่า Supabase ระบบจะเปิดใน **โหมดเดโม** ใช้ข้อมูลตัวอย่างในหน่วยความจำ และไม่ส่ง LINE/Email จริง

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 แล้วเลือกบทบาทในหน้า Login (เจ้าของ, หัวหน้า, นักบัญชี, ธุรการ, ลูกค้า) ข้อมูลจะกลับเป็นค่าเริ่มต้นเมื่อรีสตาร์ทเซิร์ฟเวอร์

## หน้าในระบบ

| ผู้ใช้ | หน้า | ทำอะไร |
|---|---|---|
| ทุกคน | `/login` | เข้าสู่ระบบ |
| พนักงาน | `/dashboard` | กำหนดยื่นที่ใกล้ถึง, สถานะงานทุกลูกค้า, งานที่รอคุณทำ |
| พนักงาน | `/work` | บอร์ดงานรายเดือน 6 คอลัมน์ + ปุ่มเปิดงวดใหม่ |
| พนักงาน | `/work/[id]` | Checklist, ยอดภาษี, เอกสาร, ปุ่มขั้นถัดไปตามบทบาท |
| พนักงาน | `/inbox` | คัดแยกเอกสารที่ลูกค้าส่งมา (รับ / ขอใหม่) |
| พนักงาน | `/clients`, `/clients/new`, `/clients/[id]` | ข้อมูลลูกค้า, รหัสผูก LINE, ประวัติงวด |
| พนักงาน | `/annual` | ปิดงบรายปี 7 ขั้น (A–G) พร้อมกำหนดประชุมผู้ถือหุ้นและ ภ.ง.ด.50 |
| พนักงาน | `/calendar` | ปฏิทินกำหนดยื่นของเดือน |
| พนักงาน | `/notifications` | Log ข้อความทุกฉบับที่ส่งถึงลูกค้า |
| เจ้าของ | `/team` | กำหนดบทบาท, เชิญผู้ใช้ทางอีเมล |
| เจ้าของ/หัวหน้า | `/settings` | แก้วันครบกำหนดยื่น, ตรวจการเชื่อมต่อ |
| ลูกค้า | `/portal` | สถานะงวด, ยอดภาษี + ปุ่มยืนยัน, เอกสารที่ยังขาด |
| ลูกค้า | `/portal/documents` | อัปโหลดเอกสาร |
| ลูกค้า | `/portal/reports` | ยอดภาษีย้อนหลัง, ดาวน์โหลดใบเสร็จ/รายงาน/งบ |

### สิทธิ์แต่ละบทบาท

| ขั้น | ธุรการ | นักบัญชี | หัวหน้า | เจ้าของ |
|---|:-:|:-:|:-:|:-:|
| เอกสารครบ / แจ้งเอกสารขาด / รับเอกสาร | ✓ | ✓ | ✓ | ✓ |
| เริ่มบันทึกบัญชี, กรอกยอดภาษี, ส่งตรวจ, ยื่นแบบ | | ✓ | ✓ | ✓ |
| อนุมัติ + ส่งยอดให้ลูกค้า / ตีกลับ | | | ✓ | ✓ |
| ปิดงวด | | | ✓ | ✓ |
| จัดการทีม | | | | ✓ |

ผู้อนุมัติต้องไม่ใช่คนเดียวกับผู้ทำ (Maker-Checker) ระบบบังคับให้

## ติดตั้งใช้งานจริง

### 1. Supabase

1. สร้างโปรเจกต์ที่ https://supabase.com (เลือก Region: Singapore)
2. ไปที่ **SQL Editor** แล้วรันไฟล์ `supabase/migrations/0001_init.sql` (สร้างตาราง, RLS, Storage bucket `documents`) แล้วตามด้วย `0002_avatar.sql` (คอลัมน์รูปโปรไฟล์ — ใส่ path เช่น `/brand/team/ravipat.png` ในตาราง profiles)
3. (ไม่บังคับ) รัน `supabase/seed.sql` เพื่อเพิ่มลูกค้าตัวอย่าง
4. **Authentication → Users → Add user** สร้างบัญชีเจ้าของ แล้วรัน SQL นี้เพื่อตั้งเป็นเจ้าของ:
   ```sql
   update profiles set role = 'owner', full_name = 'ชื่อเจ้าของ' where email = 'owner@your-domain.com';
   ```
5. **Authentication → Email Templates → Invite user** เปลี่ยนลิงก์เป็น
   `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite`
   (ทำแบบเดียวกันกับ Reset Password โดยใช้ `type=recovery`)
6. **Authentication → URL Configuration** ตั้ง Site URL เป็นโดเมนของเว็บ
7. **Authentication → Sign In / Providers** ปิด *Allow new users to sign up* เพื่อให้เข้าระบบได้เฉพาะคนที่เจ้าของเชิญ

### 2. ตัวแปรสภาพแวดล้อม

คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่า:

| ตัวแปร | ได้จาก |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | หน้าเดียวกัน (ห้ามเปิดเผย ใช้ฝั่ง server เท่านั้น) |
| `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_CHANNEL_SECRET` | LINE Developers → Messaging API channel |
| `RESEND_API_KEY`, `EMAIL_FROM` | https://resend.com (ต้องยืนยันโดเมนผู้ส่ง) |
| `CRON_SECRET` | ตั้งเองเป็นข้อความสุ่มยาว ๆ |
| `NEXT_PUBLIC_SITE_URL` | URL ของเว็บ เช่น `https://rvp-accounting.vercel.app` |

### 3. LINE Official Account

1. สร้าง LINE OA แล้วเปิด Messaging API ใน LINE Developers
2. ตั้ง **Webhook URL** เป็น `https://<โดเมน>/api/line/webhook` และเปิด Use webhook
3. ปิด Auto-reply ใน LINE OA Manager เพื่อไม่ให้ตอบซ้ำกับระบบ
4. ลูกค้าแอดเพื่อน แล้วพิมพ์ `ผูก <รหัส>` (รหัสอยู่ในหน้าข้อมูลลูกค้า) ต่อจากนั้นส่งรูปเอกสารในแชตได้เลย เอกสารจะเข้าหน้า **เอกสารเข้า**

หมายเหตุ: ข้อความ Push มีโควตาฟรีจำกัดต่อเดือน ระบบส่งราว 10–12 ข้อความต่อลูกค้าต่อเดือน ตรวจแพ็กเกจ LINE OA ให้พอกับจำนวนลูกค้า ข้อความตอบกลับ (Reply) ไม่นับโควตา

### 4. Deploy บน Vercel

```bash
npm i -g vercel
vercel          # ครั้งแรก: ผูกโปรเจกต์
vercel env add  # ใส่ตัวแปรทั้งหมดจากข้อ 2
vercel --prod
```

หรือ push ขึ้น GitHub แล้ว Import ที่ https://vercel.com/new
Cron ใน `vercel.json` จะเรียก `/api/cron/daily` ทุกวัน 08:00 น. (เวลาไทย) เพื่อ:
- วันที่ 1: เปิดงวดใหม่ให้ทุกลูกค้า + ส่ง Checklist
- วันที่ 3 และ 5: ทวงเอกสารที่ยังขาด
- วันที่ 6: แจ้งพนักงานให้โทรตาม
- ทุกวัน: เตือนชำระภาษี 3 วันก่อนครบกำหนดและวันครบกำหนด

## โครงสร้างโค้ด

```
src/
  app/
    login/            หน้า Login + server actions
    (staff)/          หน้าของพนักงาน (มี sidebar)
    portal/           หน้าของลูกค้า
    api/line/webhook  รับข้อความ/รูป/ปุ่มยืนยันจาก LINE
    api/cron/daily    งานอัตโนมัติรายวัน
    api/files/[id]    ดาวน์โหลดไฟล์ (ตรวจสิทธิ์ก่อน)
    actions.ts        Server Actions ทั้งหมด (ขั้นตอนงาน, อัปโหลด, ลูกค้า)
  lib/
    workflow.ts       ขั้นตอน, สิทธิ์แต่ละปุ่ม, Checklist, กำหนดยื่น
    notify.ts         ส่ง LINE / Email + บันทึก Log
    repo/             ชั้นข้อมูล: supabase.ts (จริง) และ demo.ts (เดโม)
  proxy.ts            ตรวจการล็อกอินทุก request
supabase/migrations   SQL โครงสร้างฐานข้อมูล + RLS
```
