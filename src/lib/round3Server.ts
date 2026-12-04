import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import {
  ROUND3_MCQS,
  EXAM_WINDOW_START_ISO,
  EXAM_WINDOW_END_ISO,
  ASSESSMENT_DURATION_MINUTES,
} from "@/data/round3QuestionsPublic";

const LOBBY_EARLY_MINUTES = 15;

export function getExamWindowStatus(graceSecondsAfterEnd = 0) {
  const now = Date.now();
  const startMs = Date.parse(EXAM_WINDOW_START_ISO);
  const lobbyOpenMs = startMs - LOBBY_EARLY_MINUTES * 60 * 1000;
  const endMs = Date.parse(EXAM_WINDOW_END_ISO);

  if (now < lobbyOpenMs) {
    return {
      phase: "BEFORE_WINDOW" as const,
      inLobbyWindow: false,
      now,
      startMs,
      endMs,
      secondsUntilStart: Math.ceil((startMs - now) / 1000),
      remainingSeconds: ASSESSMENT_DURATION_MINUTES * 60,
    };
  }
  if (now < startMs) {
    return {
      phase: "BEFORE_WINDOW" as const,
      inLobbyWindow: true,
      now,
      startMs,
      endMs,
      secondsUntilStart: Math.max(1, Math.ceil((startMs - now) / 1000)),
      remainingSeconds: ASSESSMENT_DURATION_MINUTES * 60,
    };
  }
  if (now > endMs + graceSecondsAfterEnd * 1000) {
    return {
      phase: "AFTER_WINDOW" as const,
      inLobbyWindow: false,
      now,
      startMs,
      endMs,
      secondsUntilStart: 0,
      remainingSeconds: 0,
    };
  }
  return {
    phase: "OPEN" as const,
    inLobbyWindow: false,
    now,
    startMs,
    endMs,
    secondsUntilStart: 0,
    remainingSeconds: Math.max(1, Math.floor((endMs - now) / 1000)),
  };
}

export interface ApprovedCandidate {
  regId: string;
  name: string;
  email: string;
  role: string;
  isPreview?: boolean;
}

export const APPROVED_CANDIDATES: Record<string, ApprovedCandidate> = {
  "12518293": {
    regId: "12518293",
    name: "Anuj Bhardwaj",
    email: "anujbhardwaj817@gmail.com",
    role: "Frontend Web Developer",
  },
  "12507855": {
    regId: "12507855",
    name: "Tushar Verma",
    email: "tusharverma400@gmail.com",
    role: "Frontend Web Developer",
  },
  "12507990": {
    regId: "12507990",
    name: "Satya Prakash Shukla",
    email: "satyanaini2001@gmail.com",
    role: "Frontend Web Developer",
  },
  "12521045": {
    regId: "12521045",
    name: "Abhishek Tiwari",
    email: "abhishektiwari07191@gmail.com",
    role: "Frontend Web Developer",
  },
  "12523712": {
    regId: "12523712",
    name: "Tulsi Kumari",
    email: "tulsisinghrajput2004@gmail.com",
    role: "Frontend Web Developer",
  },
  "12519235": {
    regId: "12519235",
    name: "Harsh Sharma",
    email: "harshbh8112@gmail.com",
    role: "Frontend Web Developer",
  },
  "10000001": {
    regId: "10000001",
    name: "Founder Preview (Sandline Admin)",
    email: "sandlinestudio.in@sandline.store",
    role: "Founder Preview Mode",
    isPreview: true,
  },
};

// Server-only Answer Key (0-indexed option numbers, 2 marks per MCQ = 30 total)
export const MCQ_ANSWER_KEY: Record<number, number> = {
  1: 1,
  2: 3,
  3: 2,
  4: 1,
  5: 1,
  6: 0,
  7: 2,
  8: 1,
  9: 1,
  10: 2,
  11: 2,
  12: 2,
  13: 2,
  14: 2,
  15: 1,
};

export interface ProctorViolationLog {
  timestamp: string;
  type: string;
  detail: string;
}

