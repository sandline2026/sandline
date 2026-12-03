"use client";

import React, { useState } from "react";
import { ClipboardCheck, AlertTriangle, Code2, IdCard, Trash2, ExternalLink } from "lucide-react";
import type { ApprovedCandidate, StoredAssessmentPayload } from "@/lib/round3Server";

interface AssessmentRow {
  rowId: string;
  createdAt: string;
  payload: StoredAssessmentPayload;
}

export default function AdminAssessmentsClient({
  initialRecords,
  approvedCandidates,
}: {
  initialRecords: AssessmentRow[];
  approvedCandidates: ApprovedCandidate[];
}) {
  const [records, setRecords] = useState<AssessmentRow[]>(initialRecords);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialRecords[0]?.rowId || null
  );
  const [deleting, setDeleting] = useState(false);

  const selected = records.find((r) => r.rowId === selectedId) || null;
  const submittedRegIds = new Set(records.map((r) => r.payload.regId));

  async function handleDelete(rowId: string, name: string) {
    if (!confirm(`Reset assessment attempt for ${name}? This deletes their stored submission.`)) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/assessments?rowId=${encodeURIComponent(rowId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const updated = records.filter((r) => r.rowId !== rowId);
        setRecords(updated);
        if (selectedId === rowId) {
          setSelectedId(updated[0]?.rowId || null);
        }
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick Portal Link & Candidate Roster */}
      <div className="admin-section" style={{ padding: "18px 20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "14px",
          }}
        >
          <div>
            <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              <ClipboardCheck size={18} />
              <span>Shortlisted Candidate Roster ({approvedCandidates.filter((c) => !c.isPreview).length})</span>
            </h2>
            <p style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
              Schedule: <strong>5th Dec 2026, 2:00 PM – 3:30 PM IST</strong> • Password format: <code>&lt;RegID&gt;@sandline.in</code> • Test URL:{" "}
              <a href="/assessment" target="_blank" style={{ color: "#0E4B4A", fontWeight: 600 }}>
                /assessment ↗
              </a>
            </p>
          </div>
          <a href="/assessment" target="_blank" className="admin-btn admin-btn-sm">
            <span>Open Candidate Portal</span>
            <ExternalLink size={14} />
          </a>
        </div>

        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Candidate Name</th>
              <th>Reg ID</th>
              <th>Password</th>
              <th>Status</th>
              <th>MCQ Score</th>
              <th>Coding Cases</th>
              <th>Warnings</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {approvedCandidates
              .filter((c) => !c.isPreview)
              .map((c) => {
                const rec = records.find((r) => r.payload.regId === c.regId);
                return (
                  <tr key={c.regId}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td style={{ fontFamily: "monospace" }}>{c.regId}</td>
                    <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{c.regId}@sandline.in</td>
                    <td>
                      {rec ? (
                        <span
                          className={`admin-stat-badge ${
                            rec.payload.status === "submitted"
                              ? "positive"
                              : rec.payload.status.includes("violation")
                              ? "amber"
                              : "neutral"
                          }`}
                        >
                          {rec.payload.status}
                        </span>
                      ) : (
                        <span className="admin-stat-badge neutral">Not Started</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {rec && rec.payload.mcqScore !== undefined
                        ? `${rec.payload.mcqScore} / ${rec.payload.mcqMaxScore}`
                        : "—"}
                    </td>
                    <td style={{ fontSize: "12px", fontWeight: 600 }}>
                      {rec && rec.payload.codingAnswers
                        ? `Q1: ${rec.payload.codingAnswers.code1PassedCases ?? 0}/5 • Q2: ${rec.payload.codingAnswers.code2PassedCases ?? 0}/5`
                        : "—"}
                    </td>
                    <td>
                      {rec ? (
                        <span
                          style={{
                            color: rec.payload.violationCount > 0 ? "#DC2626" : "#059669",
                            fontWeight: 700,
                          }}
                        >
                          {rec.payload.violationCount} / 3
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {rec ? (
                        <button
                          type="button"
                          onClick={() => setSelectedId(rec.rowId)}
                          className="admin-btn admin-btn-ghost admin-btn-sm"
                        >
                          Inspect Submission
                        </button>
                      ) : (
                        <span style={{ fontSize: "12px", color: "#94A3B8" }}>Awaiting attempt</span>
                      )}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Selected Submission Detail Viewer */}
      {selected && (
        <div className="admin-section" style={{ padding: "20px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              borderBottom: "1px solid #E2E8F0",
              paddingBottom: "12px",
              marginBottom: "16px",
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>
                {selected.payload.candidateName} ({selected.payload.regId})
              </h2>
              <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
                Submission ID: <strong>{selected.payload.submissionId || "In Progress"}</strong> •
                Status: <strong>{selected.payload.status}</strong> • MCQ Score:{" "}
                <strong style={{ color: "#0E4B4A" }}>
                  {selected.payload.mcqScore ?? 0} / {selected.payload.mcqMaxScore ?? 30}
                </strong>
              </div>
            </div>

            <button
              type="button"
              disabled={deleting}
              onClick={() => handleDelete(selected.rowId, selected.payload.candidateName)}
              className="admin-btn admin-btn-ghost admin-btn-sm"
              style={{ color: "#DC2626", borderColor: "#FCA5A5" }}
            >
              <Trash2 size={14} />
              <span>Reset Attempt</span>
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px", marginBottom: "18px" }}>
            {/* Uploaded University ID Card */}
            <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "14px" }}>
              <h3 style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" }}>
                <IdCard size={16} />
                <span>Uploaded University ID Card</span>
              </h3>
              {selected.payload.idCardDataUrl ? (
                <img
                  src={selected.payload.idCardDataUrl}
                  alt="Candidate ID Card"
                  style={{ maxHeight: "260px", width: "100%", objectFit: "contain", borderRadius: "8px", background: "#F8FAFC" }}
                />
              ) : (
                <div style={{ fontSize: "12px", color: "#94A3B8" }}>No ID Card uploaded</div>
              )}
            </div>

            {/* Proctor Violation Log */}
            <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "14px" }}>
              <h3 style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" }}>
                <AlertTriangle size={16} color={selected.payload.violationCount > 0 ? "#DC2626" : "#059669"} />
                <span>Proctoring Logs ({selected.payload.violationCount} warnings)</span>
              </h3>
              {selected.payload.violations?.length > 0 ? (
                <ul style={{ fontSize: "12px", paddingLeft: "16px", lineHeight: 1.6 }}>
                  {selected.payload.violations.map((v, idx) => (
                    <li key={idx} style={{ marginBottom: "6px" }}>
                      <strong>[{v.type}]</strong>{" "}
                      <span style={{ color: "#64748B" }}>
                        {new Date(v.timestamp).toLocaleTimeString("en-IN")}
                      </span>
                      : {v.detail}
                    </li>
                  ))}
                </ul>
              ) : (
                <div style={{ fontSize: "12px", color: "#059669" }}>
                  Clean session — zero violations logged.
                </div>
              )}
            </div>
          </div>

          {/* Submitted Code */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" }}>
            <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "14px" }}>
              <h3 style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px" }}>
                <Code2 size={16} />
                <span>
                  Coding Q1 ({selected.payload.codingAnswers?.code1Language?.toUpperCase() || "PYTHON"} —{" "}
                  {selected.payload.codingAnswers?.code1PassedCases ?? 0}/
                  {selected.payload.codingAnswers?.code1TotalCases ?? 5} Passed)
                </span>
              </h3>
              <pre
                style={{
                  background: "#0F1714",
                  color: "#E8D3A2",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "11.5px",
                  overflowX: "auto",
                  maxHeight: "320px",
                }}
              >
                {selected.payload.codingAnswers?.code1Source || "(Empty)"}
              </pre>
            </div>

            <div style={{ border: "1px solid #E2E8F0", borderRadius: "10px", padding: "14px" }}>
              <h3 style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px" }}>
                <Code2 size={16} />
                <span>
                  Coding Q2 ({selected.payload.codingAnswers?.code2Language?.toUpperCase() || "PYTHON"} —{" "}
                  {selected.payload.codingAnswers?.code2PassedCases ?? 0}/
                  {selected.payload.codingAnswers?.code2TotalCases ?? 5} Passed)
                </span>
              </h3>
              <pre
                style={{
                  background: "#0F1714",
                  color: "#E8D3A2",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "11.5px",
                  overflowX: "auto",
                  maxHeight: "320px",
                }}
              >
                {selected.payload.codingAnswers?.code2Source || "(Empty)"}
              </pre>
            </div>
          </div>
        </div>
      )}

      {records.length === 0 && submittedRegIds.size === 0 && (
        <div className="admin-section" style={{ padding: "24px", textAlign: "center", color: "#64748B", fontSize: "13px" }}>
          No assessment submissions yet. Share <strong>https://sandline.store/assessment</strong> with the 6 candidates when ready.
        </div>
      )}
    </div>
  );
}
