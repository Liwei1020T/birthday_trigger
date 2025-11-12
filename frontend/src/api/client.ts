export type RSVPStatus = "attending" | "not_attending" | "no_response";
export type Channel = "sms" | "email" | "whatsapp" | "none";

export interface InviteeSummary {
  invitation_id: string;
  employee_id: string;
  name: string;
  employee_code: string;
  branch?: string | null;
  department?: string | null;
  eligibility_reason: string;
  channel_available: Channel[];
  last_delivery_status?: "sent" | "failed" | "skipped";
  last_delivery_at?: string;
  rsvp_status: RSVPStatus;
}

export interface PaginatedInvitees {
  total: number;
  page: number;
  page_size: number;
  items: InviteeSummary[];
}

export interface DeliveryLogItem {
  id: string;
  channel: Channel;
  status: "sent" | "failed" | "skipped";
  detail?: string | null;
  created_at: string;
}

export interface InviteeDetail {
  invitee: InviteeSummary;
  email?: string | null;
  phone_number?: string | null;
  meal_preference?: string | null;
  delivery_logs: DeliveryLogItem[];
}

export interface CelebrationInfo {
  month: string;
  celebration_at: string;
  venue?: string | null;
  agenda?: string | null;
}

export interface RSVPValidation {
  employee_name: string;
  employee_code: string;
  branch?: string | null;
  department?: string | null;
  celebration: CelebrationInfo;
  existing_status?: RSVPStatus | null;
  meal_preference?: string | null;
}

export interface RSVPSubmitBody {
  token?: string;
  month_key?: string;
  name: string;
  employee_code: string;
  attending: boolean;
  meal_preference?: string | null;
}

export interface RSVPSubmitResponse {
  status: RSVPStatus;
  submitted_at: string;
  meal_preference?: string | null;
  celebration_month?: string | null;
}

export interface ResendResponse {
  status: string;
  channel: Channel;
  invitation_id: string;
}

export interface ManualSendResponse {
  status: string;
  sent_count: number;
  month_key: string;
}

export interface CelebrationDetail {
  month_key: string;
  branch?: string | null;
  day: number;
  hour: number;
  minute: number;
  venue?: string | null;
  agenda?: string | null;
  effective_datetime: string;
  is_override: boolean;
}

export interface CelebrationDetailUpdateBody {
  month_key?: string;
  branch?: string | null;
  day?: number;
  hour?: number;
  minute?: number;
  venue?: string | null;
  agenda?: string | null;
  reset_to_default?: boolean;
}

export interface BranchStat {
  name: string;
  attending: number;
  not_attending: number;
  no_response: number;
}

export interface AdminSummary {
  birthdays_this_month: number;
  awards_this_month: number;
  invitations_sent: number;
  delivery_success_rate: number;
  next_celebration_at: string;
  next_reminder_at?: string | null;
  branch_stats: BranchStat[];
  department_stats: BranchStat[];
}

export interface PlantListResponse {
  plants: string[];
}

export interface AdminCredentials {
  username: string;
  password: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

function buildAuthHeader(credentials?: AdminCredentials): HeadersInit {
  if (!credentials) return {};
  const encoded = globalThis.btoa(`${credentials.username}:${credentials.password}`);
  return {
    Authorization: `Basic ${encoded}`,
  } satisfies HeadersInit;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  input: RequestInfo,
  init?: RequestInit,
  credentials?: AdminCredentials,
): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(init?.headers || {}),
    ...buildAuthHeader(credentials),
  };

  const response = await fetch(input, {
    ...init,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    const text = await response.text();
    throw new ApiError(text || `Request failed: ${response.status}`, response.status);
  }

  const data = await response.json();
  return data as T;
}

export async function fetchInvitees(
  params: {
    page?: number;
    page_size?: number;
    status?: RSVPStatus | "";
    channel?: Channel | "";
    branch?: string;
    department?: string;
    search?: string;
    sort_by?: string;
    sort_dir?: "asc" | "desc";
    month?: string;
  },
  credentials?: AdminCredentials,
): Promise<PaginatedInvitees> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, String(value));
    }
  });
  const url = `${API_BASE}/admin/invitees?${query.toString()}`;
  return request<PaginatedInvitees>(url, { method: "GET" }, credentials);
}

export async function fetchInviteeDetail(invitationId: string, credentials?: AdminCredentials): Promise<InviteeDetail> {
  const url = `${API_BASE}/admin/invitees/${invitationId}`;
  return request<InviteeDetail>(url, { method: "GET" }, credentials);
}

