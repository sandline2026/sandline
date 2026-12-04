import { NextRequest, NextResponse } from "next/server";
import {
  verifyCandidateCredentials,
  getRecordByRegId,
  signSessionToken,
  getExamWindowStatus,
} from "@/lib/round3Server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const regId = String(body.regId || "").trim();
    const password = String(body.password || "").trim();

    if (!regId || !password) {
      return NextResponse.json(
        { error: "Please enter both Registration ID and Password." },
        { status: 400 }
      );
    }

    const candidate = verifyCandidateCredentials(regId, password);
    if (!candidate) {
      return NextResponse.json(
        {
          error:
            "Invalid Registration ID or Password. Only GD-shortlisted candidates may access this Round 3 portal.",
        },
        { status: 401 }
      );
    }

    const windowStatus = getExamWindowStatus();
    if (!candidate.isPreview) {
      if (windowStatus.phase === "BEFORE_WINDOW" && !windowStatus.inLobbyWindow) {
        return NextResponse.json(
          {
            error:
              "Early verification opens on 5th December 2026 at 1:45 PM IST (15 minutes prior). The exam runs from 2:00 PM – 3:30 PM IST.",
          },
          { status: 403 }
        );
      }
      if (windowStatus.phase === "AFTER_WINDOW") {
        return NextResponse.json(
          {
            error:
              "The Round 3 Assessment window (5th December 2026, 2:00 PM – 3:30 PM IST) has closed.",
          },
          { status: 403 }
        );
      }
    }

    if (!candidate.isPreview) {
      const existing = await getRecordByRegId(candidate.regId);
      if (existing && existing.payload.status !== "started") {
        return NextResponse.json(
          {
            error: `Assessment already submitted for Registration ID ${candidate.regId} (${existing.payload.submissionId || "Recorded"}). Re-attempts are disabled.`,
          },
          { status: 403 }
        );
      }
    }

    const sessionToken = signSessionToken(candidate.regId, Date.now());

    return NextResponse.json({
      success: true,
      sessionToken,
      candidate: {
        regId: candidate.regId,
        name: candidate.name,
        email: candidate.email,
        role: candidate.role,
        isPreview: Boolean(candidate.isPreview),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Verification failed." },
      { status: 500 }
    );
  }
}
