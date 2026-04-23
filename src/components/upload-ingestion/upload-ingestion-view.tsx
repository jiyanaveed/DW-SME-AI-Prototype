"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, FileUp, Link2, Shield } from "lucide-react";

import { CheckboxMultiSelect } from "@/components/upload-ingestion/checkbox-multi-select";
import { IngestionStatusPanel } from "@/components/upload-ingestion/ingestion-status-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  authorityLevelOptions,
  courseModuleTagOptions,
  examProgramTagOptions,
  priorityLevelOptions,
  sourceCategoryOptions,
  specialtyOptions,
  topicTagOptions,
} from "@/config/upload-ingestion-form-options";
import {
  fetchIngestionJobs,
  isValidGovernedUrl,
  submitPdfIngestion,
  submitIngestion,
  type IngestionApiFailure,
  type IngestionSubmitSuccess,
} from "@/lib/ingestion-api";
import type { IngestionJobDisplay } from "@/lib/ingestion-job-display";
import { moduleCardClass, moduleCardHeaderBorderClass, moduleSelectFieldClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

const labelClass = "text-xs font-medium text-muted-foreground";
const inputClass = "h-10";
const textareaClass =
  "flex min-h-[88px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function SectionBadge({ n }: { n: number }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold tabular-nums text-primary">
      {n}
    </span>
  );
}

function isIngestionApiFailure(e: unknown): e is IngestionApiFailure {
  return typeof e === "object" && e !== null && "status" in e && "message" in e;
}

type IngestionFormType = "pdf" | "url" | "text";

function getCategoryLabel(categoryValue: string): string {
  return sourceCategoryOptions.find((o) => o.value === categoryValue)?.label ?? categoryValue;
}

const DEFAULT_CATEGORY = sourceCategoryOptions[0]?.value ?? "fact_textbook";
const DEFAULT_PRIORITY =
  priorityLevelOptions[2]?.value ?? priorityLevelOptions[0]?.value ?? "3";

function upsertLatestJob(
  previous: IngestionJobDisplay[],
  latest: IngestionJobDisplay
): IngestionJobDisplay[] {
  const withoutLatest = previous.filter((job) => job.id !== latest.id);
  return [latest, ...withoutLatest];
}

