import type { FormEvent } from "react";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { CelebrationInfo, RSVPSubmitBody, RSVPSubmitResponse, RSVPValidation } from "../api/client";
import { fetchRsvpEvent, submitRsvp, validateRsvp } from "../api/client";
import { useSearchParams } from "react-router-dom";

const mealOptions = [
  { value: "", label: "Select a preference" },
  { value: "regular", label: "Regular" },
  { value: "halal", label: "Halal" },
  { value: "vegetarian", label: "Vegetarian" },
];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
const formatTime = (value: string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function RsvpPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const validationQuery = useQuery<RSVPValidation, Error>({
    queryKey: ["rsvp", token],
    enabled: Boolean(token),
    queryFn: () => validateRsvp(token),
    retry: false,
  });

  const eventInfoQuery = useQuery<CelebrationInfo, Error>({
    queryKey: ["rsvp-event"],
    enabled: !token,
    queryFn: () => fetchRsvpEvent(),
    retry: 1,
  });

  const submitMutation = useMutation<RSVPSubmitResponse, Error, RSVPSubmitBody>({
    mutationFn: submitRsvp,
    onSuccess: (data) => {
      const preferenceText = data.meal_preference ? ` Meal preference: ${data.meal_preference}.` : "";
      setMessage(`Thanks! Your RSVP is recorded as ${data.status.replace("_", " ")}.${preferenceText}`);
      setFormError(null);
    },
    onError: (error) => {
      setFormError(error.message || "Failed to submit RSVP");
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>, celebration: CelebrationInfo | undefined) => {
    event.preventDefault();
    setMessage(null);
    setFormError(null);
    if (!celebration) {
      setFormError("Event details not available yet. Please try again later.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const attending = formData.get("attending") === "yes";
    const employeeCode = String(formData.get("employee_code") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    if (!employeeCode) {
      setFormError("Employee ID is required.");
      return;
    }
    if (!name) {
      setFormError("Name is required.");
      return;
    }
    submitMutation.mutate({
      token: token || undefined,
      month_key: celebration.month,
      name,
      employee_code: employeeCode,
      attending,
      meal_preference: String(formData.get("meal_preference") ?? "") || undefined,
    });
  };

  if (token && validationQuery.isLoading) {
    return <Loader />;
  }

  if (!token && eventInfoQuery.isLoading) {
    return <Loader />;
  }

  if (token && (validationQuery.isError || !validationQuery.data)) {
    return (
      <div className="mx-auto max-w-lg animate-scale-in">
        <div className="overflow-hidden rounded-2xl border border-danger-200 bg-white shadow-soft">
          <div className="bg-gradient-to-r from-danger-500 to-danger-600 px-8 py-8 text-center text-white">
            <div className="mx-auto mb-3 text-5xl">⚠️</div>
            <h1 className="text-2xl font-bold">Invalid or expired link</h1>
            <p className="mt-2 text-sm text-danger-50">Please contact the celebrations team for a new RSVP link.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!token && eventInfoQuery.isError) {
    return (
      <div className="mx-auto max-w-lg animate-scale-in">
        <div className="overflow-hidden rounded-2xl border border-danger-200 bg-white shadow-soft">
          <div className="px-8 py-8 text-center">
            <div className="mx-auto mb-3 text-5xl">🛠️</div>
            <h1 className="text-2xl font-bold text-slate-900">Event not ready</h1>
            <p className="mt-2 text-sm text-slate-600">We’re preparing the next celebration. Try again later or contact HR.</p>
          </div>
        </div>
      </div>
    );
  }

  const validationData = validationQuery.data;
  const celebration = token ? validationData?.celebration : eventInfoQuery.data;
  const attendeeName = validationData?.employee_name || "";
  const attendeeCode = validationData?.employee_code || "";
  const greetingName = attendeeName || "there";

  return (
    <div className="mx-auto max-w-2xl animate-fade-in space-y-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-soft">
        <div className="px-8 py-10 text-center">
          <div className="mx-auto mb-4 text-6xl">🎉</div>
          <h1 className="text-3xl font-bold">You're invited!</h1>
          <p className="mt-3 text-lg text-primary-50">
            Hello, <span className="font-semibold">{greetingName}</span> — celebrate with us!
          </p>
          {!token ? (
            <p className="mt-2 text-sm text-primary-100">Enter your employee ID below to RSVP for the upcoming celebration.</p>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 bg-gradient-to-r from-secondary-50/60 to-white px-6 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="text-2xl">📅</span> Celebration details
          </h2>
        </div>
        {celebration ? (
          <div className="grid gap-4 p-6 sm:grid-cols-2">
            <DetailTile icon="📆" label="Date" value={formatDate(celebration.celebration_at)} />
            <DetailTile icon="⏰" label="Time" value={formatTime(celebration.celebration_at)} />
            <div className="sm:col-span-2">
              <DetailTile
                icon="📍"
                label="Venue"
                value={celebration.venue ?? "Venue will be announced soon"}
                helper={celebration.agenda ?? "Full agenda shared closer to the event."}
              />
            </div>
          </div>
        ) : (
          <div className="p-6 text-sm text-slate-500">Event details will be announced soon.</div>
        )}
      </div>

      <form
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-card"
        onSubmit={(event) => handleSubmit(event, celebration)}
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">RSVP form</p>
          <h2 className="text-2xl font-bold text-slate-900">Let us know if you'll be there</h2>
          <p className="text-sm text-slate-600">
            Submit once and you can always come back to update your response before the celebration.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            id="name"
            label="Name"
            defaultValue={attendeeName}
            placeholder="e.g. Taylor Kim"
            readOnly={Boolean(token)}
            required
          />
          <InputField
            id="employee_code"
            label="Employee ID"
            defaultValue={attendeeCode}
            placeholder="e.g. E001"
            readOnly={Boolean(token)}
            required
          />
        </div>

        {token ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <StaticField label="Branch" value={validationData?.branch ?? "—"} />
            <StaticField label="Department" value={validationData?.department ?? "—"} />
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-600">
            We’ll match your ID with our employee list to keep the RSVP records accurate. Please double-check your entry.
          </p>
        )}

        <div>
          <label className="text-sm font-medium text-slate-700" htmlFor="meal_preference">
            Meal preference
          </label>
          <div className="relative mt-1">
            <select
              id="meal_preference"
              name="meal_preference"
              defaultValue={validationData?.meal_preference ?? ""}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm shadow-inner focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
            >
              {mealOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400">⌄</span>
          </div>
        </div>

        <fieldset className="rounded-2xl border border-slate-200 p-5">
          <legend className="text-sm font-semibold text-slate-700">Will you attend?</legend>
          <label className="mt-3 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700 shadow-inner">
            <input type="radio" name="attending" value="yes" defaultChecked className="h-4 w-4 text-primary-600 focus:ring-primary-500" />
            Yes, I’ll be there
          </label>
          <label className="mt-2 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700 shadow-inner">
            <input type="radio" name="attending" value="no" className="h-4 w-4 text-primary-600 focus:ring-primary-500" />
            No, I can’t make it
          </label>
        </fieldset>

        <button
          type="submit"
          disabled={submitMutation.isPending}
          className="w-full rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-primary transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitMutation.isPending ? "Submitting…" : "Submit RSVP"}
        </button>

        {formError ? <p className="text-sm text-danger-600">{formError}</p> : null}
        {message ? <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p> : null}
      </form>
    </div>
  );
}

function DetailTile({ icon, label, value, helper }: { icon: string; label: string; value: string; helper?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-lg font-semibold text-slate-900">{value}</p>
        {helper ? <p className="mt-1 text-sm text-slate-600">{helper}</p> : null}
      </div>
    </div>
  );
}

function InputField({
  id,
  label,
  defaultValue,
  placeholder,
  readOnly,
  required,
}: {
  id: string;
  label: string;
  defaultValue?: string;
  placeholder?: string;
  readOnly?: boolean;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        defaultValue={defaultValue}
        placeholder={placeholder}
        readOnly={readOnly}
        required={required}
        className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-inner focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
      />
    </div>
  );
}

function StaticField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-medium text-slate-900">{value}</p>
    </div>
  );
}

function Loader() {
  return (
    <div className="mx-auto flex max-w-md items-center justify-center rounded-lg border border-slate-200 bg-white p-8 shadow-sm text-sm text-slate-600">
      Loading…
    </div>
  );
}

export default RsvpPage;
