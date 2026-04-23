/**
 * Re-exports form option lists for Upload & Ingestion (categories, tags, etc.).
 * Keeps UI imports decoupled from the legacy `data/mocks/*` path.
 */
export {
  authorityLevelOptions,
  courseModuleTagOptions,
  examProgramTagOptions,
  priorityLevelOptions,
  sourceCategoryOptions,
  specialtyOptions,
  topicTagOptions,
} from "@/data/mocks/upload-ingestion";
