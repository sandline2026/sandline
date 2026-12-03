import { NextRequest, NextResponse } from "next/server";
import {
  APPROVED_CANDIDATES,
  verifySessionToken,
  getExamWindowStatus,
  runCodingTestCases,
  signCodePassToken,
} from "@/lib/round3Server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const regId = String(body.regId || "").trim();
    const sessionToken = String(body.sessionToken || "").trim();
    const questionId = String(body.questionId || "").trim();
    const language = body.language === "cpp" ? "cpp" : "python";
    const sourceCode = String(body.sourceCode || "");

    const candidate = APPROVED_CANDIDATES[regId];
    if (!candidate || !verifySessionToken(sessionToken, regId)) {
      return NextResponse.json({ error: "Unauthorized session." }, { status: 401 });
    }

    const windowStatus = getExamWindowStatus(60);
    if (!candidate.isPreview && windowStatus.phase !== "OPEN") {
      return NextResponse.json(
        { error: "Assessment window (5 Dec 2026, 2:00 PM – 3:30 PM IST) is closed." },
        { status: 403 }
      );
    }

    if (!sourceCode.trim()) {
      return NextResponse.json({ error: "Please write code before running test cases." }, { status: 400 });
    }

    const result = await runCodingTestCases(questionId, language, sourceCode);
    const passToken = result.allPassed
      ? signCodePassToken(regId, questionId, result.passedCount, result.totalCount)
      : undefined;

    return NextResponse.json({
      success: true,
      ...result,
      passToken,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to execute code against test cases." },
      { status: 500 }
    );
  }
}
