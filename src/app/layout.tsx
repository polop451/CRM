import type { Metadata } from "next";
import { Google_Sans, Mali, Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { COMPANY } from "@/lib/env";

const google = Google_Sans({ variable: "--font-google", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const thai = Noto_Sans_Thai({ variable: "--font-thai", subsets: ["thai"], weight: ["400", "500", "600", "700", "800"] });
const mali = Mali({ variable: "--font-mali", subsets: ["thai", "latin"], weight: ["400", "600"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: `${COMPANY} · ระบบงานบัญชี`, template: `%s · RVP` },
  description: "ระบบจัดการงานบัญชีและภาษีของ RVP: รับเอกสาร ทำบัญชี ยื่นภาษี และส่งรายงานให้ลูกค้า",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${google.variable} ${thai.variable} ${mali.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
