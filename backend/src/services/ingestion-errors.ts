/** Typed API failures for ingestion resolution (PDF, URL, etc.). */

export class IngestionResolutionError extends Error {
  readonly code: string;
  readonly httpStatus: number;

  constructor(code: string, message: string, httpStatus = 501) {
    super(message);
    this.name = "IngestionResolutionError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}
