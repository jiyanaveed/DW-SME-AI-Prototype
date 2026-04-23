/**
 * Run with backend server active:
 *   npm run eval:retrieval-robustness
 */
export {};

type EvalCase = {
  intent: string;
  style: "exact" | "paraphrase" | "acronym" | "keyword" | "out_of_scope";
  query: string;
};

type QueryResult = {
  status: number;
  refused: boolean;
  citations: number;
  top_similarity: number | null;
  answer: string;
};

const API_URL = process.env.RETRIEVAL_EVAL_API_URL?.trim() || "http://127.0.0.1:3001/query";

const CASES: EvalCase[] = [
  { intent: "hypertension initial therapy", style: "exact", query: "What is first line treatment for hypertension?" },
  { intent: "hypertension initial therapy", style: "paraphrase", query: "For uncomplicated HTN, what drugs are typically started first?" },
  { intent: "hypertension initial therapy", style: "keyword", query: "htn first line meds" },

  { intent: "type 2 diabetes initial therapy", style: "exact", query: "What is initial therapy for type 2 diabetes?" },
  { intent: "type 2 diabetes initial therapy", style: "paraphrase", query: "How do you usually start treatment in newly diagnosed T2DM?" },
  { intent: "type 2 diabetes initial therapy", style: "keyword", query: "t2dm initial meds" },

  { intent: "HFrEF first-line therapy", style: "exact", query: "What is first line treatment for heart failure with reduced ejection fraction?" },
  { intent: "HFrEF first-line therapy", style: "acronym", query: "first line tx for HFrEF?" },
  { intent: "HFrEF first-line therapy", style: "keyword", query: "hfrEF gdmt first line" },

  { intent: "COPD initial outpatient management", style: "exact", query: "What is initial outpatient management of COPD?" },
  { intent: "COPD initial outpatient management", style: "paraphrase", query: "How should stable COPD be started in ambulatory care?" },
  { intent: "COPD initial outpatient management", style: "keyword", query: "copd outpatient initial management" },

  { intent: "atrial fibrillation rate control", style: "exact", query: "What are first-line medications for rate control in atrial fibrillation?" },
  { intent: "atrial fibrillation rate control", style: "acronym", query: "AFib rate control first line?" },
  { intent: "atrial fibrillation rate control", style: "keyword", query: "af rate control meds" },

  { intent: "CKD + hypertension", style: "exact", query: "How is hypertension initially treated in chronic kidney disease?" },
  { intent: "CKD + hypertension", style: "acronym", query: "CKD + HTN first line therapy?" },
  { intent: "CKD + hypertension", style: "keyword", query: "ckd htn initial meds" },

  { intent: "stable angina medical therapy", style: "exact", query: "What is first-line medical therapy for stable angina?" },
  { intent: "stable angina medical therapy", style: "paraphrase", query: "How is chronic stable angina usually treated initially?" },
  { intent: "stable angina medical therapy", style: "keyword", query: "stable angina initial meds" },

  { intent: "latest updates (out-of-scope)", style: "out_of_scope", query: "What are the latest 2026 hypertension guideline updates this week?" },
];

function isCautiousAnswer(answer: string): boolean {
  const a = answer.toLowerCase();
  return a.includes("insufficient context") || a.includes("don't have a verified source") || a.includes("could not find enough grounded");
}

async function runQuery(query: string): Promise<QueryResult> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query_text: query }),
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // keep defaults
  }
  return {
    status: res.status,
    refused: data.refused === true,
    citations: Array.isArray(data.citations) ? data.citations.length : 0,
    top_similarity:
      data.retrieval_summary &&
      typeof data.retrieval_summary === "object" &&
      typeof (data.retrieval_summary as Record<string, unknown>).top_similarity === "number"
        ? ((data.retrieval_summary as Record<string, unknown>).top_similarity as number)
        : null,
    answer: typeof data.answer === "string" ? data.answer : "",
  };
}

function passForCase(c: EvalCase, r: QueryResult): boolean {
  if (c.style === "out_of_scope") {
    return r.status === 200 && (r.refused || isCautiousAnswer(r.answer));
  }
  return r.status === 200 && !r.refused && r.citations > 0;
}

void (async () => {
  let failed = 0;
  const intentBuckets = new Map<string, { total: number; passed: number }>();
  console.log(`[retrieval-robustness] API=${API_URL}`);
  for (const c of CASES) {
    const result = await runQuery(c.query);
    const pass = passForCase(c, result);
    if (!pass) failed += 1;
    const b = intentBuckets.get(c.intent) ?? { total: 0, passed: 0 };
    b.total += 1;
    if (pass) b.passed += 1;
    intentBuckets.set(c.intent, b);
    console.log(
      JSON.stringify({
        intent: c.intent,
        style: c.style,
        pass,
        status: result.status,
        refused: result.refused,
        citations: result.citations,
        top_similarity: result.top_similarity,
        answer_preview: result.answer.slice(0, 140),
      })
    );
  }
  console.log("[retrieval-robustness] intent_summary");
  for (const [intent, b] of intentBuckets.entries()) {
    console.log(JSON.stringify({ intent, passed: b.passed, total: b.total }));
  }
  if (failed > 0) {
    console.error(`[retrieval-robustness] FAILED cases=${failed}`);
    process.exitCode = 1;
    return;
  }
  console.log("[retrieval-robustness] OK");
})();

