const TZ = "Asia/Bangkok";

export const monthName = (year: number, month: number, style: "short" | "long" = "short") =>
  new Intl.DateTimeFormat("th-TH", { month: style, year: "numeric", timeZone: TZ }).format(
    new Date(Date.UTC(year, month - 1, 15)),
  );

export const fmtDate = (iso: string | null | undefined, withTime = false) => {
  if (!iso) return "—";
  const d = iso.length === 10 ? new Date(iso + "T12:00:00+07:00") : new Date(iso);
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: TZ,
  }).format(d);
};

export const money = (n: number | null | undefined) =>
  new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 2 }).format(n ?? 0);

export const num = (n: number) => new Intl.NumberFormat("th-TH").format(n);

/** วันนี้ตามเวลาไทย เป็น {y,m,d} */
export function todayTH() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date())
    .split("-")
    .map(Number);
  return { y: parts[0], m: parts[1], d: parts[2] };
}
export const todayISO = () => {
  const t = todayTH();
  return `${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`;
};

/** งวดภาษีที่กำลังทำ = เดือนก่อนหน้า (ข้อมูลเดือน พ.ย. ยื่นใน ธ.ค.) */
export function currentWorkPeriod() {
  const t = todayTH();
  return t.m === 1 ? { year: t.y - 1, month: 12 } : { year: t.y, month: t.m - 1 };
}

export function daysUntil(isoDate: string) {
  const a = new Date(todayISO() + "T00:00:00Z").getTime();
  const b = new Date(isoDate + "T00:00:00Z").getTime();
  return Math.round((b - a) / 86400000);
}

export const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** path ใน Supabase Storage (รับเฉพาะ ASCII) ชื่อไฟล์จริงภาษาไทยเก็บแยกใน documents.file_name */
export const storagePath = (clientId: string, periodId: string | null, fileName: string) => {
  const dot = fileName.lastIndexOf(".");
  const ext = dot > 0 ? fileName.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) : "";
  const base = (dot > 0 ? fileName.slice(0, dot) : fileName).replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);
  return `${clientId}/${periodId ?? "general"}/${crypto.randomUUID()}${base ? "-" + base : ""}${ext ? "." + ext : ""}`;
};
