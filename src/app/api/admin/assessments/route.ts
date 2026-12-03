import { NextRequest, NextResponse } from "next/server";
import { getAllAssessmentRecords, deleteAssessmentRecord } from "@/lib/round3Server";

function isAdmin(req: NextRequest) {
  return req.cookies.get("sandline_admin")?.value === "true";
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const records = await getAllAssessmentRecords();
    return NextResponse.json({ records });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const rowId = searchParams.get("rowId");
    if (!rowId) {
      return NextResponse.json({ error: "Missing rowId" }, { status: 400 });
    }
    await deleteAssessmentRecord(rowId);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Delete failed" }, { status: 500 });
  }
}
