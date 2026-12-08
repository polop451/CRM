export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** ไม่มีค่า Supabase = โหมดเดโม (ข้อมูลตัวอย่างในหน่วยความจำ) */
export const IS_DEMO = !SUPABASE_URL || !SUPABASE_ANON || SUPABASE_URL.includes("xxxxxxxx");
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const COMPANY = "RVP Account And System";
export const COMPANY_TH = "บริษัท อาร์วีพี แอ็คเค้าท์ แอนด์ ซิสเต็ม จำกัด";
export const COMPANY_SITE = "https://rvpaccount.com";
