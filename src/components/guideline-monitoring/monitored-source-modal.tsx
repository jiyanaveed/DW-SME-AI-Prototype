"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import type { MonitoredGuidelineSource } from "@/data/mocks/guidelines";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
export type MonitoredSourceFormValues = {
  source_name: string;
  organization: string;
  source_url: string;
  specialty_tags: string;
  refresh_schedule: string;
  timezone: string;
  auto_ingest_on_change: boolean;
  active: boolean;
};

const emptyForm: MonitoredSourceFormValues = {
  source_name: "",
  organization: "",
  source_url: "https://",
  specialty_tags: "",
  refresh_schedule: "Daily 4:00 AM",
  timezone: "UTC",
  auto_ingest_on_change: false,
  active: true,
};

function sourceToForm(s: MonitoredGuidelineSource): MonitoredSourceFormValues {
  return {
    source_name: s.source_name,
    organization: s.organization,
    source_url: s.source_url,
    specialty_tags: s.specialty_tags.join(", "),
    refresh_schedule: s.refresh_schedule ?? s.refresh_schedule_label.split(" (")[0] ?? "Daily 4:00 AM",
    timezone: s.timezone ?? "UTC",
    auto_ingest_on_change: s.auto_ingest_on_change,
    active: s.active ?? s.monitoring_status === "active",
  };
}

type Props = {
  open: boolean;
  mode: "add" | "edit";
  initial?: MonitoredGuidelineSource | null;
  onClose: () => void;
  onSubmit: (values: MonitoredSourceFormValues) => void | Promise<void>;
};

export function MonitoredSourceModal({ open, mode, initial, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<MonitoredSourceFormValues>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    if (mode === "edit" && initial) setForm(sourceToForm(initial));
    else setForm(emptyForm);
  }, [open, mode, initial]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;

  const submit = async () => {
    setSubmitError(null);
    setBusy(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[1px]" aria-hidden onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gm-src-modal-title"
        className="fixed left-1/2 top-1/2 z-[70] w-[min(100%,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-background p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="gm-src-modal-title" className="text-lg font-semibold text-foreground">
              {mode === "add" ? "Add monitored source" : "Edit monitored source"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Separate from bulk document ingestion — this registers a trusted guideline publisher URL for scheduled
              checks.
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </Button>
        </div>

        <div className="max-h-[min(70vh,520px)] space-y-3 overflow-y-auto pr-1">
          <Field label="Source name">
            <Input
              value={form.source_name}
              onChange={(e) => setForm((f) => ({ ...f, source_name: e.target.value }))}
              placeholder="e.g. NICE guidance & pathways"
            />
          </Field>
          <Field label="Organization">
            <Input
              value={form.organization}
              onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
              placeholder="Publishing body"
            />
          </Field>
          <Field label="URL">
            <Input
              value={form.source_url}
              onChange={(e) => setForm((f) => ({ ...f, source_url: e.target.value }))}
              placeholder="https://"
              className="font-mono text-xs"
            />
          </Field>
          <Field label="Specialty tags (comma-separated)">
            <Input
              value={form.specialty_tags}
              onChange={(e) => setForm((f) => ({ ...f, specialty_tags: e.target.value }))}
              placeholder="Cardiology, Diabetes, …"
            />
          </Field>
          <Field label="Refresh schedule">
            <Input
              value={form.refresh_schedule}
              onChange={(e) => setForm((f) => ({ ...f, refresh_schedule: e.target.value }))}
              placeholder="Daily 4:00 AM"
            />
          </Field>
          <Field label="Timezone">
            <Input
              value={form.timezone}
              onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
              placeholder="Europe/London, UTC, …"
            />
          </Field>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/20 px-3 py-2">
            <div>
              <p className="text-sm font-medium text-foreground">Auto-ingest on change</p>
              <p className="text-[10px] text-muted-foreground">After review, optional governed ingestion handoff</p>
            </div>
            <Switch
              checked={form.auto_ingest_on_change}
              onCheckedChange={(v) => setForm((f) => ({ ...f, auto_ingest_on_change: v }))}
              aria-label="Auto-ingest on change"
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/20 px-3 py-2">
            <div>
              <p className="text-sm font-medium text-foreground">Active monitoring</p>
              <p className="text-[10px] text-muted-foreground">Off = paused (no scheduled checks)</p>
            </div>
            <Switch
              checked={form.active}
              onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))}
              aria-label="Active monitoring"
            />
          </div>
        </div>

        {submitError ? (
          <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-foreground" role="alert">
            {submitError}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={busy}>
            {busy ? "Saving…" : mode === "add" ? "Add source" : "Save changes"}
          </Button>
        </div>
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
