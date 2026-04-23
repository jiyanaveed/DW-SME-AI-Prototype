export type SourceCategory = "Fact" | "Guideline" | "Internal DW-SME" | "Behaviour";

export type AuthorityLevel = "Highest" | "High" | "Medium" | "Low";

export type SourceStatus = "active" | "inactive";

/** Pipeline state for CMS display — mock only */
export type IngestionStatus = "indexed" | "processing" | "queued" | "failed" | "stale";

export type MockSourceRow = {
  id: string;
  name: string;
  category: SourceCategory;
  authorityLevel: AuthorityLevel;
  /** Lower number = higher operational priority in retrieval ordering (mock). */
  retrievalPriority: number;
  status: SourceStatus;
  version: string;
  examTags: string[];
  ingestionStatus: IngestionStatus;
};

export const mockSources: MockSourceRow[] = [
  {
    id: "src-1",
    name: "Harrison's Principles of Internal Medicine (excerpt)",
    category: "Fact",
    authorityLevel: "Highest",
    retrievalPriority: 1,
    status: "active",
    version: "2024.2",
    examTags: ["ABIM", "CK", "internal medicine"],
    ingestionStatus: "indexed",
  },
  {
    id: "src-2",
    name: "National specialty board exam blueprint",
    category: "Internal DW-SME",
    authorityLevel: "Medium",
    retrievalPriority: 3,
    status: "active",
    version: "2025.1",
    examTags: ["board", "blueprint", "sampling"],
    ingestionStatus: "indexed",
  },
  {
    id: "src-3",
    name: "Society clinical practice guideline — cardiology",
    category: "Guideline",
    authorityLevel: "High",
    retrievalPriority: 2,
    status: "active",
    version: "2023.4",
    examTags: ["ACGME", "cardiology", "lipids"],
    ingestionStatus: "stale",
  },
  {
    id: "src-4",
    name: "Communication skills coaching pack",
    category: "Behaviour",
    authorityLevel: "Low",
    retrievalPriority: 5,
    status: "inactive",
    version: "2022.1",
    examTags: ["communication", "OSCE"],
    ingestionStatus: "indexed",
  },
  {
    id: "src-5",
    name: "Infectious disease rapid reference",
    category: "Fact",
    authorityLevel: "Highest",
    retrievalPriority: 1,
    status: "active",
    version: "2024.1",
    examTags: ["ID", "USMLE", "antibiotics"],
    ingestionStatus: "processing",
  },
  {
    id: "src-6",
    name: "Preventive services compendium (draft import)",
    category: "Guideline",
    authorityLevel: "High",
    retrievalPriority: 2,
    status: "active",
    version: "2024.0-draft",
    examTags: ["preventive", "USPSTF"],
    ingestionStatus: "queued",
  },
  {
    id: "src-7",
    name: "Legacy lecture PDF bundle",
    category: "Internal DW-SME",
    authorityLevel: "Medium",
    retrievalPriority: 4,
    status: "active",
    version: "2019.3",
    examTags: ["legacy", "archive"],
    ingestionStatus: "failed",
  },
];

export const sourceCategories: SourceCategory[] = ["Fact", "Guideline", "Internal DW-SME", "Behaviour"];

export const sourceStatusesFilter: { value: "all" | SourceStatus; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
