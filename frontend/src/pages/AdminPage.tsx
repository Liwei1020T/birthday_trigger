import type { FormEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminCredentials,
  AdminSummary,
  BranchStat,
  CelebrationDetail,
  Channel,
  InviteeDetail,
  ManualSendResponse,
  PaginatedInvitees,
  PlantListResponse,
  ResendResponse,
  RSVPStatus,
} from "../api/client";
import {
  ApiError,
  exportInvitees,
  fetchAdminSummary,
  fetchCelebrationDetail,
  fetchInviteeDetail,
  fetchInvitees,
  fetchPlants,
  resendInvitation,
  triggerMonthlyInvites,
  triggerWeeklyReminders,
  updateCelebrationDetail,
} from "../api/client";
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EnvelopeIcon,
  EyeIcon,
  NoSymbolIcon,
  PhoneIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { ArrowUpIcon } from "@heroicons/react/24/solid";
import { clsx } from "clsx";

type Filters = {
  page: number;
  pageSize: number;
  status: "" | "attending" | "not_attending" | "no_response";
  channel: "" | Channel;
  branch: string;
  department: string;
  search: string;
  sortBy: "name" | "rsvp_status" | "last_delivery_at";
  sortDir: "asc" | "desc";
};

const defaultFilters: Filters = {
  page: 1,
  pageSize: 10,
  status: "",
  channel: "",
  branch: "",
  department: "",
  search: "",
  sortBy: "name",
  sortDir: "asc",
};

const statusColors: Record<RSVPStatus, string> = {
  attending: "bg-success-100 text-success-700 ring-1 ring-success-200",
  not_attending: "bg-danger-100 text-danger-700 ring-1 ring-danger-200",
  no_response: "bg-warning-100 text-warning-700 ring-1 ring-warning-200",
};

const channelIcons: Record<Channel, ReactNode> = {
  sms: <PhoneIcon className="h-4 w-4 text-primary-500" />,
  email: <EnvelopeIcon className="h-4 w-4 text-primary-500" />,
  whatsapp: <PhoneIcon className="h-4 w-4 text-green-500" />,
  none: <NoSymbolIcon className="h-4 w-4 text-slate-400" />,
};

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;
const formatDateTime = (value?: string | null) => (value ? new Date(value).toLocaleString() : "--");
const buildMonthKey = (offset: number) => {
  const date = new Date();
  const target = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};
const formatMonthLabel = (monthKey: string) => {
  const date = new Date(`${monthKey}-01T00:00:00`);
  return date.toLocaleString(undefined, { month: "long", year: "numeric" });
};
const monthSuffix = (monthKey: string) => {
  const currentKey = buildMonthKey(0);
  const nextKey = buildMonthKey(1);
  if (monthKey === currentKey) return " (current)";
  if (monthKey === nextKey) return " (next)";
  return "";
};

