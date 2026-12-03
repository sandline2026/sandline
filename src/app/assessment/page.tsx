import type { Metadata } from "next";
import AssessmentPortal from "@/components/AssessmentPortal";

export const metadata: Metadata = {
  title: "Round 3 Technical Assessment | Sandline Studio",
  description: "Proctored Frontend Engineering & Aptitude Assessment Portal for Sandline Studio.",
};

export default function AssessmentPage() {
  return <AssessmentPortal />;
}
