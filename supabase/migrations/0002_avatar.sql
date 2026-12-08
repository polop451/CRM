-- รูปโปรไฟล์พนักงาน/ผู้ใช้ (path ใน public/ เช่น /brand/team/ravipat.png หรือ URL จาก Storage)
alter table public.profiles add column if not exists avatar_url text;