export function UploadIngestionView() {
  const [liveJobs, setLiveJobs] = useState<IngestionJobDisplay[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);

  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [sourceName, setSourceName] = useState("");
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORY);
  const [authority, setAuthority] = useState<(typeof authorityLevelOptions)[number]>("High");
  const [priority, setPriority] = useState<string>(DEFAULT_PRIORITY);
  const [version, setVersion] = useState("");
  const [pubDate, setPubDate] = useState("");
  const [active, setActive] = useState(true);

  const [examTags, setExamTags] = useState<Set<string>>(new Set());
  const [courseTags, setCourseTags] = useState<Set<string>>(new Set());
  const [topicTags, setTopicTags] = useState<Set<string>>(new Set());
  const [specialty, setSpecialty] = useState("");

  const [ingestionType, setIngestionType] = useState<IngestionFormType>("text");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfStorageRef, setPdfStorageRef] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [urlNote, setUrlNote] = useState("");
  const [ingestionTextBody, setIngestionTextBody] = useState("");

  const [dragOver, setDragOver] = useState(false);

  const [adminNotes, setAdminNotes] = useState("");
  const [specialHandling, setSpecialHandling] = useState("");

  const refreshJobs = useCallback(async () => {
    setJobsError(null);
    try {
      const jobs = await fetchIngestionJobs();
      setLiveJobs(jobs);
    } catch (e) {
      setJobsError(e instanceof Error ? e.message : "Failed to load ingestion jobs");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setJobsLoading(true);
      setJobsError(null);
      try {
        const jobs = await fetchIngestionJobs();
        if (!cancelled) setLiveJobs(jobs);
      } catch (e) {
        if (!cancelled) setJobsError(e instanceof Error ? e.message : "Failed to load ingestion jobs");
      } finally {
        if (!cancelled) setJobsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setPdfFile(f);
  }, []);

  const onFilePick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setPdfFile(f);
  }, []);

  const handleSubmit = useCallback(async () => {
    setSubmitError(null);
    setSubmitNotice(null);

    const name = sourceName.trim();
    if (!name) {
      setSubmitError("Source name is required.");
      return;
    }

    const categoryLabel = getCategoryLabel(category);
    const priorityNum = Number.parseInt(priority, 10);
    if (!Number.isInteger(priorityNum)) {
      setSubmitError("Priority must be an integer.");
      return;
    }

    setSubmitLoading(true);
    try {
      let result: IngestionSubmitSuccess;

      if (ingestionType === "text") {
        result = await submitIngestion({
          type: "text",
          name,
          category: categoryLabel,
          authority_level: authority,
          priority: priorityNum,
          text: ingestionTextBody,
        });
      } else if (ingestionType === "url") {
        const url = sourceUrl.trim();
        if (!isValidGovernedUrl(url)) {
          setSubmitError("Enter a valid http(s) URL (matches backend rules).");
          return;
        }
        result = await submitIngestion({
          type: "url",
          name,
          category: categoryLabel,
          authority_level: authority,
          priority: priorityNum,
          url,
        });
      } else {
        if (!pdfFile) {
          setSubmitError("Choose a PDF file.");
          return;
        }
        const lower = pdfFile.name.toLowerCase();
        if (!lower.endsWith(".pdf") && pdfFile.type !== "application/pdf") {
          setSubmitError("File must be a PDF (name ends with .pdf or MIME application/pdf).");
          return;
        }
        const ref = pdfStorageRef.trim();
        const fd = new FormData();
        fd.append("type", "pdf");
        fd.append("name", name);
        fd.append("category", categoryLabel);
        fd.append("authority_level", authority);
        fd.append("priority", String(priorityNum));
        fd.append("file_name", pdfFile.name);
        fd.append("mime_type", "application/pdf");
        fd.append("byte_length", String(pdfFile.size));
        fd.append("pdf_file", pdfFile, pdfFile.name);
        if (ref) fd.append("storage_ref", ref);
        result = await submitPdfIngestion(fd);
      }
      const extra =
        result.ingestionType === "text"
          ? `${result.chunkCount} chunk(s) indexed.`
          : result.ingestionType
            ? `Type: ${result.ingestionType}.`
            : "";
      setSubmitNotice(`Ingestion completed. ${extra}`.trim());
      setLiveJobs((previous) => upsertLatestJob(previous, result.job));
      await refreshJobs();
    } catch (e) {
      if (isIngestionApiFailure(e)) {
        const suffix = e.code ? ` [${e.code}]` : "";
        const kind = e.ingestion_type ? ` (${e.ingestion_type})` : "";
        if (e.status === 400) {
          setSubmitError(`${e.message}${kind}${suffix}`);
        } else {
          setSubmitError(`${e.message || `Request failed (${e.status})`}${kind}${suffix}`);
        }
      } else {
        setSubmitError(e instanceof Error ? e.message : "Network or unexpected error");
      }
      await refreshJobs();
    } finally {
      setSubmitLoading(false);
    }
  }, [
    authority,
    category,
    ingestionTextBody,
    ingestionType,
    pdfFile,
    pdfStorageRef,
    priority,
    refreshJobs,
    sourceName,
    sourceUrl,
  ]);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[1fr_400px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card className={cn(moduleCardClass, "overflow-hidden")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "space-y-3 pb-4")}>
            <div className="flex items-start gap-3">
              <SectionBadge n={1} />
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">Source information</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  Register provenance and classification. The API receives name, category, authority level, and
                  priority; additional fields stay local until backend metadata support expands.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-4 pb-6 sm:px-6">
            <div className="space-y-1.5">
              <label htmlFor="ui-source-name" className={labelClass}>
                Source name
              </label>
              <Input
                id="ui-source-name"
                className={inputClass}
                placeholder="e.g. ESC Heart Failure Guidelines 2024"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="ui-category" className={labelClass}>
                  Source category
                </label>
                <select
                  id="ui-category"
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {sourceCategoryOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ui-authority" className={labelClass}>
                  Authority level
                </label>
                <select
                  id="ui-authority"
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                  value={authority}
                  onChange={(e) => setAuthority(e.target.value as (typeof authorityLevelOptions)[number])}
                >
                  {authorityLevelOptions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="ui-priority" className={labelClass}>
                  Priority level
                </label>
                <select
                  id="ui-priority"
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {priorityLevelOptions.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ui-version" className={labelClass}>
                  Version / edition <span className="font-normal text-muted-foreground/80">(not persisted)</span>
                </label>
                <Input
                  id="ui-version"
                  className={inputClass}
                  placeholder="e.g. 2024.3 / 3rd ed."
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <div className="space-y-1.5">
                <label htmlFor="ui-pubdate" className={labelClass}>
                  Publication date <span className="font-normal text-muted-foreground/80">(not persisted)</span>
                </label>
                <Input
                  id="ui-pubdate"
                  type="date"
                  className={cn(inputClass, "font-mono text-sm tabular-nums")}
                  value={pubDate}
                  onChange={(e) => setPubDate(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/15 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">Source status</p>
                  <p className="text-xs text-muted-foreground">{active ? "Active in retrieval" : "Inactive — excluded"}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Not sent on ingest yet (source registry integration pending).</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{active ? "Active" : "Inactive"}</span>
                  <Switch
                    id="ui-active"
                    checked={active}
                    onCheckedChange={setActive}
                    aria-label="Toggle whether source is active for retrieval"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(moduleCardClass, "overflow-hidden")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "space-y-3 pb-4")}>
            <div className="flex items-start gap-3">
              <SectionBadge n={2} />
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">Tags & context</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  Map this source to exam programs, curriculum, and clinical topics (saved locally until tags are in the ingest
                  contract).
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 px-4 pb-6 sm:px-6">
            <CheckboxMultiSelect
              id="exam-tags"
              label="Exam program tags"
              options={examProgramTagOptions}
              selected={examTags}
              onChange={setExamTags}
            />
            <CheckboxMultiSelect
              id="course-tags"
              label="Course / module tags"
              options={courseModuleTagOptions}
              selected={courseTags}
              onChange={setCourseTags}
            />
            <CheckboxMultiSelect
              id="topic-tags"
              label="Topic tags"
              options={topicTagOptions}
              selected={topicTags}
              onChange={setTopicTags}
            />
            <div className="space-y-1.5">
              <label htmlFor="ui-specialty" className={labelClass}>
                Specialty <span className="font-normal text-muted-foreground/80">(optional)</span>
              </label>
              <select
                id="ui-specialty"
                className={cn(moduleSelectFieldClass, "md:min-w-0")}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              >
                {specialtyOptions.map((o) => (
                  <option key={o.value || "none"} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(moduleCardClass, "overflow-hidden")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "space-y-3 pb-4")}>
            <div className="flex items-start gap-3">
              <SectionBadge n={3} />
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-lg font-semibold tracking-tight">Ingestion payload</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  Choose how content is supplied. Requests use POST /ingestion with type <code className="text-xs">pdf</code>,{" "}
                  <code className="text-xs">url</code>, or <code className="text-xs">text</code>.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-4 pb-6 sm:px-6">
            <div
              className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/20 p-1 sm:grid-cols-3"
              role="tablist"
              aria-label="Ingestion type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={ingestionType === "text"}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  ingestionType === "text"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setIngestionType("text")}
              >
                <FileText className="size-4 shrink-0" aria-hidden />
                Text
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ingestionType === "url"}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  ingestionType === "url"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setIngestionType("url")}
              >
                <Link2 className="size-4 shrink-0" aria-hidden />
                URL
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ingestionType === "pdf"}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  ingestionType === "pdf"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setIngestionType("pdf")}
              >
                <FileUp className="size-4 shrink-0" aria-hidden />
                PDF
              </button>
            </div>

            {ingestionType === "text" ? (
              <div className="space-y-1.5">
                <label htmlFor="ui-ingest-text" className={labelClass}>
                  Document text
                </label>
                <textarea
                  id="ui-ingest-text"
                  className={cn(textareaClass, "min-h-[200px] font-mono text-sm")}
                  placeholder="Paste or type the full document body. Blank paragraphs split chunks server-side."
                  value={ingestionTextBody}
                  onChange={(e) => setIngestionTextBody(e.target.value)}
                />
              </div>
            ) : null}

            {ingestionType === "url" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="ui-url" className={labelClass}>
                    Source URL
                  </label>
                  <Input
                    id="ui-url"
                    type="url"
                    className={cn(inputClass, "font-mono text-sm")}
                    placeholder="https://www.example.org/guideline"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ui-url-desc" className={labelClass}>
                    Reference note <span className="font-normal text-muted-foreground/80">(not persisted)</span>
                  </label>
                  <textarea
                    id="ui-url-desc"
                    className={textareaClass}
                    placeholder="Internal note — not sent to the API."
                    value={urlNote}
                    onChange={(e) => setUrlNote(e.target.value)}
                  />
                </div>
              </div>
            ) : null}

            {ingestionType === "pdf" ? (
              <div className="space-y-4">
                <p className={labelClass}>PDF file</p>
                <div
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  className={cn(
                    "rounded-lg border-2 border-dashed px-4 py-10 text-center transition-colors",
                    dragOver
                      ? "border-primary/50 bg-primary/[0.06]"
                      : "border-muted-foreground/25 bg-muted/10"
                  )}
                >
                  <FileUp className="mx-auto size-9 text-muted-foreground/80" aria-hidden />
                  <p className="mt-3 text-sm font-medium text-foreground">Drag and drop PDF here</p>
                  <p className="mt-1 text-xs text-muted-foreground">File is uploaded via request payload for extraction.</p>
                  {pdfFile ? (
                    <p className="mt-3 truncate text-xs font-mono text-primary">{pdfFile.name}</p>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">No file selected</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" }),
                      "relative inline-flex cursor-pointer"
                    )}
                  >
                    Browse files
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onChange={onFilePick}
                    />
                  </label>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ui-storage-ref" className={labelClass}>
                    Storage reference <span className="font-normal text-muted-foreground/80">(optional)</span>
                  </label>
                  <Input
                    id="ui-storage-ref"
                    className={cn(inputClass, "font-mono text-sm")}
                    placeholder="e.g. s3://bucket/key/doc.pdf"
                    value={pdfStorageRef}
                    onChange={(e) => setPdfStorageRef(e.target.value)}
                    autoComplete="off"
                  />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className={cn(moduleCardClass, "overflow-hidden")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "space-y-3 pb-4")}>
            <div className="flex items-start gap-3">
              <SectionBadge n={4} />
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <Shield className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 space-y-1">
                  <CardTitle className="text-lg font-semibold tracking-tight">Governance notes</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    Optional instructions for reviewers (not sent to the backend).
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-4 pb-6 sm:px-6">
            <div className="space-y-1.5">
              <label htmlFor="ui-admin-notes" className={labelClass}>
                Admin notes
              </label>
              <textarea
                id="ui-admin-notes"
                className={textareaClass}
                placeholder="Internal rationale, approval ticket, or SME contact…"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ui-special-handling" className={labelClass}>
                Special handling instructions
              </label>
              <textarea
                id="ui-special-handling"
                className={textareaClass}
                placeholder="Redaction rules, appendix-only indexing, defer embedding…"
                value={specialHandling}
                onChange={(e) => setSpecialHandling(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {submitNotice ? (
          <p className="rounded-md border border-emerald-500/25 bg-emerald-500/[0.08] px-3 py-2 text-sm leading-relaxed text-foreground">
            {submitNotice}
          </p>
        ) : null}
        {submitError ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/[0.06] px-3 py-2 text-sm leading-relaxed text-foreground">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-border pt-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Requests use the real backend API at{" "}
            <span className="font-mono text-[11px]">
              {(process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:3001") + "/ingestion"}
            </span>{" "}
            and{" "}
            <span className="font-mono text-[11px]">
              {(process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:3001") + "/ingestion-jobs"}
            </span>
            . Refresh jobs after submit.
          </p>
          <Button type="button" className="w-full sm:w-auto" onClick={handleSubmit} disabled={submitLoading}>
            {submitLoading ? "Submitting…" : "Submit ingestion"}
          </Button>
        </div>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
        <IngestionStatusPanel
          jobs={liveJobs}
          loading={jobsLoading}
          loadError={jobsError}
        />
      </aside>
    </div>
  );
}
