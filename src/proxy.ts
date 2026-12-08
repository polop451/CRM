import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const DEMO = !URL_ || !ANON || URL_.includes("xxxxxxxx");
const PUBLIC = ["/login", "/auth"];

/** ตรวจว่าล็อกอินแล้ว และต่ออายุ session ของ Supabase ทุก request */
export async function proxy(req: NextRequest) {
  const isPublic = PUBLIC.some((p) => req.nextUrl.pathname.startsWith(p));
  const toLogin = () => {
    const u = req.nextUrl.clone();
    u.pathname = "/login";
    u.search = "";
    return NextResponse.redirect(u);
  };

  if (DEMO) {
    if (!isPublic && !req.cookies.get("rvp_demo_user")) return toLogin();
    return NextResponse.next();
  }

  let res = NextResponse.next({ request: req });
  const sb = createServerClient(URL_, ANON, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  if (!data.user && !isPublic) return toLogin();
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
