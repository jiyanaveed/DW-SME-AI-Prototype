/** Form option lists for Upload & Ingestion UI (static labels/values). */

export const sourceCategoryOptions = [
  { value: "fact_textbook", label: "Fact Source (Textbook)" },
  { value: "guideline", label: "Guideline Source" },
  { value: "internal_dw_sme", label: "Internal DW-SME Knowledge" },
  { value: "behaviour_training", label: "Behaviour Training Source" },
] as const;

/** Must match backend `AUTHORITY_LEVELS_DESC` (strongest → weakest). */
export const authorityLevelOptions = ["Highest", "High", "Medium", "Low"] as const;

export type AuthorityLevel = (typeof authorityLevelOptions)[number];

export const priorityLevelOptions = [
  { value: "1", label: "P1 — Critical" },
  { value: "2", label: "P2 — High" },
  { value: "3", label: "P3 — Standard" },
  { value: "4", label: "P4 — Low" },
  { value: "5", label: "P5 — Deferred" },
] as const;

export const examProgramTagOptions = [
  "USMLE Step 1",
  "USMLE Step 2 CK",
  "USMLE Step 3",
  "UKMLA",
  "MCCQE Part I",
  "Board review — Cardiology",
  "Board review — Internal Medicine",
] as const;

export const courseModuleTagOptions = [
  "CVS — Year 2",
  "Respiratory — Year 2",
  "Endocrine — Clerkship",
  "Acute care — Bootcamp",
  "Communication skills",
  "Evidence-based medicine",
] as const;

export const topicTagOptions = [
  "Hypertension",
  "Heart failure",
  "Diabetes mellitus",
  "Acute coronary syndrome",
  "Anticoagulation",
  "Infective endocarditis",
  "Chest pain evaluation",
] as const;

export const specialtyOptions = [
  { value: "", label: "— None —" },
  { value: "cardiology", label: "Cardiology" },
  { value: "internal_medicine", label: "Internal Medicine" },
  { value: "endocrinology", label: "Endocrinology" },
  { value: "emergency", label: "Emergency Medicine" },
  { value: "family", label: "Family Medicine" },
  { value: "neurology", label: "Neurology" },
  { value: "other", label: "Other / Multidisciplinary" },
] as const;
