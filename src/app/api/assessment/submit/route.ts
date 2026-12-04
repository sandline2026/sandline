import { NextRequest, NextResponse } from "next/server";
import {
  APPROVED_CANDIDATES,
  verifySessionToken,
  getRecordByRegId,
  saveAssessmentRecord,
  gradeMcqAnswers,
  sendAssessmentReportEmail,
  getExamWindowStatus,
  verifyCodePassToken,
  isValidSnapshotDataUrl,
  appendWebcamSnapshot,
  StoredAssessmentPayload,
  ProctorViolationLog,
} from "@/lib/round3Server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const regId = String(body.regId || "").trim();
    const sessionToken = String(body.sessionToken || "").trim();

    const candidate = APPROVED_CANDIDATES[regId];
    if (!candidate || !verifySessionToken(sessionToken, regId)) {
      return NextResponse.json({ error: "Unauthorized submission." }, { status: 401 });
    }

    // Allow 120s network grace after 3:30 PM IST for auto-submissions triggered right at 3:30:00 PM
    const windowStatus = getExamWindowStatus(120);
    if (!candidate.isPreview && windowStatus.phase !== "OPEN") {
      return NextResponse.json(
        { error: "Assessment window (5 Dec 2026, 2:00 PM – 3:30 PM IST) is closed." },
        { status: 403 }
      );
    }

    const existing = await getRecordByRegId(regId);
    if (!candidate.isPreview && existing && existing.payload.status !== "started") {
      return NextResponse.json({
        success: true,
        alreadySubmitted: true,
        submissionId: existing.payload.submissionId,
        submittedAt: existing.payload.submittedAt,
      });
    }

    const mcqAnswers: Record<number, number> = body.mcqAnswers || {};
    const graded = gradeMcqAnswers(mcqAnswers);

    const statusInput = String(body.submissionReason || "submitted");
    const status: StoredAssessmentPayload["status"] =
      statusInput === "violation"
        ? "auto_submitted_violation"
        : statusInput === "timeout"
        ? "auto_submitted_timeout"
        : "submitted";

    const pass1 = verifyCodePassToken(body.codingAnswers?.code1PassToken, regId, "code-1");
    const pass2 = verifyCodePassToken(body.codingAnswers?.code2PassToken, regId, "code-2");

    const violations: ProctorViolationLog[] = Array.isArray(body.violations)
      ? body.violations.slice(0, 50)
      : [];

    const nowIso = new Date().toISOString();
    const startedAtIso = existing?.payload.startedAt || body.startedAt || nowIso;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - new Date(startedAtIso).getTime()) / 1000)
    );
    const submissionId = `SL-R3-${regId}-${Date.now().toString().slice(-4)}`;

    const payload: StoredAssessmentPayload = {
      regId: candidate.regId,
      candidateName: candidate.name,
      candidateEmail: candidate.email,
      role: candidate.role,
      status,
      startedAt: startedAtIso,
      submittedAt: nowIso,
      durationSeconds,
      idCardDataUrl: existing?.payload.idCardDataUrl || body.idCardDataUrl || "",
      idCardFileName: existing?.payload.idCardFileName || body.idCardFileName || "university-id.jpg",
      rulesAcceptedAt: existing?.payload.rulesAcceptedAt || nowIso,
      mcqAnswers,
      mcqCorrectCount: graded.correctCount,
      mcqScore: graded.score,
      mcqMaxScore: graded.maxScore,
      codingAnswers: {
        code1Language: body.codingAnswers?.code1Language === "cpp" ? "cpp" : "python",
        code1Source: String(body.codingAnswers?.code1Source || ""),
        code1PassedCases: pass1.valid ? pass1.passedCount : Number(body.codingAnswers?.code1PassedCases || 0),
        code1TotalCases: pass1.valid ? pass1.totalCount : 5,
        code2Language: body.codingAnswers?.code2Language === "cpp" ? "cpp" : "python",
        code2Source: String(body.codingAnswers?.code2Source || ""),
        code2PassedCases: pass2.valid ? pass2.passedCount : Number(body.codingAnswers?.code2PassedCases || 0),
        code2TotalCases: pass2.valid ? pass2.totalCount : 5,
      },
      violationCount: Number(body.violationCount ?? violations.length) || 0,
      violations,
      webcamEnabled: existing?.payload.webcamEnabled ?? false,
      webcamConsentAt: existing?.payload.webcamConsentAt,
      latestSnapshotDataUrl: existing?.payload.latestSnapshotDataUrl,
      latestSnapshotAt: existing?.payload.latestSnapshotAt,
      webcamSnapshots: existing?.payload.webcamSnapshots || [],
      userAgent: req.headers.get("user-agent") || "",
      submissionId,
    };

    const finalSnapshot = String(body.finalSnapshotDataUrl || "").trim();
    if (isValidSnapshotDataUrl(finalSnapshot)) {
      payload.webcamEnabled = true;
      payload.latestSnapshotDataUrl = finalSnapshot;
      payload.latestSnapshotAt = nowIso;
      payload.webcamSnapshots = appendWebcamSnapshot(payload.webcamSnapshots, {
        timestamp: nowIso,
        reason: "submit",
        dataUrl: finalSnapshot,
        note: `Captured at submission (${status})`,
      });
    }

    await saveAssessmentRecord(regId, candidate.email, payload, existing?.rowId);

    // Send instant admin report with ID Card & code to Sandline Studio emails (non-blocking fail-safe)
    if (!candidate.isPreview) {
      await sendAssessmentReportEmail(payload);
    }

    return NextResponse.json({
      success: true,
      submissionId,
      submittedAt: nowIso,
      status,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to submit assessment." },
      { status: 500 }
    );
  }
}
