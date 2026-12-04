"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ClipboardCheck,
  AlertTriangle,
  Code2,
  IdCard,
  Trash2,
  ExternalLink,
  Camera,
  RefreshCw,
  Video,
  VideoOff,
} from "lucide-react";
import type { ApprovedCandidate, StoredAssessmentPayload } from "@/lib/round3Server";

interface AssessmentRow {
  rowId: string;
  createdAt: string;
  payload: StoredAssessmentPayload;
}

function formatSecondsAgo(iso: string | undefined, nowMs: number): string {
  if (!iso) return "No snapshot";
  const diff = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ${diff % 60}s ago`;
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" });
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
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(
    new Date().toLocaleTimeString("en-IN", { hour12: true })
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const fetchLatestRecords = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/assessments", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.records)) {
          setRecords(data.records);
          setLastSyncedAt(new Date().toLocaleTimeString("en-IN", { hour12: true }));
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const pollTimer = setInterval(fetchLatestRecords, 8000);
    const clockTimer = setInterval(() => setNowMs(Date.now()), 2000);
    return () => {
      clearInterval(pollTimer);
      clearInterval(clockTimer);
    };
  }, [autoRefresh, fetchLatestRecords]);

  const selected = records.find((r) => r.rowId === selectedId) || null;
  const submittedRegIds = new Set(records.map((r) => r.payload.regId));
  const examCandidates = approvedCandidates.filter((c) => !c.isPreview);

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
      {/* Live Proctoring Grid (6 Candidates Side-by-Side) */}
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
              <Camera size={18} />
              <span>Live Webcam Invigilation Monitor ({examCandidates.length} Candidates)</span>
            </h2>
            <p style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
              Shows latest automated webcam frames side-by-side with uploaded ID Cards • Last synced:{" "}
              <strong>{lastSyncedAt}</strong>
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="admin-btn admin-btn-ghost admin-btn-sm"
              style={{
                borderColor: autoRefresh ? "#10B981" : "#CBD5E1",
                color: autoRefresh ? "#047857" : "#475569",
              }}
            >
              <span>{autoRefresh ? "Auto-Refresh: ON (8s)" : "Auto-Refresh: OFF"}</span>
            </button>
            <button
              type="button"
              disabled={refreshing}
              onClick={fetchLatestRecords}
              className="admin-btn admin-btn-sm"
            >
              <RefreshCw size={13} />
              <span>{refreshing ? "Syncing..." : "Refresh Now"}</span>
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: "14px",
          }}
        >
          {examCandidates.map((cand) => {
            const rec = records.find((r) => r.payload.regId === cand.regId);
            const p = rec?.payload;
            const snapAgeSec = p?.latestSnapshotAt
              ? Math.max(0, Math.floor((nowMs - new Date(p.latestSnapshotAt).getTime()) / 1000))
              : null;
            const isLive = p?.status === "started" && p?.webcamEnabled && snapAgeSec !== null && snapAgeSec < 50;
            const isStale = p?.status === "started" && (!p?.webcamEnabled || snapAgeSec === null || snapAgeSec >= 50);

            return (
              <div
                key={cand.regId}
                style={{
                  border:
                    (p?.violationCount || 0) > 0
                      ? "1.5px solid #FCA5A5"
                      : isLive
                      ? "1.5px solid #6EE7B7"
                      : "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "12px",
                  background: "#FFFFFF",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "8px",
                    marginBottom: "8px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0F172A" }}>
                      {cand.name}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748B", fontFamily: "monospace" }}>
                      ID: {cand.regId}
                    </div>
                  </div>
                  {!p ? (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: "#F1F5F9",
                        color: "#64748B",
                      }}
                    >
                      Not Started
                    </span>
                  ) : isLive ? (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: "#DCFCE7",
                        color: "#166534",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Video size={11} />
                      <span>LIVE CAM</span>
                    </span>
                  ) : isStale ? (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: "#FEF3C7",
                        color: "#B45309",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <VideoOff size={11} />
                      <span>CAM STALE</span>
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: "#E0F2FE",
                        color: "#0369A1",
                      }}
                    >
                      {p.status}
                    </span>
                  )}
                </div>

                {/* Live Webcam + ID Card Side-by-Side */}
                <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: "8px", marginBottom: "8px" }}>
                  <div
                    style={{
                      background: "#0F172A",
                      borderRadius: "8px",
                      height: "112px",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                    }}
                  >
                    {p?.latestSnapshotDataUrl ? (
                      <img
                        src={p.latestSnapshotDataUrl}
                        alt={`${cand.name} live webcam`}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span style={{ fontSize: "11px", color: "#94A3B8" }}>No Webcam Frame</span>
                    )}
                    <div
                      style={{
                        position: "absolute",
                        bottom: "4px",
                        left: "4px",
                        background: "rgba(0,0,0,0.7)",
                        color: "#fff",
                        fontSize: "9px",
                        padding: "1px 5px",
                        borderRadius: "4px",
                      }}
                    >
                      {p ? formatSecondsAgo(p.latestSnapshotAt, nowMs) : "Waiting"}
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#F8FAFC",
                      border: "1px solid #E2E8F0",
                      borderRadius: "8px",
                      height: "112px",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                    }}
                  >
                    {p?.idCardDataUrl ? (
                      <img
                        src={p.idCardDataUrl}
                        alt={`${cand.name} LPU ID`}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span style={{ fontSize: "10px", color: "#94A3B8" }}>ID Pending</span>
                    )}
                    <div
                      style={{
                        position: "absolute",
                        bottom: "4px",
                        left: "4px",
                        background: "rgba(15,23,42,0.75)",
                        color: "#fff",
                        fontSize: "9px",
                        padding: "1px 5px",
                        borderRadius: "4px",
                      }}
                    >
                      ID Card
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "11px",
                    color: "#475569",
                  }}
                >
                  <div>
                    Snaps: <strong>{p?.webcamSnapshots?.length ?? 0}</strong> • Warnings:{" "}
                    <strong style={{ color: (p?.violationCount || 0) > 0 ? "#DC2626" : "#059669" }}>
                      {p?.violationCount ?? 0}/3
                    </strong>
                  </div>
                  {rec && (
                    <button
                      type="button"
                      onClick={() => setSelectedId(rec.rowId)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#0E4B4A",
                        fontWeight: 700,
                        fontSize: "11px",
                        cursor: "pointer",
                        padding: 0,
                      }}
                    >
                      Inspect →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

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

          {/* Captured Webcam Snapshot Evidence Timeline */}
          <div
            style={{
              border: "1px solid #E2E8F0",
              borderRadius: "10px",
              padding: "14px",
              marginBottom: "18px",
              background: "#F8FAFC",
            }}
          >
            <h3 style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" }}>
              <Camera size={16} />
              <span>
                Webcam Snapshot History ({selected.payload.webcamSnapshots?.length ?? 0} frames saved)
              </span>
            </h3>
            {selected.payload.webcamSnapshots && selected.payload.webcamSnapshots.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                  gap: "10px",
                }}
              >
                {selected.payload.webcamSnapshots.map((snap, idx) => (
                  <div
                    key={`${snap.timestamp}-${idx}`}
                    style={{
                      background: "#FFFFFF",
                      border:
                        snap.reason === "violation" ? "1.5px solid #FCA5A5" : "1px solid #E2E8F0",
                      borderRadius: "8px",
                      overflow: "hidden",
                    }}
                  >
                    <img
                      src={snap.dataUrl}
                      alt={`Snapshot ${idx + 1}`}
                      style={{ width: "100%", height: "96px", objectFit: "cover", display: "block" }}
                    />
                    <div style={{ padding: "6px 8px", fontSize: "10px" }}>
                      <div
                        style={{
                          fontWeight: 700,
                          textTransform: "uppercase",
                          color:
                            snap.reason === "violation"
                              ? "#DC2626"
                              : snap.reason === "initial"
                              ? "#0E4B4A"
                              : "#475569",
                        }}
                      >
                        {snap.reason}
                      </div>
                      <div style={{ color: "#64748B" }}>
                        {new Date(snap.timestamp).toLocaleTimeString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          hour12: true,
                        })}
                      </div>
                      {snap.note && (
                        <div style={{ color: "#475569", marginTop: "2px" }}>{snap.note}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "#64748B", margin: 0 }}>
                No webcam snapshots captured yet.
              </p>
            )}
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
