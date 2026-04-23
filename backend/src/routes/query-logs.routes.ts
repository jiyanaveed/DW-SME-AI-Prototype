/**
 * Query logs API (Phase 3.3)
 *
 *   curl -s http://localhost:3001/query-logs | jq .
 */
import { Router } from "express";

import { getQueryLogs } from "../services/logging.service";

export const queryLogsRouter = Router();

queryLogsRouter.get("/", async (_req, res, next) => {
  try {
    const logs = await getQueryLogs();
    res.status(200).json(logs);
  } catch (e) {
    next(e);
  }
});