export async function fetchAdminSummary(
  params: { month?: string; branch?: string } = {},
  credentials?: AdminCredentials,
): Promise<AdminSummary> {
  const query = new URLSearchParams();
  if (params.month) query.append("month", params.month);
  if (params.branch) query.append("branch", params.branch);
  const url = `${API_BASE}/admin/summary${query.toString() ? `?${query.toString()}` : ""}`;
  return request<AdminSummary>(url, { method: "GET" }, credentials);
}

export async function resendInvitation(invitationId: string, credentials?: AdminCredentials): Promise<ResendResponse> {
  const url = `${API_BASE}/admin/invitees/${invitationId}/resend`;
  return request<ResendResponse>(url, { method: "POST" }, credentials);
}

export async function triggerMonthlyInvites(
  params: { month?: string; branch?: string } = {},
  credentials?: AdminCredentials,
): Promise<ManualSendResponse> {
  const query = new URLSearchParams();
  if (params.month) query.append("month", params.month);
  if (params.branch) query.append("branch", params.branch);
  const url = `${API_BASE}/admin/notifications/monthly${query.toString() ? `?${query.toString()}` : ""}`;
  return request<ManualSendResponse>(url, { method: "POST" }, credentials);
}

export async function triggerWeeklyReminders(
  params: { month?: string; branch?: string } = {},
  credentials?: AdminCredentials,
): Promise<ManualSendResponse> {
  const query = new URLSearchParams();
  if (params.month) query.append("month", params.month);
  if (params.branch) query.append("branch", params.branch);
  const url = `${API_BASE}/admin/notifications/reminders${query.toString() ? `?${query.toString()}` : ""}`;
  return request<ManualSendResponse>(url, { method: "POST" }, credentials);
}

export async function fetchCelebrationDetail(
  params: { month?: string; branch?: string } = {},
  credentials?: AdminCredentials,
): Promise<CelebrationDetail> {
  const query = new URLSearchParams();
  if (params.month) query.append("month", params.month);
  if (params.branch) query.append("branch", params.branch);
  const url = `${API_BASE}/admin/celebration${query.toString() ? `?${query.toString()}` : ""}`;
  return request<CelebrationDetail>(url, { method: "GET" }, credentials);
}

export async function updateCelebrationDetail(
  body: CelebrationDetailUpdateBody,
  credentials?: AdminCredentials,
): Promise<CelebrationDetail> {
  const url = `${API_BASE}/admin/celebration`;
  return request<CelebrationDetail>(url, { method: "PUT", body: JSON.stringify(body) }, credentials);
}

export async function fetchPlants(credentials?: AdminCredentials): Promise<PlantListResponse> {
  const url = `${API_BASE}/admin/plants`;
  return request<PlantListResponse>(url, { method: "GET" }, credentials);
}

export async function fetchRsvpEvent(month?: string, branch?: string): Promise<CelebrationInfo> {
  const query = new URLSearchParams();
  if (month) query.append("month", month);
  if (branch) query.append("branch", branch);
  const url = `${API_BASE}/rsvp/event${query.toString() ? `?${query.toString()}` : ""}`;
  return request<CelebrationInfo>(url, { method: "GET" });
}

export async function exportInvitees(
  params: {
    status?: RSVPStatus | "";
    channel?: Channel | "";
    branch?: string;
    department?: string;
    search?: string;
    month?: string;
  },
  credentials?: AdminCredentials,
): Promise<Blob> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) {
      query.append(key, String(value));
    }
  });
  const url = `${API_BASE}/admin/export${query.toString() ? `?${query.toString()}` : ""}`;
  const response = await fetch(url, {
    method: "GET",
    headers: buildAuthHeader(credentials),
  });
  if (!response.ok) {
    throw new Error("Failed to export CSV");
  }
  return await response.blob();
}

export async function validateRsvp(token: string): Promise<RSVPValidation> {
  const url = `${API_BASE}/rsvp/validate?token=${encodeURIComponent(token)}`;
  return request<RSVPValidation>(url, { method: "GET" });
}

export async function submitRsvp(body: RSVPSubmitBody): Promise<RSVPSubmitResponse> {
  const url = `${API_BASE}/rsvp`;
  return request<RSVPSubmitResponse>(url, { method: "POST", body: JSON.stringify(body) });
}