export interface WebcamSnapshotEntry {
  timestamp: string;
  reason: "initial" | "periodic" | "violation" | "submit";
  dataUrl: string;
  note?: string;
}

export interface StoredAssessmentPayload {
  regId: string;
  candidateName: string;
  candidateEmail: string;
  role: string;
  status: "started" | "submitted" | "auto_submitted_violation" | "auto_submitted_timeout";
  startedAt: string;
  submittedAt?: string;
  durationSeconds?: number;
  idCardDataUrl?: string;
  idCardFileName?: string;
  rulesAcceptedAt?: string;
  webcamEnabled?: boolean;
  webcamConsentAt?: string;
  latestSnapshotDataUrl?: string;
  latestSnapshotAt?: string;
  webcamSnapshots?: WebcamSnapshotEntry[];
  mcqAnswers?: Record<number, number>;
  mcqCorrectCount?: number;
  mcqScore?: number;
  mcqMaxScore?: number;
  codingAnswers?: {
    code1Language: "python" | "cpp";
    code1Source: string;
    code1PassedCases?: number;
    code1TotalCases?: number;
    code2Language: "python" | "cpp";
    code2Source: string;
    code2PassedCases?: number;
    code2TotalCases?: number;
  };
  violationCount: number;
  violations: ProctorViolationLog[];
  userAgent?: string;
  submissionId?: string;
}

const MAX_WEBCAM_SNAPSHOTS = 12;

export function isValidSnapshotDataUrl(dataUrl: string): boolean {
  return (
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl) &&
    dataUrl.length <= 280_000
  );
}

/**
 * Append a webcam snapshot while capping row size in Supabase: keeps initial,
 * violation, and submit evidence frames first, trimming oldest periodic frames.
 */
