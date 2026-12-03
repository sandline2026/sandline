import AdminNav from "@/components/AdminNav";
import AdminHeader from "@/components/AdminHeader";
import AdminAssessmentsClient from "@/components/AdminAssessmentsClient";
import { APPROVED_CANDIDATES, getAllAssessmentRecords } from "@/lib/round3Server";
import "../../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminAssessmentsPage() {
  const records = await getAllAssessmentRecords();
  const approvedList = Object.values(APPROVED_CANDIDATES);

  return (
    <div className="admin-app">
      <AdminNav />
      <main className="admin-main">
        <AdminHeader
          title="Round 3 Hiring Assessments"
          subtitle="Monitor candidate MCQ scores, Python/C++ code solutions, proctoring violations, and University ID verification"
        />
        <AdminAssessmentsClient
          initialRecords={records}
          approvedCandidates={approvedList}
        />
      </main>
    </div>
  );
}
