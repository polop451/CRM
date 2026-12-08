import type { SupabaseClient } from "@supabase/supabase-js";
import type { Client, Period, PeriodDetail, PeriodWithClient } from "@/lib/types";
import { checklistFor, taxesFor } from "@/lib/workflow";
import type { AnnualWithClient, DocWithClient, NotificationWithClient, Repo } from "./types";

function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}
const BRIEF = "client:clients(id,code,name)";

export function supabaseRepo(sb: SupabaseClient): Repo {
  return {
    async listProfiles() {
      return must(await sb.from("profiles").select("id,full_name,email,role,client_id,avatar_url").order("role"));
    },
    async updateProfile(id, patch) {
      must(await sb.from("profiles").update(patch).eq("id", id));
    },

    async listClients() {
      return must(await sb.from("clients").select("*").order("code"));
    },
    async getClient(id) {
      return must(await sb.from("clients").select("*").eq("id", id).maybeSingle());
    },
    async findClientByLine(u) {
      return must(await sb.from("clients").select("*").eq("line_user_id", u).maybeSingle());
    },
    async findClientByLinkCode(code) {
      return must(await sb.from("clients").select("*").eq("line_link_code", code.toUpperCase()).maybeSingle());
    },
    async createClient(input) {
      if (!input.code) {
        const { count } = await sb.from("clients").select("id", { count: "exact", head: true });
        input = { ...input, code: `RVP-${String((count ?? 0) + 1).padStart(3, "0")}` };
      }
      return must(await sb.from("clients").insert(input).select("*").single()) as Client;
    },
    async updateClient(id, patch) {
      must(await sb.from("clients").update(patch).eq("id", id));
    },

    async listPeriods(f) {
      let q = sb.from("periods").select("*, client:clients(*)");
      if (f.year) q = q.eq("year", f.year);
      if (f.month) q = q.eq("month", f.month);
      if (f.clientId) q = q.eq("client_id", f.clientId);
      return must(await q.order("year", { ascending: false }).order("month", { ascending: false })) as PeriodWithClient[];
    },
    async getPeriodDetail(id) {
      const p = must(
        await sb
          .from("periods")
          .select("*, client:clients(*), checklist:checklist_items(*), docs:documents(*), taxes:tax_items(*), notifications(*)")
          .eq("id", id)
          .maybeSingle(),
      ) as PeriodDetail | null;
      if (!p) return null;
      p.checklist.sort((a, b) => a.sort - b.sort);
      p.docs.sort((a, b) => b.created_at.localeCompare(a.created_at));
      p.notifications.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return p;
    },
    async updatePeriod(id, patch) {
      must(await sb.from("periods").update(patch).eq("id", id));
    },
    async openPeriod(client, year, month, rules) {
      const found = must(await sb.from("periods").select("*").eq("client_id", client.id).eq("year", year).eq("month", month).maybeSingle()) as Period | null;
      if (found) return { period: found, created: false };
      const period = must(await sb.from("periods").insert({ client_id: client.id, year, month }).select("*").single()) as Period;
      must(await sb.from("checklist_items").insert(checklistFor(client).map((c) => ({ ...c, period_id: period.id }))));
      must(await sb.from("tax_items").insert(taxesFor(client, rules, year, month).map((t) => ({ ...t, period_id: period.id }))));
      return { period, created: true };
    },
    async setChecklist(itemId, received) {
      must(await sb.from("checklist_items").update({ received }).eq("id", itemId));
    },
    async setTaxAmount(id, amount) {
      must(await sb.from("tax_items").update({ amount }).eq("id", id));
    },

    async listDocs(f) {
      let q = sb.from("documents").select(`*, ${BRIEF}`);
      if (f.status) q = q.eq("status", f.status);
      if (f.clientId) q = q.eq("client_id", f.clientId);
      if (f.periodId) q = q.eq("period_id", f.periodId);
      return must(await q.order("created_at", { ascending: false }).limit(300)) as DocWithClient[];
    },
    async getDoc(id) {
      return must(await sb.from("documents").select("*").eq("id", id).maybeSingle());
    },
    async addDoc(d) {
      return must(await sb.from("documents").insert(d).select("*").single());
    },
    async updateDoc(id, patch) {
      must(await sb.from("documents").update(patch).eq("id", id));
    },

    async listAnnual() {
      return must(await sb.from("annual_closings").select("*, client:clients(*)").order("fiscal_year", { ascending: false })) as AnnualWithClient[];
    },
    async updateAnnual(id, patch) {
      must(await sb.from("annual_closings").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id));
    },

    async ensureAnnual(clientId, fiscalYear) {
      const r = await sb.from("annual_closings").upsert({ client_id: clientId, fiscal_year: fiscalYear }, { onConflict: "client_id,fiscal_year", ignoreDuplicates: true }).select("id");
      return (must(r) ?? []).length > 0;
    },

    async listNotifications(f) {
      let q = sb.from("notifications").select(`*, ${BRIEF}`);
      if (f.clientId) q = q.eq("client_id", f.clientId);
      if (f.periodId) q = q.eq("period_id", f.periodId);
      return must(await q.order("created_at", { ascending: false }).limit(f.limit ?? 200)) as NotificationWithClient[];
    },
    async addNotification(n) {
      must(await sb.from("notifications").insert(n));
    },

    async listRules() {
      return must(await sb.from("deadline_rules").select("*"));
    },
    async updateRule(form, patch) {
      must(await sb.from("deadline_rules").update(patch).eq("form", form));
    },
  };
}