function MonthCalendarSelect({
  value,
  onChange,
  buttonClassName,
}: {
  value: string;
  onChange: (value: string) => void;
  buttonClassName?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => Number(value.split("-")[0]) || new Date().getFullYear());
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const year = Number(value.split("-")[0]);
    if (!Number.isNaN(year)) {
      setViewYear(year);
    }
  }, [value]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (isOpen && panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOpen]);

  const handleSelect = (monthIndex: number) => {
    const newValue = `${viewYear}-${String(monthIndex + 1).padStart(2, "0")}`;
    onChange(newValue);
    setIsOpen(false);
  };

  const currentLabel = `${formatMonthLabel(value)}${monthSuffix(value)}`;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        className={clsx(
          buttonClassName ??
            "flex items-center gap-2 justify-between rounded-2xl border border-purple-300 bg-white px-4 py-2 text-sm font-semibold text-purple-700 shadow-[0_10px_40px_rgba(139,92,246,0.35)] transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 min-w-[180px]",
          buttonClassName,
        )}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="flex-1 text-left text-purple-700 whitespace-nowrap">{currentLabel}</span>
        <ChevronDownIcon className="h-4 w-4 text-purple-600" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-3xl border border-purple-100 bg-white p-4 shadow-[0_15px_45px_rgba(15,23,42,0.15)]">
          <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
            <button
              type="button"
              onClick={() => setViewYear((prev) => prev - 1)}
              className="rounded-full p-1 text-purple-500 transition hover:bg-purple-50"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <span className="text-[15px] text-slate-900">{viewYear}</span>
            <button
              type="button"
              onClick={() => setViewYear((prev) => prev + 1)}
              className="rounded-full p-1 text-purple-500 transition hover:bg-purple-50"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-slate-600">
            {Array.from({ length: 12 }).map((_, monthIndex) => {
              const monthKey = `${viewYear}-${String(monthIndex + 1).padStart(2, "0")}`;
              const isActive = monthKey === value;
              const label = new Date(viewYear, monthIndex, 1).toLocaleString(undefined, { month: "short" });
              return (
                <button
                  type="button"
                  key={monthKey}
                  onClick={() => handleSelect(monthIndex)}
                  className={clsx(
                    "rounded-2xl px-3 py-2 font-semibold transition",
                    isActive
                      ? "bg-purple-600 text-white shadow-lg"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
const plantLabelOverrides: Record<string, string> = {
  "east plant": "P1",
  "west hub": "P2",
  "south campus": "P2",
  "hq": "BK",
};
const preferredPlantOrder = ["P1", "P2", "BK"];
const getPlantLabel = (value?: string | null) => {
  if (!value) return "";
  return plantLabelOverrides[value.trim().toLowerCase()] ?? value;
};
const plantSortWeight = (value: string) => {
  const label = getPlantLabel(value);
  const index = preferredPlantOrder.indexOf(label);
  return index === -1 ? preferredPlantOrder.length : index;
};

function useStoredCredentials(): [AdminCredentials | null, (creds: AdminCredentials | null) => void] {
  const [creds, setCreds] = useState<AdminCredentials | null>(() => {
    if (typeof window === "undefined") return null;
    const stored = window.localStorage.getItem("adminCredentials");
    return stored ? (JSON.parse(stored) as AdminCredentials) : null;
  });

  const update = (value: AdminCredentials | null) => {
    setCreds(value);
    if (typeof window !== "undefined") {
      if (value) {
        window.localStorage.setItem("adminCredentials", JSON.stringify(value));
      } else {
        window.localStorage.removeItem("adminCredentials");
      }
    }
  };

  return [creds, update];
}

function AdminPage() {
  const queryClient = useQueryClient();
  const [credentials, setCredentials] = useStoredCredentials();
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [monthFilter, setMonthFilter] = useState<string>(buildMonthKey(1));
  const [pendingInviteeId, setPendingInviteeId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<{ day: number; time: string; venue: string; agenda: string }>({
    day: 25,
    time: "16:30",
    venue: "",
    agenda: "",
  });
  const [isEventModalOpen, setEventModalOpen] = useState(false);
  const [activeSidebar, setActiveSidebar] = useState("overview");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [plantFilter, setPlantFilter] = useState<string>("");
  const [eventMonth, setEventMonth] = useState<string>(buildMonthKey(1));
  const [eventPlant, setEventPlant] = useState<string>("");
  const parseTime = (value: string) => {
    const [rawHour, rawMinute] = value.split(":");
    const hour = Number(rawHour);
    const minute = Number(rawMinute);
    return {
      hour: Number.isFinite(hour) ? hour : 0,
      minute: Number.isFinite(minute) ? minute : 0,
    };
  };

  const inviteesQuery = useQuery<PaginatedInvitees, ApiError>({
    queryKey: ["invitees", filters, credentials, monthFilter],
    enabled: Boolean(credentials),
    queryFn: () =>
      fetchInvitees(
        {
          page: filters.page,
          page_size: filters.pageSize,
          status: filters.status,
          channel: filters.channel,
          branch: filters.branch || undefined,
          department: filters.department || undefined,
          search: filters.search,
          sort_by: filters.sortBy,
          sort_dir: filters.sortDir,
          month: monthFilter,
        },
        credentials ?? undefined,
      ),
    retry: (failureCount, error: ApiError) => {
      if (error.status === 401) return false;
      return failureCount < 2;
    },
  });

  const inviteeDetailQuery = useQuery<InviteeDetail, ApiError>({
    queryKey: ["invitee", detailId, credentials],
    enabled: Boolean(detailId && credentials),
    queryFn: () => fetchInviteeDetail(detailId!, credentials ?? undefined),
  });

  const summaryQuery = useQuery<AdminSummary, ApiError>({
    queryKey: ["admin-summary", credentials, monthFilter, plantFilter],
    enabled: Boolean(credentials),
    queryFn: () => fetchAdminSummary({ month: monthFilter, branch: plantFilter || undefined }, credentials ?? undefined),
  });

  const celebrationDetailQuery = useQuery<CelebrationDetail, ApiError>({
    queryKey: ["celebration-detail", credentials, eventMonth, eventPlant],
    enabled: Boolean(credentials),
    queryFn: () => fetchCelebrationDetail({ month: eventMonth, branch: eventPlant || undefined }, credentials ?? undefined),
  });
  const isCelebrationFormDisabled = celebrationDetailQuery.isLoading || celebrationDetailQuery.isError;

  const plantListQuery = useQuery<PlantListResponse, ApiError>({
    queryKey: ["plant-options", credentials],
    enabled: Boolean(credentials),
    queryFn: () => fetchPlants(credentials ?? undefined),
    retry: (failureCount, error: ApiError) => {
      if (error.status === 401) return false;
      return failureCount < 2;
    },
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (inviteesQuery.error?.status === 401) {
      setAuthError("Authentication failed. Please verify username and password.");
    } else if (inviteesQuery.isSuccess) {
      setAuthError(null);
    }
  }, [inviteesQuery.error, inviteesQuery.isSuccess]);

  useEffect(() => {
    if (celebrationDetailQuery.data) {
      const detail = celebrationDetailQuery.data;
      const time = `${String(detail.hour).padStart(2, "0")}:${String(detail.minute).padStart(2, "0")}`;
      setEventForm({
        day: detail.day,
        time,
        venue: detail.venue ?? "",
        agenda: detail.agenda ?? "",
      });
    }
  }, [celebrationDetailQuery.data]);

  useEffect(() => {
    const handleScroll = () => {
      if (typeof window === "undefined") return;
      setShowScrollTop(window.scrollY > 200);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const resendMutation = useMutation<ResendResponse, ApiError, string>({
    mutationFn: (invitationId: string) => resendInvitation(invitationId, credentials ?? undefined),
    onMutate: (invitationId) => {
      setPendingInviteeId(invitationId);
    },
    onError: (error: ApiError) => {
      setAuthError(error.status === 401 ? "Authentication failed." : error.message);
    },
    onSettled: () => {
      setPendingInviteeId(null);
      queryClient.invalidateQueries({ queryKey: ["invitees"] });
      if (detailId) {
        queryClient.invalidateQueries({ queryKey: ["invitee", detailId] });
      }
    },
  });

  const monthlyTriggerMutation = useMutation<ManualSendResponse, ApiError>({
    mutationFn: () => triggerMonthlyInvites({ month: monthFilter, branch: plantFilter || undefined }, credentials ?? undefined),
    onSuccess: (data) => {
      setActionMessage(`Monthly invites run completed (${data.sent_count} sent for ${data.month_key}).`);
      queryClient.invalidateQueries({ queryKey: ["invitees"] });
      queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
    },
    onError: (error: ApiError) => {
      const message = error.status === 401 ? "Authentication failed." : error.message;
      setActionMessage(message);
      if (error.status === 401) {
        setAuthError(message);
      }
    },
  });

  const reminderTriggerMutation = useMutation<ManualSendResponse, ApiError>({
    mutationFn: () => triggerWeeklyReminders({ month: monthFilter, branch: plantFilter || undefined }, credentials ?? undefined),
    onSuccess: (data) => {
      setActionMessage(`Weekly reminders run completed (${data.sent_count} queued for ${data.month_key}).`);
      queryClient.invalidateQueries({ queryKey: ["invitees"] });
      queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
    },
    onError: (error: ApiError) => {
      const message = error.status === 401 ? "Authentication failed." : error.message;
      setActionMessage(message);
      if (error.status === 401) {
        setAuthError(message);
      }
    },
  });

  const updateCelebrationMutation = useMutation<CelebrationDetail, ApiError, { reset?: boolean }>({
    mutationFn: ({ reset } = {}) => {
      const { hour, minute } = parseTime(eventForm.time);
      if (reset) {
        return updateCelebrationDetail(
          {
            month_key: celebrationDetailQuery.data?.month_key ?? eventMonth,
            branch: eventPlant || undefined,
            reset_to_default: true,
          },
          credentials ?? undefined,
        );
      }
      return updateCelebrationDetail(
        {
          month_key: celebrationDetailQuery.data?.month_key ?? eventMonth,
          branch: eventPlant || undefined,
          day: eventForm.day,
          hour,
          minute,
          venue: eventForm.venue || null,
          agenda: eventForm.agenda || null,
        },
        credentials ?? undefined,
      );
    },
    onSuccess: () => {
      setActionMessage("Celebration details updated.");
      queryClient.invalidateQueries({ queryKey: ["celebration-detail", credentials, eventMonth, eventPlant] });
      queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
    },
    onError: (error: ApiError) => {
      const message = error.status === 401 ? "Authentication failed." : error.message;
      setActionMessage(message);
      if (error.status === 401) {
        setAuthError(message);
      }
    },
  });

  const handleAuthSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "").trim();
    if (!username || !password) {
      setAuthError("Username and password are required");
      return;
    }
    setAuthError(null);
    setCredentials({ username, password });
    setFilters((prev) => ({ ...prev, page: 1 }));
  };

  const handleLogout = () => {
    setCredentials(null);
    queryClient.removeQueries({ queryKey: ["invitees"] });
  };

  const totalRecords = inviteesQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / filters.pageSize));

  const handleExport = async () => {
    if (!credentials) return;
    try {
      const blob = await exportInvitees(
        {
          status: filters.status || undefined,
          channel: filters.channel || undefined,
          branch: filters.branch || undefined,
          department: filters.department || undefined,
          search: filters.search || undefined,
          month: monthFilter,
        },
        credentials,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "invitees.csv";
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setAuthError("Authentication failed. Please verify username and password.");
      } else {
        console.error(error);
      }
    }
  };

  const handleCelebrationSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateCelebrationMutation.mutate({ reset: false });
  };

  const handleCelebrationReset = () => {
    updateCelebrationMutation.mutate({ reset: true });
  };

  if (!credentials) {
    return (
      <section className="mx-auto max-w-md animate-scale-in">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-8 py-6 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <span className="text-3xl">🔐</span>
            </div>
            <h1 className="text-2xl font-bold text-white">Admin Login</h1>
            <p className="mt-2 text-sm text-primary-50">Enter your credentials to access the dashboard</p>
          </div>
          <form className="space-y-5 px-8 py-6" onSubmit={handleAuthSubmit}>
            <div>
              <label className="block text-sm font-semibold text-slate-700" htmlFor="username">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                className="mt-2 w-full rounded-lg border-2 border-slate-200 px-4 py-2.5 transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="mt-2 w-full rounded-lg border-2 border-slate-200 px-4 py-2.5 transition-all focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-100"
              />
            </div>
            {authError ? (
              <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
                {authError}
              </div>
            ) : null}
          <button
            type="submit"
            className="w-full rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition-all hover:from-primary-600 hover:to-primary-700 hover:shadow-glow"
          >
            Sign in
          </button>
        </form>
      </div>
      </section>
    );
  }

  const invitees = inviteesQuery.data?.items ?? [];
  const summary = summaryQuery.data;
  const branchOptions = Array.from(
    new Set<string>(
      [
        ...(summary?.branch_stats.map((stat) => stat.name) ?? []),
        ...invitees.map((invitee) => invitee.branch).filter((value): value is string => Boolean(value)),
      ].map((value) => value.trim()),
    ),
  ).filter((value) => value);
  const plantOptions = (() => {
    const normalized = new Set<string>();
    const remember = (value?: string | null) => {
      const trimmed = (value ?? "").trim();
      if (trimmed) {
        normalized.add(trimmed);
      }
    };
    (plantListQuery.data?.plants ?? []).forEach(remember);
    branchOptions.forEach(remember);
    remember(plantFilter);
    return Array.from(normalized).sort((a, b) => {
      const weightDiff = plantSortWeight(a) - plantSortWeight(b);
      if (weightDiff !== 0) {
        return weightDiff;
      }
      const labelA = getPlantLabel(a);
      const labelB = getPlantLabel(b);
      return labelA.localeCompare(labelB);
    });
  })();
  const sidebarSections = [
    { id: "overview", label: "Overview", helper: "Month snapshot" },
    { id: "celebration-settings", label: "Settings", helper: "Event schedule" },
    { id: "reminders", label: "Reminders", helper: "Manual triggers" },
    { id: "invitees", label: "Invitees", helper: "Attendance tracking" },
  ];

  const handleSidebarNavigate = (targetId: string) => {
    if (typeof document === "undefined") return;
    const element = document.getElementById(targetId);
    if (element) {
      setActiveSidebar(targetId);
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToTop = () => {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const departmentOptions = Array.from(
    new Set<string>(
      [
        ...(summary?.department_stats.map((stat) => stat.name) ?? []),
        ...invitees.map((invitee) => invitee.department).filter((value): value is string => Boolean(value)),
      ].map((value) => value.trim()),
    ),
  ).filter((value) => value);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-primary-50 via-white to-white px-6 py-5 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">Admin console</p>
        <h1 className="text-2xl font-bold text-slate-900">Celebration dashboard</h1>
        <p className="text-sm text-slate-600">Manage notifications, RSVPs, and event settings in one place.</p>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-64">
          <nav className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            {sidebarSections.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => handleSidebarNavigate(item.id)}
                className={clsx(
                  "w-full rounded-xl border px-4 py-3 text-left text-sm transition",
                  activeSidebar === item.id
                    ? "border-primary-200 bg-primary-50/70 text-primary-700 shadow-inner"
                    : "border-transparent hover:border-primary-100 hover:bg-primary-50/40",
                )}
              >
                <p className="font-semibold text-slate-900">{item.label}</p>
                <p className="text-xs text-slate-500">{item.helper}</p>
              </button>
            ))}
          </nav>
        </aside>
        <section id="overview" className="flex-1 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-700">Celebration cycle</p>
          <p className="text-xs text-slate-500">Choose the month and plant you want to manage</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthCalendarSelect
            value={monthFilter}
            onChange={(value) => {
              setMonthFilter(value);
              setFilters((prev) => ({ ...prev, page: 1 }));
            }}
          />
          <select
            value={plantFilter}
            onChange={(event) => setPlantFilter(event.target.value)}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="">All plants</option>
            {plantOptions.map((plant) => (
              <option key={plant || "all"} value={plant}>
                {plant ? getPlantLabel(plant) : "All plants"}
              </option>
            ))}
          </select>
        </div>
      </div>
      {isEventModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="border-b border-slate-100 bg-gradient-to-r from-primary-50/60 to-white px-6 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">Celebration schedule</p>
                  <h2 className="text-lg font-bold text-slate-900">Customize event details</h2>
                </div>
                <button
                  className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  onClick={() => setEventModalOpen(false)}
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="px-6 py-6">
              {celebrationDetailQuery.isLoading ? (
                <div className="text-center text-sm text-slate-500">Loading celebration details...</div>
              ) : celebrationDetailQuery.isError ? (
                <p className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-600">
                  Failed to load celebration detail.
                </p>
              ) : (
                <form className="space-y-5" onSubmit={handleCelebrationSubmit}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700" htmlFor="celebration-day">
                        Day of month
                      </label>
                      <input
                        id="celebration-day"
                        type="number"
                        min={1}
                        max={31}
                        value={eventForm.day}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setEventForm((prev) => ({
                            ...prev,
                            day: Number.isFinite(value) ? value : prev.day,
                          }));
                        }}
                        disabled={isCelebrationFormDisabled || updateCelebrationMutation.isPending}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:cursor-not-allowed disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700" htmlFor="celebration-time">
                        Start time
                      </label>
                      <input
                        id="celebration-time"
                        type="time"
                        value={eventForm.time}
                        onChange={(event) => setEventForm((prev) => ({ ...prev, time: event.target.value }))}
                        disabled={isCelebrationFormDisabled || updateCelebrationMutation.isPending}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:cursor-not-allowed disabled:bg-slate-50"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="celebration-venue">
                      Venue
                    </label>
                    <input
                      id="celebration-venue"
                      type="text"
                      value={eventForm.venue}
                      onChange={(event) => setEventForm((prev) => ({ ...prev, venue: event.target.value }))}
                      disabled={isCelebrationFormDisabled || updateCelebrationMutation.isPending}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:cursor-not-allowed disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="celebration-agenda">
                      Agenda / notes
                    </label>
                    <textarea
                      id="celebration-agenda"
                      rows={3}
                      value={eventForm.agenda}
                      onChange={(event) => setEventForm((prev) => ({ ...prev, agenda: event.target.value }))}
                      disabled={isCelebrationFormDisabled || updateCelebrationMutation.isPending}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:cursor-not-allowed disabled:bg-slate-50"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={isCelebrationFormDisabled || updateCelebrationMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:from-primary-600 hover:to-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {updateCelebrationMutation.isPending ? (
                        <>
                          <ArrowPathIcon className="h-4 w-4 animate-spin" />
                          Saving…
                        </>
                      ) : (
                        <>
                          💾 Save changes
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCelebrationReset}
                      disabled={isCelebrationFormDisabled || updateCelebrationMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      🔄 Reset to defaults
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      ) : null}
      {summary ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Birthdays this month" value={summary.birthdays_this_month} helper="All celebrants" />
            <SummaryCard
              label="Service awards"
              value={summary.awards_this_month}
              helper="3/5/10/15/20-year milestones"
            />
            <SummaryCard
              label="Invitations sent"
              value={summary.invitations_sent}
              helper={`Next celebration ${formatDateTime(summary.next_celebration_at)}`}
            />
            <SummaryCard
              label="Delivery success"
              value={formatPercent(summary.delivery_success_rate)}
              helper={`Next reminder ${formatDateTime(summary.next_reminder_at)}`}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <BranchStatTable title="Branch participation" stats={summary.branch_stats} />
            <BranchStatTable title="Department participation" stats={summary.department_stats} />
          </div>
        </>
      ) : summaryQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : null}
      {summaryQuery.isError ? (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">
          Failed to load celebration summary. Try refreshing after a moment.
        </p>
      ) : null}
      <div id="celebration-settings" className="overflow-visible rounded-xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 bg-gradient-to-r from-primary-50/50 to-white px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Celebration details</h2>
              <p className="text-sm text-slate-500">
                {formatMonthLabel(celebrationDetailQuery.data?.month_key ?? eventMonth)} · {eventPlant ? getPlantLabel(eventPlant) : "All plants"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEventModalOpen(true)}
              disabled={celebrationDetailQuery.isLoading}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:from-primary-600 hover:to-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Set event
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div className="flex flex-col gap-1 text-xs text-slate-500">
              <label htmlFor="celebration-month" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Month
              </label>
              <MonthCalendarSelect
                value={eventMonth}
                onChange={(value) => setEventMonth(value)}
                buttonClassName="w-full rounded-2xl border border-purple-300 bg-white px-4 py-2 text-sm font-semibold text-purple-700 shadow-[0_10px_40px_rgba(139,92,246,0.25)] transition focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 justify-between min-w-[190px]"
              />
            </div>
            <div className="flex flex-col gap-1 text-xs text-slate-500">
              <label htmlFor="celebration-plant" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Plant
              </label>
              <select
                id="celebration-plant"
                value={eventPlant}
                onChange={(event) => setEventPlant(event.target.value)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-200"
              >
                <option value="">All plants</option>
                {plantOptions.map((plant) => (
                  <option key={plant} value={plant}>
                    {getPlantLabel(plant)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="px-6 py-6">
          {celebrationDetailQuery.isLoading ? (
            <div className="text-center text-sm text-slate-500">Loading celebration details...</div>
          ) : celebrationDetailQuery.isError ? (
            <p className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-600">
              Failed to load celebration detail.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <SummaryPill label="Day" value={celebrationDetailQuery.data?.day.toString() ?? "--"} />
              <SummaryPill
                label="Time"
                value={
                  celebrationDetailQuery.data
                    ? `${String(celebrationDetailQuery.data.hour).padStart(2, "0")}:${String(
                        celebrationDetailQuery.data.minute,
                      ).padStart(2, "0")}`
                    : "--"
                }
              />
              <SummaryPill label="Venue" value={celebrationDetailQuery.data?.venue ?? "Not set"} className="sm:col-span-2" />
              <SummaryPill
                label="Agenda"
                value={celebrationDetailQuery.data?.agenda ?? "Share updates, awards, and team moments."}
                className="sm:col-span-2"
              />
            </div>
          )}
        </div>
      </div>
      <div id="invitees-card" className="flex flex-col gap-6 rounded-xl bg-white p-6 shadow-card border border-slate-200">
        <div id="reminders" className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Monthly Invitees</h1>
            <p className="text-sm text-slate-600">Track RSVP status, delivery history, and manage reminders.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => monthlyTriggerMutation.mutate()}
              disabled={monthlyTriggerMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-primary-200 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 transition-all hover:border-primary-300 hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowPathIcon className={clsx("h-4 w-4", monthlyTriggerMutation.isPending && "animate-spin")} />
              Run invites
            </button>
            <button
              onClick={() => reminderTriggerMutation.mutate()}
              disabled={reminderTriggerMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-primary-200 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 transition-all hover:border-primary-300 hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowPathIcon className={clsx("h-4 w-4", reminderTriggerMutation.isPending && "animate-spin")} />
              Run reminders
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
            >
              <ArrowDownTrayIcon className="h-4 w-4" /> Export CSV
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border-2 border-danger-200 bg-danger-50 px-4 py-2 text-sm font-semibold text-danger-700 transition-all hover:border-danger-300 hover:bg-danger-100"
            >
              <XMarkIcon className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>

        {actionMessage ? (
          <div className="animate-slide-down rounded-lg border border-primary-200 bg-gradient-to-r from-primary-50 to-primary-100/50 px-4 py-3 text-sm font-medium text-primary-700 shadow-sm">
            {actionMessage}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-5">
          <div className="md:col-span-2">
            <label className="sr-only" htmlFor="search">
              Search
            </label>
            <input
              id="search"
              type="search"
              placeholder="Search name or employee ID"
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, page: 1, search: event.target.value }))}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
            />
          </div>
          <select
            value={filters.status}
            onChange={(event) => setFilters((prev) => ({ ...prev, page: 1, status: event.target.value as Filters["status"] }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="">All RSVP statuses</option>
            <option value="attending">Attending</option>
            <option value="not_attending">Not attending</option>
            <option value="no_response">No response</option>
          </select>
          <select
            value={filters.channel}
            onChange={(event) => setFilters((prev) => ({ ...prev, page: 1, channel: event.target.value as Filters["channel"] }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="">All channels</option>
            <option value="sms">SMS</option>
            <option value="email">Email</option>
            <option value="none">Unreachable</option>
          </select>
          <select
            value={filters.branch}
            onChange={(event) => setFilters((prev) => ({ ...prev, page: 1, branch: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="">All branches</option>
            {plantOptions.map((branch) => (
              <option key={branch} value={branch}>
                {getPlantLabel(branch)}
              </option>
            ))}
          </select>
          <select
            value={filters.department}
            onChange={(event) => setFilters((prev) => ({ ...prev, page: 1, department: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <option value="">All departments</option>
            {departmentOptions.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span>Sort by</span>
            <select
              value={filters.sortBy}
              onChange={(event) => setFilters((prev) => ({ ...prev, sortBy: event.target.value as Filters["sortBy"] }))}
              className="rounded-md border border-slate-200 px-2 py-1 text-sm"
            >
              <option value="name">Name</option>
              <option value="rsvp_status">RSVP status</option>
              <option value="last_delivery_at">Last delivery</option>
            </select>
            <select
              value={filters.sortDir}
              onChange={(event) => setFilters((prev) => ({ ...prev, sortDir: event.target.value as Filters["sortDir"] }))}
              className="rounded-md border border-slate-200 px-2 py-1 text-sm"
            >
              <option value="asc">Asc</option>
              <option value="desc">Desc</option>
            </select>
          </div>
          <div className="ml-auto flex items-center gap-2 text-sm text-slate-600">
            Page {filters.page} of {totalPages}
            <button
              className="rounded-md border border-slate-200 px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              disabled={filters.page <= 1}
            >
              Prev
            </button>
            <button
              className="rounded-md border border-slate-200 px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => setFilters((prev) => ({ ...prev, page: Math.min(totalPages, prev.page + 1) }))}
              disabled={filters.page >= totalPages}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <div id="invitees" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-gradient-to-r from-slate-50 to-slate-100/50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-600">Employee</th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-600">Eligibility</th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-600">Channels</th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-600">Last delivery</th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-600">RSVP status</th>
              <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {invitees.map((invitee) => (
              <tr key={invitee.invitation_id} className="transition-all hover:bg-slate-50/80">
                <td className="px-6 py-4">
                  <div className="font-semibold text-slate-900">{invitee.name}</div>
                  <div className="text-xs text-slate-500">
                    {invitee.employee_code} · {invitee.branch || "Branch n/a"}
                  </div>
                  <div className="text-xs text-slate-400">{invitee.department || "Department n/a"}</div>
                </td>
                <td className="px-6 py-4 text-sm text-slate-600">{invitee.eligibility_reason}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {invitee.channel_available.map((channel: Channel) => (
                      <span key={channel} title={channel.toUpperCase()} className="transition-transform hover:scale-110">
                        {channelIcons[channel]}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4 text-xs text-slate-500">
                  {invitee.last_delivery_at ? new Date(invitee.last_delivery_at).toLocaleString() : "—"}
                </td>
                <td className="px-6 py-4">
                  <span className={clsx("inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold", statusColors[invitee.rsvp_status])}>
                    {invitee.rsvp_status.replace("_", " ")}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50"
                      onClick={() => setDetailId(invitee.invitation_id)}
                    >
                      <EyeIcon className="h-4 w-4" /> Details
                    </button>
                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-all hover:from-primary-600 hover:to-primary-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => resendMutation.mutate(invitee.invitation_id)}
                      disabled={pendingInviteeId === invitee.invitation_id}
                    >
                      <ArrowPathIcon className={clsx("h-4 w-4", pendingInviteeId === invitee.invitation_id && "animate-spin")} />
                      Resend
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {invitees.length === 0 && (
              <tr>
                <td className="px-6 py-12 text-center" colSpan={6}>
                  <div className="mx-auto mb-3 text-5xl">🔍</div>
                  <p className="text-sm font-medium text-slate-900">
                    {inviteesQuery.isLoading ? "Loading invitees..." : "No invitees found"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {!inviteesQuery.isLoading && "Try adjusting your filters or check back later"}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {authError ? <p className="text-sm text-rose-600">{authError}</p> : null}
      {inviteesQuery.isError && inviteesQuery.error.status !== 401 ? (
        <p className="text-sm text-rose-600">{inviteesQuery.error.message}</p>
      ) : null}

      {/* Detail Drawer */}
      {detailId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 py-8 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-2xl animate-scale-in overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-6 py-5">
              <h2 className="text-xl font-bold text-white">Invitee Details</h2>
              <p className="text-sm text-primary-50">Complete information and delivery history</p>
            </div>
            <button
              className="absolute right-4 top-4 rounded-lg bg-white/20 p-2 text-white backdrop-blur-sm transition-all hover:bg-white/30"
              onClick={() => setDetailId(null)}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
            <div className="max-h-[70vh] overflow-y-auto p-6">
              {inviteeDetailQuery.isLoading ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                  <ArrowPathIcon className="mr-2 h-5 w-5 animate-spin" />
                  Loading details…
                </div>
              ) : inviteeDetailQuery.data ? (
                <DetailContent detail={inviteeDetailQuery.data} />
              ) : (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-3 text-5xl">⚠️</div>
                  <p className="text-sm font-medium text-danger-600">Failed to load details.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
        </section>
      </div>
      {showScrollTop ? (
        <button
          type="button"
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 inline-flex items-center gap-2 rounded-full bg-primary-600 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-primary-700"
        >
          <ArrowUpIcon className="h-4 w-4" /> Back to top
        </button>
      ) : null}
    </div>
  );
}

function DetailContent({ detail }: { detail: InviteeDetail }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5">
        <h3 className="text-lg font-bold text-slate-900">{detail.invitee.name}</h3>
        <p className="mt-1 text-sm text-slate-600">Employee ID: {detail.invitee.employee_code}</p>
        <p className="mt-1 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary-100 px-2.5 py-1 text-xs font-semibold text-primary-700">
            ✨ {detail.invitee.eligibility_reason}
          </span>
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary-100 text-secondary-700">📞</span>
            Contact Information
          </h3>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-semibold text-slate-500">Phone</dt>
              <dd className="mt-0.5 text-slate-900">{detail.phone_number ?? "Not provided"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Email</dt>
              <dd className="mt-0.5 text-slate-900">{detail.email ?? "Not provided"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Branch</dt>
              <dd className="mt-0.5 text-slate-900">{detail.invitee.branch ?? "Not provided"}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Department</dt>
              <dd className="mt-0.5 text-slate-900">{detail.invitee.department ?? "Not provided"}</dd>
            </div>
          </dl>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 text-primary-700">📝</span>
            RSVP Status
          </h3>
          <div className="space-y-3 text-sm">
            <div>
              <dt className="font-semibold text-slate-500">Status</dt>
              <dd className="mt-1">
                <span className="inline-flex rounded-lg bg-success-100 px-2.5 py-1 text-xs font-semibold text-success-700 capitalize">
                  {detail.invitee.rsvp_status.replace("_", " ")}
                </span>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Last delivery</dt>
              <dd className="mt-0.5 text-slate-900">
                {detail.invitee.last_delivery_at ? new Date(detail.invitee.last_delivery_at).toLocaleString() : "—"}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Meal preference</dt>
              <dd className="mt-0.5 text-slate-900">{detail.meal_preference ?? "Not specified"}</dd>
            </div>
          </div>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning-100 text-warning-700">📬</span>
          Delivery History
        </h3>
        <div className="max-h-64 space-y-3 overflow-y-auto">
          {detail.delivery_logs.length === 0 ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-2 text-3xl">📭</div>
              <p className="text-sm text-slate-500">No delivery attempts yet.</p>
            </div>
          ) : (
            detail.delivery_logs.map((log) => (
              <div key={log.id} className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 transition-all hover:bg-slate-50">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium">{new Date(log.created_at).toLocaleString()}</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-semibold capitalize">
                    {log.channel === "email" && "✉️"}
                    {log.channel === "sms" && "📱"}
                    {log.channel}
                  </span>
                </div>
                <div className="mt-2 text-sm font-semibold capitalize text-slate-700">{log.status}</div>
                {log.detail ? <div className="mt-1 text-xs text-slate-600">{log.detail}</div> : null}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, helper }: { label: string; value: string | number; helper?: string }) {
  const getIcon = () => {
    if (label.includes("Birthdays")) return "🎂";
    if (label.includes("awards")) return "🏆";
    if (label.includes("Invitations")) return "✉️";
    if (label.includes("success")) return "📊";
    return "📌";
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/50 p-6 shadow-card transition-all duration-300 hover:shadow-soft hover:-translate-y-0.5">
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-primary-100/50 blur-2xl transition-all duration-300 group-hover:bg-primary-200/50" />
      <div className="relative">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
            {helper ? <p className="mt-2 text-xs text-slate-500">{helper}</p> : null}
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 text-2xl shadow-lg">
            {getIcon()}
          </div>
        </div>
      </div>
    </div>
  );
}

function BranchStatTable({ title, stats }: { title: string; stats: BranchStat[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      </div>
      {stats.length === 0 ? (
        <div className="px-6 py-8 text-center">
          <div className="mx-auto mb-2 text-4xl">📊</div>
          <p className="text-sm text-slate-500">No invitees yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Group</th>
                <th className="px-6 py-3 text-center">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-success-500" />
                    Attending
                  </span>
                </th>
                <th className="px-6 py-3 text-center">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-danger-500" />
                    Not attending
                  </span>
                </th>
                <th className="px-6 py-3 text-center">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-warning-500" />
                    No response
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {stats.map((stat) => (
                <tr key={stat.name} className="transition-colors hover:bg-slate-50/50">
                  <td className="px-6 py-3 font-medium text-slate-900">{stat.name}</td>
                  <td className="px-6 py-3 text-center">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-success-50 text-sm font-semibold text-success-700">
                      {stat.attending}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-danger-50 text-sm font-semibold text-danger-700">
                      {stat.not_attending}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-warning-50 text-sm font-semibold text-warning-700">
                      {stat.no_response}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SummaryPill({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={clsx("rounded-xl border border-slate-100 bg-slate-50 px-4 py-3", className)}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default AdminPage;
