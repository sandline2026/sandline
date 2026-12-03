import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import {
  ROUND3_MCQS,
  EXAM_WINDOW_START_ISO,
  EXAM_WINDOW_END_ISO,
  ASSESSMENT_DURATION_MINUTES,
} from "@/data/round3QuestionsPublic";

export function getExamWindowStatus(graceSecondsAfterEnd = 0) {
  const now = Date.now();
  const startMs = Date.parse(EXAM_WINDOW_START_ISO);
  const endMs = Date.parse(EXAM_WINDOW_END_ISO);

  if (now < startMs) {
    return {
      phase: "BEFORE_WINDOW" as const,
      now,
      startMs,
      endMs,
      remainingSeconds: ASSESSMENT_DURATION_MINUTES * 60,
    };
  }
  if (now > endMs + graceSecondsAfterEnd * 1000) {
    return {
      phase: "AFTER_WINDOW" as const,
      now,
      startMs,
      endMs,
      remainingSeconds: 0,
    };
  }
  return {
    phase: "OPEN" as const,
    now,
    startMs,
    endMs,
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
  mcqAnswers?: Record<number, number>;
  mcqCorrectCount?: number;
  mcqScore?: number;
  mcqMaxScore?: number;
  codingAnswers?: {
    code1Language: "python" | "cpp";
    code1Source: string;
    code2Language: "python" | "cpp";
    code2Source: string;
  };
  violationCount: number;
  violations: ProctorViolationLog[];
  userAgent?: string;
  submissionId?: string;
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
      <strong>Proctor Violations:</strong> <span style="color: ${payload.violationCount > 0 ? "#C53030" : "#059669"}; font-weight: 700;">${payload.violationCount}</span></p>

      <h3 style="margin-top: 20px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">Proctoring Log</h3>
      <ul style="font-size: 13px;">${violationRows}</ul>

      <h3 style="margin-top: 20px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">Coding Question 1 (${escapeHtml(payload.codingAnswers?.code1Language || "python")})</h3>
      <pre style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 6px; font-size: 12px; overflow-x: auto; white-space: pre-wrap;">${escapeHtml(payload.codingAnswers?.code1Source || "(No code submitted)")}</pre>

      <h3 style="margin-top: 20px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">Coding Question 2 (${escapeHtml(payload.codingAnswers?.code2Language || "python")})</h3>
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
