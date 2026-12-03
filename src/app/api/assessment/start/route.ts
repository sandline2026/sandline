import { NextRequest, NextResponse } from "next/server";
import {
  APPROVED_CANDIDATES,
  verifySessionToken,
  getRecordByRegId,
  saveAssessmentRecord,
  getExamWindowStatus,
  StoredAssessmentPayload,
} from "@/lib/round3Server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const regId = String(body.regId || "").trim();
    const sessionToken = String(body.sessionToken || "").trim();
    const idCardDataUrl = String(body.idCardDataUrl || "").trim();
    const idCardFileName = String(body.idCardFileName || "university-id.jpg").trim();
    const rulesAccepted = Boolean(body.rulesAccepted);

    const candidate = APPROVED_CANDIDATES[regId];
    if (!candidate || !verifySessionToken(sessionToken, regId)) {
      return NextResponse.json({ error: "Unauthorized assessment session." }, { status: 401 });
    }

    const windowStatus = getExamWindowStatus();
    if (!candidate.isPreview && windowStatus.phase !== "OPEN") {
      return NextResponse.json(
        {
          error:
            windowStatus.phase === "BEFORE_WINDOW"
              ? "Assessment starts strictly on 5th December 2026 at 2:00 PM IST."
              : "The assessment time limit (3:30 PM IST on 5th December 2026) has ended.",
        },
        { status: 403 }
      );
    }

    if (!rulesAccepted) {
      return NextResponse.json(
        { error: "You must accept all Assessment Rules & Regulations before starting." },
        { status: 400 }
      );
    }

    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(idCardDataUrl)) {
      return NextResponse.json(
        { error: "Please upload a valid University ID Card image (JPG, PNG, or WebP)." },
        { status: 400 }
      );
    }

    if (idCardDataUrl.length > 2_500_000) {
      return NextResponse.json(
        { error: "Uploaded ID Card image is too large. Please upload a clearer/smaller photo." },
        { status: 400 }
      );
    }

    const existing = await getRecordByRegId(regId);
    if (!candidate.isPreview && existing && existing.payload.status !== "started") {
      return NextResponse.json(
        { error: "You have already completed this assessment." },
        { status: 403 }
      );
    }

    const nowIso = new Date().toISOString();
    const payload: StoredAssessmentPayload = {
      regId: candidate.regId,
      candidateName: candidate.name,
      candidateEmail: candidate.email,
      role: candidate.role,
      status: "started",
      startedAt: existing?.payload.startedAt || nowIso,
      rulesAcceptedAt: nowIso,
      idCardDataUrl,
      idCardFileName,
      violationCount: existing?.payload.violationCount || 0,
      violations: existing?.payload.violations || [],
      userAgent: req.headers.get("user-agent") || "",
    };

    const rowId = await saveAssessmentRecord(
      regId,
      candidate.email,
      payload,
      existing?.rowId
    );

    return NextResponse.json({
      success: true,
      rowId,
      startedAt: payload.startedAt,
      priorViolations: payload.violationCount,
      remainingSeconds: windowStatus.remainingSeconds,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to start assessment." },
      { status: 500 }
    );
  }
}
