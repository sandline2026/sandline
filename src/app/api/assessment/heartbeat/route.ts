import { NextRequest, NextResponse } from "next/server";
import {
  APPROVED_CANDIDATES,
  verifySessionToken,
  getRecordByRegId,
  saveAssessmentRecord,
  getExamWindowStatus,
  isValidSnapshotDataUrl,
  appendWebcamSnapshot,
  ProctorViolationLog,
  WebcamSnapshotEntry,
} from "@/lib/round3Server";

const VALID_REASONS: WebcamSnapshotEntry["reason"][] = ["initial", "periodic", "violation", "submit"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const regId = String(body.regId || "").trim();
    const sessionToken = String(body.sessionToken || "").trim();

    const candidate = APPROVED_CANDIDATES[regId];
    if (!candidate || !verifySessionToken(sessionToken, regId)) {
      return NextResponse.json({ error: "Unauthorized proctor heartbeat." }, { status: 401 });
    }

    const windowStatus = getExamWindowStatus(120);
    if (!candidate.isPreview && windowStatus.phase !== "OPEN") {
      return NextResponse.json({ error: "Assessment window is closed." }, { status: 403 });
    }

    const existing = await getRecordByRegId(regId);
    if (!existing) {
      return NextResponse.json({ error: "Assessment session not started." }, { status: 404 });
    }
    if (!candidate.isPreview && existing.payload.status !== "started") {
      return NextResponse.json({ success: true, alreadySubmitted: true });
    }

    const nowIso = new Date().toISOString();
    const snapshotDataUrl = String(body.snapshotDataUrl || "").trim();
    const reasonRaw = String(body.reason || "periodic");
    const reason: WebcamSnapshotEntry["reason"] = VALID_REASONS.includes(
      reasonRaw as WebcamSnapshotEntry["reason"]
    )
      ? (reasonRaw as WebcamSnapshotEntry["reason"])
      : "periodic";
    const note = String(body.note || "").slice(0, 140);
    const cameraActive = body.cameraActive !== false;

    const incomingViolations: ProctorViolationLog[] = Array.isArray(body.violations)
      ? body.violations
      : existing.payload.violations;
    const mergedViolations =
      incomingViolations.length >= (existing.payload.violations?.length || 0)
        ? incomingViolations
        : existing.payload.violations;

    let updatedSnapshots = existing.payload.webcamSnapshots || [];
    let latestSnapshotDataUrl = existing.payload.latestSnapshotDataUrl;
    let latestSnapshotAt = existing.payload.latestSnapshotAt;

    if (isValidSnapshotDataUrl(snapshotDataUrl)) {
      latestSnapshotDataUrl = snapshotDataUrl;
      latestSnapshotAt = nowIso;
      updatedSnapshots = appendWebcamSnapshot(updatedSnapshots, {
        timestamp: nowIso,
        reason,
        dataUrl: snapshotDataUrl,
        ...(note ? { note } : {}),
      });
    }

    const updatedPayload = {
      ...existing.payload,
      webcamEnabled: cameraActive,
      latestSnapshotDataUrl,
      latestSnapshotAt,
      webcamSnapshots: updatedSnapshots,
      violations: mergedViolations,
      violationCount: Math.max(
        Number(body.violationCount ?? 0) || 0,
        mergedViolations.length,
        existing.payload.violationCount || 0
      ),
    };

    await saveAssessmentRecord(regId, candidate.email, updatedPayload, existing.rowId);

    return NextResponse.json({
      success: true,
      latestSnapshotAt,
      snapshotCount: updatedSnapshots.length,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to process proctor heartbeat." },
      { status: 500 }
    );
  }
}
