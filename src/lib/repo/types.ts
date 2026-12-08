import type {
  Annual,
  Client,
  DeadlineRule,
  Doc,
  DocStatus,
  Notification,
  Period,
  PeriodDetail,
  PeriodWithClient,
  Profile,
  TaxForm,
} from "@/lib/types";

export type DocWithClient = Doc & { client: Pick<Client, "id" | "code" | "name"> };
export type AnnualWithClient = Annual & { client: Client };
export type NotificationWithClient = Notification & { client: Pick<Client, "id" | "code" | "name"> | null };

export interface Repo {
  listProfiles(): Promise<Profile[]>;
  updateProfile(id: string, patch: Partial<Profile>): Promise<void>;

  listClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | null>;
  findClientByLine(lineUserId: string): Promise<Client | null>;
  findClientByLinkCode(code: string): Promise<Client | null>;
  createClient(input: Partial<Client>): Promise<Client>;
  updateClient(id: string, patch: Partial<Client>): Promise<void>;

  listPeriods(f: { year?: number; month?: number; clientId?: string }): Promise<PeriodWithClient[]>;
  getPeriodDetail(id: string): Promise<PeriodDetail | null>;
  updatePeriod(id: string, patch: Partial<Period>): Promise<void>;
  /** สร้างงวดพร้อม Checklist และรายการภาษี (ถ้ามีอยู่แล้วคืนตัวเดิม) */
  openPeriod(client: Client, year: number, month: number, rules: DeadlineRule[]): Promise<{ period: Period; created: boolean }>;
  setChecklist(itemId: string, received: boolean): Promise<void>;
  setTaxAmount(id: string, amount: number): Promise<void>;

  listDocs(f: { status?: DocStatus; clientId?: string; periodId?: string }): Promise<DocWithClient[]>;
  getDoc(id: string): Promise<Doc | null>;
  addDoc(d: Partial<Doc> & Pick<Doc, "client_id" | "file_name">): Promise<Doc>;
  updateDoc(id: string, patch: Partial<Doc>): Promise<void>;

  listAnnual(): Promise<AnnualWithClient[]>;
  updateAnnual(id: string, patch: Partial<Annual>): Promise<void>;
  ensureAnnual(clientId: string, fiscalYear: number): Promise<boolean>;

  listNotifications(f: { clientId?: string; periodId?: string; limit?: number }): Promise<NotificationWithClient[]>;
  addNotification(n: Omit<Notification, "id" | "created_at">): Promise<void>;

  listRules(): Promise<DeadlineRule[]>;
  updateRule(form: TaxForm, patch: Partial<DeadlineRule>): Promise<void>;
}