export function appendWebcamSnapshot(
  existing: WebcamSnapshotEntry[] | undefined,
  entry: WebcamSnapshotEntry
): WebcamSnapshotEntry[] {
  const list = [...(existing || []), entry];
  if (list.length <= MAX_WEBCAM_SNAPSHOTS) return list;

  const pinned = list.filter((s, idx) => idx === 0 || s.reason !== "periodic");
  const periodic = list.filter((s, idx) => idx !== 0 && s.reason === "periodic");
  const remainingSlots = Math.max(0, MAX_WEBCAM_SNAPSHOTS - pinned.length);
  const keptPeriodic = remainingSlots > 0 ? periodic.slice(-remainingSlots) : [];

  return [...pinned.slice(-MAX_WEBCAM_SNAPSHOTS), ...keptPeriodic].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://rstczvqfjiqoshlaabgy.supabase.co";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_Fnm-5bXoTSnhzJnfUMzaYw_pCXPvY7_";

export function getAssessmentSupabase() {
  return createClient(supabaseUrl, supabaseKey);
}

const TOKEN_SECRET =
  process.env.ADMIN_PASSWORD || process.env.RESEND_API_KEY || "sandline_r3_proctor_secret_2026";

export function verifyCandidateCredentials(regIdInput: string, passwordInput: string): ApprovedCandidate | null {
  const regId = (regIdInput || "").trim();
  const password = (passwordInput || "").trim();
  const candidate = APPROVED_CANDIDATES[regId];
  if (!candidate) return null;

  const expectedPassword = `${regId}@sandline.in`;
  if (password.toLowerCase() !== expectedPassword.toLowerCase()) {
    return null;
  }
  return candidate;
}

export function signSessionToken(regId: string, issuedAt: number): string {
  const payload = `${regId}:${issuedAt}`;
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
  return `${payload}:${sig}`;
}

export function verifySessionToken(token: string, expectedRegId: string): boolean {
  if (!token) return false;
  const parts = token.split(":");
  if (parts.length !== 3) return false;
  const [regId, issuedAtStr, sig] = parts;
  if (regId !== expectedRegId) return false;
  const issuedAt = Number(issuedAtStr);
  if (!Number.isFinite(issuedAt)) return false;
  // Valid for 6 hours
  if (Date.now() - issuedAt > 6 * 60 * 60 * 1000) return false;
  const expectedSig = crypto.createHmac("sha256", TOKEN_SECRET).update(`${regId}:${issuedAt}`).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
}

export interface ServerTestCase {
  id: number;
  isSample: boolean;
  input: string;
  expectedOutput: string;
}

export const CODING_TEST_CASES: Record<string, ServerTestCase[]> = {
  "code-1": [
    { id: 1, isSample: true, input: "5 100\n34 70 22 60 48", expectedOutput: "94" },
    { id: 2, isSample: true, input: "3 40\n25 30 35", expectedOutput: "-1" },
    { id: 3, isSample: false, input: "6 50\n10 25 25 40 15 35", expectedOutput: "50" },
    {
      id: 4,
      isSample: false,
      input: "4 3000000000\n1500000000 1400000000 2000000000 1000000000",
      expectedOutput: "3000000000",
    },
    { id: 5, isSample: false, input: "2 20\n10 10", expectedOutput: "20" },
  ],
  "code-2": [
    { id: 1, isSample: true, input: "6 3\n1 -1 2 3 -2 2", expectedOutput: "4" },
    { id: 2, isSample: true, input: "3 2\n1 1 1", expectedOutput: "2" },
    { id: 3, isSample: false, input: "5 0\n0 0 1 -1 0", expectedOutput: "10" },
    { id: 4, isSample: false, input: "4 -5\n-2 -3 -1 -4", expectedOutput: "2" },
    { id: 5, isSample: false, input: "4 7\n3 7 -2 2", expectedOutput: "2" },
  ],
};

export interface TestCaseVerdict {
  caseId: number;
  isSample: boolean;
  passed: boolean;
  status: string;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  errorMessage?: string;
  timeMs?: string;
}

function normalizeOutput(str: string | null | undefined): string {
  return String(str || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export function signCodePassToken(regId: string, questionId: string, passedCount: number, totalCount: number) {
  const payload = `${regId}:${questionId}:${passedCount}:${totalCount}`;
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
  return `${payload}:${sig}`;
}

export function verifyCodePassToken(
  token: string | undefined,
  expectedRegId: string,
  expectedQuestionId: string
): { valid: boolean; passedCount: number; totalCount: number } {
  if (!token) return { valid: false, passedCount: 0, totalCount: 5 };
  const parts = token.split(":");
  if (parts.length !== 5) return { valid: false, passedCount: 0, totalCount: 5 };
  const [regId, questionId, passedStr, totalStr, sig] = parts;
  if (regId !== expectedRegId || questionId !== expectedQuestionId) {
    return { valid: false, passedCount: 0, totalCount: 5 };
  }
  const passedCount = Number(passedStr);
  const totalCount = Number(totalStr);
  if (!Number.isFinite(passedCount) || !Number.isFinite(totalCount)) {
    return { valid: false, passedCount: 0, totalCount: 5 };
  }
  const expectedSig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(`${regId}:${questionId}:${passedCount}:${totalCount}`)
    .digest("hex");
  if (sig.length !== expectedSig.length) return { valid: false, passedCount: 0, totalCount: 5 };
  const valid = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  return { valid, passedCount, totalCount };
}

async function runBatchWithJudge0(
  cases: ServerTestCase[],
  language: "python" | "cpp",
  sourceCode: string
): Promise<TestCaseVerdict[] | null> {
  const languageId = language === "cpp" ? 54 : 71;
  try {
    const createRes = await fetch("https://ce.judge0.com/submissions/batch?base64_encoded=false", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissions: cases.map((tc) => ({
          language_id: languageId,
          source_code: sourceCode,
          stdin: tc.input,
        })),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!createRes.ok) return null;
    const tokensData = (await createRes.json()) as { token?: string }[];
    const tokens = tokensData.map((t) => t.token).filter(Boolean) as string[];
    if (tokens.length !== cases.length) return null;

    let subs: any[] = [];
    for (let attempt = 0; attempt < 14; attempt++) {
      await new Promise((r) => setTimeout(r, attempt === 0 ? 700 : 750));
      const pollRes = await fetch(
        `https://ce.judge0.com/submissions/batch?tokens=${tokens.join(",")}&base64_encoded=false`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!pollRes.ok) continue;
      const pollJson = await pollRes.json();
      subs = pollJson?.submissions || [];
      const allDone = subs.length === cases.length && subs.every((s) => s?.status?.id > 2);
      if (allDone) break;
    }

    if (subs.length !== cases.length || subs.some((s) => !s?.status || s.status.id <= 2)) {
      return null;
    }

    return cases.map((tc, i) => {
      const sub = subs[i];
      const statusId = sub.status.id;
      const statusDesc = sub.status.description || "Error";
      const actual = normalizeOutput(sub.stdout);
      const expected = normalizeOutput(tc.expectedOutput);
      const passed = statusId === 3 && actual === expected;
      const errMsg = sub.compile_output || sub.stderr || sub.message || "";

      return {
        caseId: tc.id,
        isSample: tc.isSample,
        passed,
        status: passed ? "Passed" : statusId === 3 ? "Wrong Answer" : statusDesc,
        ...(tc.isSample
          ? {
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              actualOutput: actual,
            }
          : {}),
        ...(errMsg ? { errorMessage: String(errMsg).slice(0, 500) } : {}),
        timeMs: sub.time ? `${Math.round(Number(sub.time) * 1000)}ms` : undefined,
      };
    });
  } catch {
    return null;
  }
}

async function runCasesWithGodbolt(
  cases: ServerTestCase[],
  language: "python" | "cpp",
  sourceCode: string
): Promise<TestCaseVerdict[] | null> {
  const compilerId = language === "cpp" ? "g142" : "python312";
  try {
    const results = await Promise.all(
      cases.map(async (tc): Promise<TestCaseVerdict> => {
        const res = await fetch(`https://godbolt.org/api/compiler/${compilerId}/compile`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            source: sourceCode,
            options: {
              userArguments: language === "cpp" ? "-O2 -std=c++17" : "",
              executeParameters: { stdin: tc.input },
              compilerOptions: { executorRequest: true },
            },
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) throw new Error(`Godbolt HTTP ${res.status}`);
        const data = await res.json();
        const compileCode = data?.buildResult?.code ?? 0;
        const compileErr = (data?.buildResult?.stderr || [])
          .map((l: any) => l.text)
          .join("\n");
        if (compileCode !== 0 || !data.didExecute) {
          return {
            caseId: tc.id,
            isSample: tc.isSample,
            passed: false,
            status: "Compilation Error",
            errorMessage: (compileErr || "Compilation failed").slice(0, 500),
            ...(tc.isSample ? { input: tc.input, expectedOutput: tc.expectedOutput, actualOutput: "" } : {}),
          };
        }

        const actual = normalizeOutput((data.stdout || []).map((l: any) => l.text).join("\n"));
        const stderr = (data.stderr || []).map((l: any) => l.text).join("\n");
        const expected = normalizeOutput(tc.expectedOutput);
        const passed = data.code === 0 && !data.timedOut && actual === expected;

        return {
          caseId: tc.id,
          isSample: tc.isSample,
          passed,
          status: data.timedOut
            ? "Time Limit Exceeded"
            : data.code !== 0
            ? "Runtime Error"
            : passed
            ? "Passed"
            : "Wrong Answer",
          ...(tc.isSample
            ? {
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: actual,
              }
            : {}),
          ...(stderr ? { errorMessage: stderr.slice(0, 500) } : {}),
          timeMs: data.execTime !== undefined ? `${data.execTime}ms` : undefined,
        };
      })
    );
    return results;
  } catch {
    return null;
  }
}

export async function runCodingTestCases(
  questionId: string,
  language: "python" | "cpp",
  sourceCode: string
) {
  const cases = CODING_TEST_CASES[questionId];
  if (!cases) {
    throw new Error("Invalid coding question ID.");
  }

  let verdicts = await runBatchWithJudge0(cases, language, sourceCode);
  let runner = "Judge0 CE";
  if (!verdicts) {
    verdicts = await runCasesWithGodbolt(cases, language, sourceCode);
    runner = "Compiler Explorer";
  }

  if (!verdicts) {
    throw new Error("Code execution sandbox temporarily busy. Please click Run & Verify again.");
  }

  const passedCount = verdicts.filter((v) => v.passed).length;
  return {
    verdicts,
    passedCount,
    totalCount: cases.length,
    allPassed: passedCount === cases.length,
    runner,
  };
}

export function gradeMcqAnswers(mcqAnswers: Record<number, number>) {
  let correctCount = 0;
  for (const q of ROUND3_MCQS) {
    const selected = mcqAnswers?.[q.id];
    if (typeof selected === "number" && selected === MCQ_ANSWER_KEY[q.id]) {
      correctCount += 1;
    }
  }
  return {
    correctCount,
    totalQuestions: ROUND3_MCQS.length,
    score: correctCount * 2,
    maxScore: ROUND3_MCQS.length * 2,
  };
}

const PRODUCT_PREFIX = "R3_ASSESSMENT:";

export async function getRecordByRegId(regId: string) {
  const sb = getAssessmentSupabase();
  const { data, error } = await sb
    .from("notify_requests")
    .select("*")
    .eq("product_id", `${PRODUCT_PREFIX}${regId}`)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error || !data || data.length === 0) return null;
  try {
    const parsed: StoredAssessmentPayload = JSON.parse(data[0].phone || "{}");
    return { rowId: data[0].id as string, createdAt: data[0].created_at as string, payload: parsed };
  } catch {
    return null;
  }
}

export async function getAllAssessmentRecords() {
  const sb = getAssessmentSupabase();
  const { data, error } = await sb
    .from("notify_requests")
    .select("*")
    .like("product_id", `${PRODUCT_PREFIX}%`)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data
    .map((row: any) => {
      try {
        const parsed: StoredAssessmentPayload = JSON.parse(row.phone || "{}");
        return { rowId: row.id as string, createdAt: row.created_at as string, payload: parsed };
      } catch {
        return null;
      }
    })
    .filter(Boolean) as { rowId: string; createdAt: string; payload: StoredAssessmentPayload }[];
}

export async function saveAssessmentRecord(
  regId: string,
  candidateEmail: string,
  payload: StoredAssessmentPayload,
  existingRowId?: string
) {
  const sb = getAssessmentSupabase();
  const serialized = JSON.stringify(payload);

  if (existingRowId) {
    const { error } = await sb
      .from("notify_requests")
      .update({
        email: candidateEmail,
        phone: serialized,
        status: payload.status,
      })
      .eq("id", existingRowId);
    if (error) throw new Error(error.message);
    return existingRowId;
  }

  const { data, error } = await sb
    .from("notify_requests")
    .insert({
      product_id: `${PRODUCT_PREFIX}${regId}`,
      email: candidateEmail,
      phone: serialized,
      status: payload.status,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  return data?.id as string;
}

export async function deleteAssessmentRecord(rowId: string) {
  const sb = getAssessmentSupabase();
  const { error } = await sb.from("notify_requests").delete().eq("id", rowId);
  if (error) throw new Error(error.message);
}

export async function sendAssessmentReportEmail(payload: StoredAssessmentPayload) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "Missing RESEND_API_KEY" };

  const fromEmail = process.env.EMAIL_FROM || "Sandline Studio <sandlinestudio.in@sandline.store>";
  const escapeHtml = (str: string) =>
    (str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const attachments: { filename: string; content: string }[] = [];
  if (payload.idCardDataUrl && payload.idCardDataUrl.includes("base64,")) {
    const base64Content = payload.idCardDataUrl.split("base64,")[1];
    const ext = payload.idCardDataUrl.includes("image/png") ? "png" : "jpg";
    attachments.push({
      filename: `${payload.regId}_${payload.candidateName.replace(/\s+/g, "_")}_ID_Card.${ext}`,
      content: base64Content,
    });
  }
  if (payload.latestSnapshotDataUrl && payload.latestSnapshotDataUrl.includes("base64,")) {
    const snapBase64 = payload.latestSnapshotDataUrl.split("base64,")[1];
    attachments.push({
      filename: `${payload.regId}_${payload.candidateName.replace(/\s+/g, "_")}_Latest_Webcam.jpg`,
      content: snapBase64,
    });
  }

  const violationRows =
    payload.violations.length > 0
      ? payload.violations
          .map(
            (v, i) =>
              `<li><strong>#${i + 1} [${escapeHtml(v.type)}]</strong> (${new Date(v.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}): ${escapeHtml(v.detail)}</li>`
          )
          .join("")
      : "<li>No proctoring violations recorded.</li>";

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 720px; color: #1B2420; line-height: 1.5;">
    <div style="background: #1B2420; color: #FFFFFF; padding: 18px 24px; border-radius: 8px 8px 0 0;">
      <div style="color: #C5A866; font-size: 11px; letter-spacing: 2px; font-weight: 700;">SANDLINE STUDIO • ROUND 3 TECHNICAL ASSESSMENT</div>
      <h2 style="margin: 6px 0 0; font-size: 20px;">${escapeHtml(payload.candidateName)} (${escapeHtml(payload.regId)})</h2>
    </div>
    <div style="border: 1px solid #E2E8F0; border-top: none; padding: 20px 24px; border-radius: 0 0 8px 8px; background: #FFFFFF;">
      <p><strong>Submission ID:</strong> ${escapeHtml(payload.submissionId || "")}<br/>
      <strong>Status:</strong> ${escapeHtml(payload.status)}<br/>
      <strong>MCQ Score:</strong> <span style="font-size: 16px; font-weight: 700; color: #0E4B4A;">${payload.mcqScore ?? 0} / ${payload.mcqMaxScore ?? 30}</span> (${payload.mcqCorrectCount ?? 0} / ${ROUND3_MCQS.length} correct)<br/>
      <strong>Time Taken:</strong> ${Math.round((payload.durationSeconds || 0) / 60)} mins (${payload.durationSeconds || 0} sec)<br/>
      <strong>Webcam Snapshots Captured:</strong> ${payload.webcamSnapshots?.length ?? 0} (${payload.webcamEnabled ? "Webcam Verified" : "No Webcam Data"})<br/>
      <strong>Proctor Violations:</strong> <span style="color: ${payload.violationCount > 0 ? "#C53030" : "#059669"}; font-weight: 700;">${payload.violationCount}</span></p>

      <h3 style="margin-top: 20px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">Proctoring Log</h3>
      <ul style="font-size: 13px;">${violationRows}</ul>

      <h3 style="margin-top: 20px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">Coding Question 1 (${escapeHtml(payload.codingAnswers?.code1Language || "python")} — Passed ${payload.codingAnswers?.code1PassedCases ?? 0}/${payload.codingAnswers?.code1TotalCases ?? 5} Cases)</h3>
      <pre style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 6px; font-size: 12px; overflow-x: auto; white-space: pre-wrap;">${escapeHtml(payload.codingAnswers?.code1Source || "(No code submitted)")}</pre>

      <h3 style="margin-top: 20px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">Coding Question 2 (${escapeHtml(payload.codingAnswers?.code2Language || "python")} — Passed ${payload.codingAnswers?.code2PassedCases ?? 0}/${payload.codingAnswers?.code2TotalCases ?? 5} Cases)</h3>
      <pre style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 6px; font-size: 12px; overflow-x: auto; white-space: pre-wrap;">${escapeHtml(payload.codingAnswers?.code2Source || "(No code submitted)")}</pre>

      <p style="font-size: 12px; color: #64748B; margin-top: 20px;">University ID card image is attached with this email and archived in /admin/assessments.</p>
    </div>
  </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: ["sandlinestudio.in@sandline.store", "sandlinestore@gmail.com"],
        subject: `[Round 3 Submission] ${payload.candidateName} (${payload.regId}) — MCQ ${payload.mcqScore ?? 0}/${payload.mcqMaxScore ?? 30} | Violations: ${payload.violationCount}`,
        html,
        ...(attachments.length > 0 ? { attachments } : {}),
      }),
    });
    const data = await res.json();
    return { sent: res.ok, id: data?.id };
  } catch (err: any) {
    return { sent: false, reason: err?.message };
  }
}
