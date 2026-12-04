"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ROUND3_MCQS,
  ROUND3_CODING,
  ASSESSMENT_DURATION_MINUTES,
  MAX_PROCTOR_WARNINGS,
  EXAM_WINDOW_START_ISO,
} from "@/data/round3QuestionsPublic";
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Code2,
  ListChecks,
  Maximize2,
  Eye,
  EyeOff,
  RotateCcw,
  FileCheck2,
  Play,
  XCircle,
  Loader2,
  Camera,
  Video,
  VideoOff,
} from "lucide-react";

interface TestCaseVerdict {
  caseId: number;
  isSample: boolean;
  passed: boolean;
  status: string;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  errorMessage?: string;
  timeMs?: string;
}

interface CodeRunResult {
  verdicts: TestCaseVerdict[];
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  runner?: string;
}

interface CandidateSession {
  regId: string;
  name: string;
  email: string;
  role: string;
  isPreview?: boolean;
}

interface ProctorViolation {
  timestamp: string;
  type: string;
  detail: string;
}

type Stage = "login" | "onboarding" | "exam" | "submitted";

export default function AssessmentPortal() {
  const [stage, setStage] = useState<Stage>("login");

  // Login state
  const [regId, setRegId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [verifying, setVerifying] = useState(false);

  // Authenticated candidate session
  const [candidate, setCandidate] = useState<CandidateSession | null>(null);
  const [sessionToken, setSessionToken] = useState("");

  // Onboarding (ID card + Rules)
  const [idCardDataUrl, setIdCardDataUrl] = useState("");
  const [idCardFileName, setIdCardFileName] = useState("");
  const [idCardError, setIdCardError] = useState("");
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [startingExam, setStartingExam] = useState(false);
  const [startedAt, setStartedAt] = useState("");

  // Exam state
  const [activeView, setActiveView] = useState<{ kind: "mcq"; index: number } | { kind: "code"; index: number }>({
    kind: "mcq",
    index: 0,
  });
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [code1Lang, setCode1Lang] = useState<"python" | "cpp">("python");
  const [code1Source, setCode1Source] = useState(ROUND3_CODING[0].starterCode.python);
  const [code1RunResult, setCode1RunResult] = useState<CodeRunResult | null>(null);
  const [code1PassToken, setCode1PassToken] = useState<string | null>(null);
  const [code2Lang, setCode2Lang] = useState<"python" | "cpp">("python");
  const [code2Source, setCode2Source] = useState(ROUND3_CODING[1].starterCode.python);
  const [code2RunResult, setCode2RunResult] = useState<CodeRunResult | null>(null);
  const [code2PassToken, setCode2PassToken] = useState<string | null>(null);
  const [runningCode, setRunningCode] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(ASSESSMENT_DURATION_MINUTES * 60);

  // Proctoring & Webcam state
  const [violations, setViolations] = useState<ProctorViolation[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [warningModal, setWarningModal] = useState<ProctorViolation | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [webcamReady, setWebcamReady] = useState(false);
  const [webcamError, setWebcamError] = useState("");
  const [lastSnapshotTime, setLastSnapshotTime] = useState<string | null>(null);
  const [startsInSeconds, setStartsInSeconds] = useState(0);

  // Receipt
  const [receipt, setReceipt] = useState<{
    submissionId: string;
    submittedAt: string;
    status: string;
  } | null>(null);

  // Refs for stable event listeners & anti-double-submit
  const isSubmittingRef = useRef(false);
  const lastFocusViolationRef = useRef(0);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const onboardingVideoRef = useRef<HTMLVideoElement | null>(null);
  const examVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamReadyRef = useRef(false);
  webcamReadyRef.current = webcamReady;
  const stateRef = useRef({
    mcqAnswers,
    code1Lang,
    code1Source,
    code1PassToken,
    code1RunResult,
    code2Lang,
    code2Source,
    code2PassToken,
    code2RunResult,
    violations,
    candidate,
    sessionToken,
    startedAt,
    idCardDataUrl,
    idCardFileName,
  });

  useEffect(() => {
    stateRef.current = {
      mcqAnswers,
      code1Lang,
      code1Source,
      code1PassToken,
      code1RunResult,
      code2Lang,
      code2Source,
      code2PassToken,
      code2RunResult,
      violations,
      candidate,
      sessionToken,
      startedAt,
      idCardDataUrl,
      idCardFileName,
    };
  }, [
    mcqAnswers,
    code1Lang,
    code1Source,
    code1PassToken,
    code1RunResult,
    code2Lang,
    code2Source,
    code2PassToken,
    code2RunResult,
    violations,
    candidate,
    sessionToken,
    startedAt,
    idCardDataUrl,
    idCardFileName,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const stopWebcamStream = useCallback(() => {
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore track stop failure
        }
      });
      webcamStreamRef.current = null;
    }
    setWebcamReady(false);
  }, []);

  const captureSnapshotDataUrl = useCallback((): string | null => {
    const videoEl = examVideoRef.current || onboardingVideoRef.current;
    if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) {
      return null;
    }
    const stream = webcamStreamRef.current;
    const activeTrack = stream?.getVideoTracks()?.[0];
    if (!activeTrack || activeTrack.readyState !== "live") {
      return null;
    }
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.55);
      if (dataUrl.length < 1500) return null;
      return dataUrl;
    } catch {
      return null;
    }
  }, []);

  const sendProctorHeartbeat = useCallback(
    async (
      reason: "initial" | "periodic" | "violation",
      note?: string,
      overrideViolations?: ProctorViolation[]
    ) => {
      const cur = stateRef.current;
      if (!cur.candidate?.regId || !cur.sessionToken) return;
      const snapshotDataUrl = captureSnapshotDataUrl();
      try {
        const res = await fetch("/api/assessment/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            regId: cur.candidate.regId,
            sessionToken: cur.sessionToken,
            reason,
            snapshotDataUrl: snapshotDataUrl || undefined,
            note,
            cameraActive: webcamReadyRef.current && Boolean(snapshotDataUrl),
            violationCount: (overrideViolations || cur.violations).length,
            violations: overrideViolations || cur.violations,
          }),
        });
        if (res.ok && snapshotDataUrl) {
          setLastSnapshotTime(
            new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })
          );
        }
      } catch {
        // non-blocking heartbeat failure
      }
    },
    [captureSnapshotDataUrl]
  );

  async function enableWebcam() {
    setWebcamError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setWebcamError("Your browser does not support webcam access. Please use latest Chrome or Edge.");
      return;
    }
    try {
      stopWebcamStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      webcamStreamRef.current = stream;
      setWebcamReady(true);
      if (onboardingVideoRef.current) {
        onboardingVideoRef.current.srcObject = stream;
        onboardingVideoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      setWebcamReady(false);
      setWebcamError(
        err?.name === "NotAllowedError"
          ? "Camera permission denied. Allow Webcam access in browser address bar and try again."
          : "Unable to access webcam. Please check camera hardware or close other apps using it."
      );
    }
  }

  const submitAssessment = useCallback(
    async (reason: "submitted" | "violation" | "timeout", latestViolations?: ProctorViolation[]) => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setSubmitting(true);
      setShowSubmitConfirm(false);

      const cur = stateRef.current;
      const finalViolations = latestViolations || cur.violations;
      const finalSnapshotDataUrl = captureSnapshotDataUrl();

      try {
        const res = await fetch("/api/assessment/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            regId: cur.candidate?.regId,
            sessionToken: cur.sessionToken,
            startedAt: cur.startedAt,
            idCardDataUrl: cur.idCardDataUrl,
            idCardFileName: cur.idCardFileName,
            finalSnapshotDataUrl: finalSnapshotDataUrl || undefined,
            mcqAnswers: cur.mcqAnswers,
            codingAnswers: {
              code1Language: cur.code1Lang,
              code1Source: cur.code1Source,
              code1PassToken: cur.code1PassToken || undefined,
              code1PassedCases: cur.code1RunResult?.passedCount || 0,
              code2Language: cur.code2Lang,
              code2Source: cur.code2Source,
              code2PassToken: cur.code2PassToken || undefined,
              code2PassedCases: cur.code2RunResult?.passedCount || 0,
            },
            violationCount: finalViolations.length,
            violations: finalViolations,
            submissionReason: reason,
          }),
        });
        const data = await res.json();
        if (!res.ok && reason === "submitted") {
          isSubmittingRef.current = false;
          setSubmitting(false);
          showToast(data.error || "Pass all coding test cases before submitting.");
          return;
        }
        setReceipt({
          submissionId: data.submissionId || `SL-R3-${cur.candidate?.regId || "DONE"}`,
          submittedAt: data.submittedAt || new Date().toISOString(),
          status: data.status || reason,
        });
        stopWebcamStream();
        setStage("submitted");
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {
        if (reason === "submitted") {
          isSubmittingRef.current = false;
          setSubmitting(false);
          showToast("Submission failed due to network error. Please retry.");
          return;
        }
        setReceipt({
          submissionId: `SL-R3-${cur.candidate?.regId || "LOCAL"}`,
          submittedAt: new Date().toISOString(),
          status: reason,
        });
        stopWebcamStream();
        setStage("submitted");
      } finally {
        setSubmitting(false);
      }
    },
    [showToast, captureSnapshotDataUrl, stopWebcamStream]
  );

  async function handleRunCode(questionId: string, language: "python" | "cpp", sourceCode: string) {
    setRunningCode(true);
    setRunError(null);
    try {
      const res = await fetch("/api/assessment/run-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regId: candidate?.regId,
          sessionToken,
          questionId,
          language,
          sourceCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRunError(data.error || "Execution failed.");
        return;
      }
      const runResult: CodeRunResult = {
        verdicts: data.verdicts || [],
        passedCount: data.passedCount || 0,
        totalCount: data.totalCount || 5,
        allPassed: Boolean(data.allPassed),
        runner: data.runner,
      };
      if (questionId === "code-1") {
        setCode1RunResult(runResult);
        setCode1PassToken(data.allPassed ? data.passToken : null);
      } else {
        setCode2RunResult(runResult);
        setCode2PassToken(data.allPassed ? data.passToken : null);
      }
    } catch {
      setRunError("Network error contacting compiler sandbox. Please try again.");
    } finally {
      setRunningCode(false);
    }
  }

  const recordViolation = useCallback(
    (type: string, detail: string) => {
      if (isSubmittingRef.current) return;
      const now = Date.now();
      // Deduplicate rapid blur/visibility/fullscreen events within 900ms
      if (
        (type === "WINDOW_BLUR" || type === "TAB_SWITCH") &&
        now - lastFocusViolationRef.current < 900
      ) {
        return;
      }
      if (type === "WINDOW_BLUR" || type === "TAB_SWITCH") {
        lastFocusViolationRef.current = now;
      }

      const entry: ProctorViolation = {
        timestamp: new Date().toISOString(),
        type,
        detail,
      };

      setViolations((prev) => {
        const next = [...prev, entry];
        setTimeout(() => {
          sendProctorHeartbeat("violation", `${type}: ${detail}`, next);
        }, 120);
        if (next.length >= MAX_PROCTOR_WARNINGS) {
          setWarningModal(entry);
          setTimeout(() => {
            submitAssessment("violation", next);
          }, 1200);
        } else {
          setWarningModal(entry);
        }
        return next;
      });
    },
    [submitAssessment, sendProctorHeartbeat]
  );

  // Attach webcam stream to active <video> and monitor track status + periodic snapshots
  useEffect(() => {
    const stream = webcamStreamRef.current;
    if (!stream || !webcamReady) return;
    if (stage === "onboarding" && onboardingVideoRef.current) {
      onboardingVideoRef.current.srcObject = stream;
      onboardingVideoRef.current.play().catch(() => {});
    }
    if (stage === "exam" && examVideoRef.current) {
      examVideoRef.current.srcObject = stream;
      examVideoRef.current.play().catch(() => {});
    }
  }, [stage, webcamReady]);

  useEffect(() => {
    if (stage !== "exam") return;
    const stream = webcamStreamRef.current;
    const videoTrack = stream?.getVideoTracks()?.[0];
    const onTrackEnded = () => {
      setWebcamReady(false);
      recordViolation(
        "WEBCAM_DISABLED",
        "Candidate webcam feed was turned off or disconnected during the exam."
      );
    };
    if (videoTrack) {
      videoTrack.addEventListener("ended", onTrackEnded);
    }

    const warmupTimer = setTimeout(() => {
      sendProctorHeartbeat("periodic", "Exam started live webcam check");
    }, 3000);

    const snapshotInterval = setInterval(() => {
      sendProctorHeartbeat("periodic", "Scheduled 20s live webcam snapshot");
    }, 20000);

    return () => {
      clearTimeout(warmupTimer);
      clearInterval(snapshotInterval);
      if (videoTrack) {
        videoTrack.removeEventListener("ended", onTrackEnded);
      }
    };
  }, [stage, sendProctorHeartbeat, recordViolation]);

  useEffect(() => {
    if (stage !== "onboarding" || candidate?.isPreview) {
      setStartsInSeconds(0);
      return;
    }
    const targetMs = Date.parse(EXAM_WINDOW_START_ISO);
    const updateTick = () => {
      const rem = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
      setStartsInSeconds(rem);
    };
    updateTick();
    const t = setInterval(updateTick, 1000);
    return () => clearInterval(t);
  }, [stage, candidate]);

  useEffect(() => {
    return () => {
      stopWebcamStream();
    };
  }, [stopWebcamStream]);

  // Exam countdown timer
  useEffect(() => {
    if (stage !== "exam") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          submitAssessment("timeout");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [stage, submitAssessment]);

  // Comprehensive Anti-Cheat Listeners during active exam
  useEffect(() => {
    if (stage !== "exam") return;

    const handleVisibility = () => {
      if (document.hidden) {
        recordViolation("TAB_SWITCH", "Switched browser tab or minimized window.");
      }
    };

    const handleBlur = () => {
      recordViolation("WINDOW_BLUR", "Exam window lost active focus (Alt+Tab or external window).");
    };

    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs && !isSubmittingRef.current) {
        recordViolation("FULLSCREEN_EXIT", "Exited mandatory fullscreen assessment mode.");
      }
    };

    const blockClipboard = (e: ClipboardEvent) => {
      e.preventDefault();
      showToast("Copy, Cut & Paste actions are strictly disabled.");
    };

    const blockContext = (e: MouseEvent) => {
      e.preventDefault();
      showToast("Right-click context menu is disabled during the test.");
    };

    const blockKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Developer Tools / Inspect
      if (
        e.key === "F12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c", "k"].includes(key)) ||
        (ctrlOrMeta && key === "u")
      ) {
        e.preventDefault();
        recordViolation("DEVTOOLS_SHORTCUT", `Blocked shortcut: ${e.key}`);
        return;
      }

      // PrintScreen / OS Screenshot shortcuts
      if (e.key === "PrintScreen" || (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(key))) {
        e.preventDefault();
        recordViolation("SCREENSHOT_ATTEMPT", "Blocked screenshot/capture key combination.");
        return;
      }

      // Copy / Paste / Cut / Find / Print / Save / Refresh
      if (ctrlOrMeta && ["c", "v", "x", "p", "s", "f", "r"].includes(key)) {
        e.preventDefault();
        showToast("Clipboard, search, print & reload shortcuts are blocked.");
      }
    };

    const blockBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isSubmittingRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    // Detect extension DOM injections (Grammarly, ChatGPT/Monica/Sider sidebars, shadow overlays)
    const suspiciousPatterns = [
      "grammarly",
      "monica",
      "sider",
      "chatgpt",
      "copilot",
      "merlin",
      "harpa",
      "quillbot",
      "perplexity",
      "liner-",
    ];

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          const tag = node.tagName.toLowerCase();
          const descriptor = `${tag} ${node.id || ""} ${typeof node.className === "string" ? node.className : ""}`.toLowerCase();
          const isSuspicious =
            suspiciousPatterns.some((p) => descriptor.includes(p)) ||
            tag.includes("grammarly") ||
            (tag === "div" && node.shadowRoot && !node.id?.includes("next"));

          if (isSuspicious) {
            try {
              node.style.display = "none";
              node.remove();
            } catch {}
            recordViolation(
              "EXTENSION_DETECTED",
              `Unauthorized browser extension overlay detected (${tag}${node.id ? "#" + node.id : ""}).`
            );
          }
        });
      }
    });

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("copy", blockClipboard);
    document.addEventListener("cut", blockClipboard);
    document.addEventListener("paste", blockClipboard);
    document.addEventListener("contextmenu", blockContext);
    window.addEventListener("keydown", blockKeyDown, true);
    window.addEventListener("beforeunload", blockBeforeUnload);

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("copy", blockClipboard);
      document.removeEventListener("cut", blockClipboard);
      document.removeEventListener("paste", blockClipboard);
      document.removeEventListener("contextmenu", blockContext);
      window.removeEventListener("keydown", blockKeyDown, true);
      window.removeEventListener("beforeunload", blockBeforeUnload);
      observer.disconnect();
    };
  }, [stage, recordViolation, showToast]);

  // Handlers
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/assessment/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regId: regId.trim(), password: password.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Authentication failed.");
        return;
      }
      setCandidate(data.candidate);
      setSessionToken(data.sessionToken);
      setStage("onboarding");
    } catch {
      setLoginError("Network error verifying credentials. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  function handleIdCardUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setIdCardError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setIdCardError("Please upload an image file (JPG, PNG, or WebP) of your University ID Card.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Compress on canvas to keep payload fast & high clarity
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setIdCardError("Could not process image.");
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.78);
        setIdCardDataUrl(compressed);
        setIdCardFileName(file.name);
      };
      img.onerror = () => setIdCardError("Invalid image file.");
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  async function handleStartExam() {
    if (!idCardDataUrl) {
      setIdCardError("University ID Card upload is mandatory.");
      return;
    }
    if (!webcamReady) {
      setIdCardError("Live Webcam verification is mandatory before starting the exam.");
      return;
    }
    const initialSnapshotDataUrl = captureSnapshotDataUrl();
    if (!initialSnapshotDataUrl) {
      setIdCardError("Could not capture a clear frame from your webcam. Wait 1 second or re-enable camera.");
      return;
    }
    if (!rulesAccepted) {
      setIdCardError("Please accept the Assessment Rules & Regulations.");
      return;
    }

    setStartingExam(true);
    setIdCardError("");
    try {
      const res = await fetch("/api/assessment/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regId: candidate?.regId,
          sessionToken,
          idCardDataUrl,
          idCardFileName,
          rulesAccepted,
          webcamConsent: true,
          initialSnapshotDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIdCardError(data.error || "Unable to start test.");
        return;
      }

      setStartedAt(data.startedAt);
      if (typeof data.remainingSeconds === "number" && data.remainingSeconds > 0) {
        setSecondsLeft(data.remainingSeconds);
      }
      if (document.documentElement.requestFullscreen) {
        try {
          await document.documentElement.requestFullscreen();
          setIsFullscreen(true);
        } catch {
          setIsFullscreen(false);
        }
      }
      setStage("exam");
    } catch {
      setIdCardError("Network error while unlocking assessment.");
    } finally {
      setStartingExam(false);
    }
  }

  function formatTimer(secs: number) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function handleCodeKeyDown(
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    getter: string,
    setter: (val: string) => void
  ) {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = getter.substring(0, start) + "    " + getter.substring(end);
      setter(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  }

  const answeredMcqCount = Object.keys(mcqAnswers).length;

  // =====================================================
  // STAGE 1: LOGIN GATE
  // =====================================================
  if (stage === "login") {
    return (
      <div className="min-h-screen bg-[#1B2420] text-[#FAF8F5] flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-[#FAF8F5] text-[#1B2420] rounded-2xl shadow-2xl border border-[#C5A866]/50 overflow-hidden">
          <div className="bg-[#1B2420] px-7 py-6 border-b border-[#C5A866]/40 text-center">
            <img
              src="/images/logo-horizontal-white.png"
              alt="Sandline Studio"
              className="h-9 mx-auto mb-3 object-contain"
            />
            <span className="inline-block text-[10px] font-bold tracking-[0.22em] uppercase text-[#C5A866]">
              Campus Hiring • Round 3 Assessment
            </span>
            <h1 className="text-xl font-semibold text-white mt-1 font-[Georgia,serif]">
              Frontend Developer Technical Test
            </h1>
          </div>

          <form onSubmit={handleLogin} className="p-7 space-y-5">
            <div className="bg-[#1B2420] text-[#E8D3A2] border border-[#C5A866]/50 rounded-lg p-3.5 text-xs leading-relaxed">
              <strong className="text-[#C5A866] uppercase tracking-wider text-[10px] block mb-0.5">
                Official Assessment Window
              </strong>
              <span className="font-semibold text-white">5th December 2026 • 2:00 PM – 3:30 PM IST</span>
              <span className="block text-[11px] text-slate-300 mt-0.5">
                Portal entry opens strictly at 2:00 PM IST and auto-closes at 3:30 PM IST.
              </span>
            </div>

            <div className="bg-[#F3EFE6] border border-[#C5A866]/40 rounded-lg p-3.5 text-xs text-[#3D4A43] leading-relaxed">
              <strong className="text-[#1B2420] block mb-0.5">Candidate Login Instructions:</strong>
              Enter your LPU <strong>Registration ID</strong> and assigned password in the format{" "}
              <code className="bg-white px-1.5 py-0.5 rounded border text-[#0E4B4A] font-semibold">
                &lt;RegID&gt;@sandline.in
              </code>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#495057] mb-1.5">
                University Registration ID
              </label>
              <input
                type="text"
                value={regId}
                onChange={(e) => setRegId(e.target.value)}
                placeholder="e.g. 12518293"
                required
                autoComplete="off"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-[#1B2420] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4B4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#495057] mb-1.5">
                Portal Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="e.g. 12518293@sandline.in"
                  required
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 bg-white text-[#1B2420] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4B4A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#1B2420]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="w-full py-3 rounded-lg bg-[#1B2420] hover:bg-[#0E4B4A] text-white font-semibold text-sm tracking-wide transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Lock size={15} />
              <span>{verifying ? "Verifying Credentials..." : "Verify & Proceed to ID Check"}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // =====================================================
  // STAGE 2: ID CARD UPLOAD & RULES & REGULATIONS
  // =====================================================
  if (stage === "onboarding" && candidate) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-[#1B2420] py-8 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header Banner */}
          <div className="bg-[#1B2420] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 border border-[#C5A866]/50">
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#C5A866]">
                Candidate Identity Verification
              </div>
              <h1 className="text-xl font-semibold font-[Georgia,serif] mt-1">
                Welcome, {candidate.name}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Registration ID: <span className="font-mono text-[#E8D3A2]">{candidate.regId}</span> •{" "}
                {candidate.role}
              </p>
            </div>
            <div className="bg-[#24332C] border border-[#C5A866]/40 rounded-lg px-4 py-2.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#C5A866]">5 Dec • 2:00 PM – 3:30 PM IST</div>
              <div className="text-sm font-semibold">15 MCQs + 2 Coding • Hard Cutoff 3:30 PM</div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* University ID Upload Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#0E4B4A] font-semibold text-sm mb-2">
                  <Upload size={17} />
                  <span>Step 1: Upload University ID Card Photo (Mandatory)</span>
                </div>
                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                  Upload a clear photo showing your <strong>full name, photograph, and LPU Registration ID</strong>. Your test will only unlock after valid ID submission.
                </p>

                <label className="block border-2 border-dashed border-slate-300 hover:border-[#0E4B4A] rounded-xl p-5 text-center cursor-pointer transition bg-[#FAF8F5]">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleIdCardUpload}
                    className="hidden"
                  />
                  {idCardDataUrl ? (
                    <div className="space-y-3">
                      <img
                        src={idCardDataUrl}
                        alt="Uploaded University ID Card"
                        className="max-h-52 mx-auto rounded-lg border border-slate-200 object-contain"
                      />
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                        <FileCheck2 size={14} />
                        <span>ID Captured ({idCardFileName}) — Click to replace</span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 space-y-2">
                      <Upload size={28} className="mx-auto text-slate-400" />
                      <div className="text-sm font-medium text-[#1B2420]">
                        Click to Upload LPU ID Card Image
                      </div>
                      <div className="text-[11px] text-slate-500">JPG, PNG or WebP supported</div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Rules & Regulations Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
                <ShieldAlert size={18} />
                <span>Step 2: Strict Proctoring Rules & Regulations</span>
              </div>

              <ol className="space-y-2.5 text-xs text-slate-700 list-decimal pl-4 leading-relaxed">
                <li>
                  <strong>Mandatory Fullscreen Mode:</strong> Clicking Start locks your browser into Fullscreen. Exiting fullscreen triggers an immediate violation.
                </li>
                <li>
                  <strong>Zero Tab-Switch / Alt-Tab Policy:</strong> Leaving this window, switching tabs, or opening another app triggers a warning.{" "}
                  <span className="text-red-700 font-semibold">
                    3 violations will automatically terminate &amp; submit your test.
                  </span>
                </li>
                <li>
                  <strong>Copy, Paste &amp; Right-Click Blocked:</strong> Clipboard copy/paste, cut, right-click, text selection, PrintScreen, and Inspect/DevTools shortcuts are disabled.
                </li>
                <li>
                  <strong>No Extensions or AI Assistants:</strong> Grammarly, ChatGPT/Copilot sidebars, or injected browser overlays are actively monitored and logged as cheating violations. Disable extensions before starting.
                </li>
                <li>
                  <strong>Case-Based Coding Problems (5 Dec 2026, 2:00 PM – 3:30 PM IST):</strong> 15 Moderate MCQs (2 marks each) + 2 Moderate Coding Problems (<strong>Python 3</strong> or <strong>C++17</strong>). Each coding problem runs against <strong>5 test cases (2 sample + 3 hidden)</strong> to evaluate your score. You may attempt any question in any order and submit whenever ready before <strong>3:30 PM IST</strong>.
                </li>
                <li>
                  <strong>One Attempt Only:</strong> Do not refresh or close the browser; all activity and violations are archived for founder review.
                </li>
              </ol>

              <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF8F5] border border-slate-200 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={rulesAccepted}
                  onChange={(e) => setRulesAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#0E4B4A] w-4 h-4 shrink-0"
                />
                <span>
                  I confirm that my uploaded University ID Card is genuine, my webcam will stay ON for live snapshot monitoring, and I agree to strictly follow all proctoring rules above.
                </span>
              </label>

              {/* Step 2b: Mandatory Live Webcam Verification */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Camera size={16} className="text-[#0E4B4A]" />
                    <span className="text-xs font-semibold text-[#1B2420]">
                      Mandatory Live Webcam Check
                    </span>
                  </div>
                  {webcamReady ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <Video size={12} />
                      <span>Webcam Verified</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      <VideoOff size={12} />
                      <span>Camera Off</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-40 h-28 rounded-lg bg-slate-900 border border-slate-300 overflow-hidden shrink-0 flex items-center justify-center relative">
                    <video
                      ref={onboardingVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover scale-x-[-1] ${webcamReady ? "block" : "hidden"}`}
                    />
                    {!webcamReady && (
                      <div className="text-[11px] text-slate-400 text-center px-2">
                        Camera Preview Off
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2 text-xs text-slate-600">
                    <p>
                      Sit in a well-lit room with your face clearly visible. Sandline&apos;s proctoring monitor captures automated webcam snapshots throughout your test. Turning off or covering your camera logs a violation.
                    </p>
                    <button
                      type="button"
                      onClick={enableWebcam}
                      className="px-3.5 py-2 rounded-lg bg-[#1B2420] hover:bg-[#0E4B4A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Camera size={14} />
                      <span>{webcamReady ? "Re-verify Webcam" : "Enable & Verify Webcam"}</span>
                    </button>
                  </div>
                </div>

                {webcamError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                    <span>{webcamError}</span>
                  </div>
                )}
              </div>

              {idCardError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{idCardError}</span>
                </div>
              )}

              {startsInSeconds > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                  <span>
                    <strong>Early Check-In Open:</strong> Complete your ID Card upload, Webcam verification &amp; rules now. Questions unlock at <strong>2:00 PM IST</strong>.
                  </span>
                  <span className="font-mono font-bold shrink-0">
                    {String(Math.floor(startsInSeconds / 60)).padStart(2, "0")}:
                    {String(startsInSeconds % 60).padStart(2, "0")}
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={!idCardDataUrl || !webcamReady || !rulesAccepted || startingExam || startsInSeconds > 0}
                onClick={handleStartExam}
                className="w-full py-3 rounded-lg bg-[#0E4B4A] hover:bg-[#1B2420] text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Maximize2 size={15} />
                <span>
                  {startsInSeconds > 0
                    ? `Verification Ready • Test Unlocks at 2:00 PM IST (${String(Math.floor(startsInSeconds / 60)).padStart(2, "0")}:${String(startsInSeconds % 60).padStart(2, "0")})`
                    : startingExam
                    ? "Unlocking Proctored Session..."
                    : "Enter Fullscreen & Start Test →"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // STAGE 4: SUBMITTED RECEIPT
  // =====================================================
  if (stage === "submitted" && receipt) {
    return (
      <div className="min-h-screen bg-[#1B2420] text-white flex items-center justify-center px-4 py-10">
        <div className="max-w-lg w-full bg-[#FAF8F5] text-[#1B2420] rounded-2xl border border-[#C5A866] p-8 text-center shadow-2xl space-y-5">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 size={32} />
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#C5A866]">
              Sandline Studio • Round 3 Complete
            </span>
            <h1 className="text-2xl font-semibold font-[Georgia,serif] mt-1">
              Assessment Submitted Successfully
            </h1>
            <p className="text-xs text-slate-600 mt-2">
              {receipt.status === "auto_submitted_violation"
                ? "Your test was automatically terminated and submitted due to reaching the maximum proctoring violation limit (3 warnings)."
                : receipt.status === "auto_submitted_timeout"
                ? "Time expired — your responses were automatically saved and submitted."
                : "Thank you for completing the Round 3 assessment. Our engineering team will evaluate your MCQ score, code solutions, and ID verification."}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Candidate:</span>
              <span className="font-semibold">
                {candidate?.name} ({candidate?.regId})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Submission ID:</span>
              <span className="font-mono font-semibold text-[#0E4B4A]">{receipt.submissionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">MCQs Attempted:</span>
              <span className="font-semibold">{answeredMcqCount} / 15</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Proctoring Warnings Logged:</span>
              <span className={`font-semibold ${violations.length > 0 ? "text-red-600" : "text-emerald-700"}`}>
                {violations.length} / {MAX_PROCTOR_WARNINGS}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            You may now close this tab. Shortlisted finalists for final interviews will be notified through the LPU Placement Cell.
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // STAGE 3: ACTIVE PROCTORED EXAM
  // =====================================================
  const currentMcq = activeView.kind === "mcq" ? ROUND3_MCQS[activeView.index] : null;
  const currentCoding = activeView.kind === "code" ? ROUND3_CODING[activeView.index] : null;

  return (
    <div
      className="min-h-screen bg-[#F5F3EE] text-[#1B2420] select-none flex flex-col"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Proctoring Control Bar */}
      <header className="sticky top-0 z-30 bg-[#1B2420] text-white border-b border-[#C5A866]/40 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/images/logo-emblem-trimmed.png" alt="Sandline" className="w-7 h-7 object-contain" />
          <div>
            <div className="text-xs font-semibold tracking-wide flex items-center gap-2">
              <span>Sandline Round 3 Assessment</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#24332C] text-[#E8D3A2] font-mono">
                {candidate?.regId}
              </span>
            </div>
            <div className="text-[11px] text-slate-300">{candidate?.name}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border ${
              violations.length > 0
                ? "bg-red-950/70 border-red-500 text-red-200"
                : "bg-emerald-950/60 border-emerald-600/50 text-emerald-200"
            }`}
          >
            <ShieldCheck size={14} />
            <span>
              Warnings: {violations.length}/{MAX_PROCTOR_WARNINGS}
            </span>
          </div>

          <div
            className={`px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold flex items-center gap-1.5 border ${
              secondsLeft < 300
                ? "bg-red-900/70 border-red-400 text-red-100 animate-pulse"
                : "bg-[#24332C] border-[#C5A866]/50 text-[#E8D3A2]"
            }`}
          >
            <Clock size={15} />
            <span>{formatTimer(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            disabled={submitting}
            className="px-4 py-1.5 rounded-lg bg-[#C5A866] hover:bg-[#E8D3A2] text-[#1B2420] font-bold text-xs tracking-wide transition cursor-pointer"
          >
            Submit Test
          </button>
        </div>
      </header>

      {/* Blocked Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-red-700 text-white px-4 py-2.5 rounded-lg shadow-xl text-xs font-semibold flex items-center gap-2">
          <ShieldAlert size={15} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Fullscreen Restore Blocker */}
      {!isFullscreen && (
        <div className="fixed inset-0 z-50 bg-[#1B2420]/95 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white text-[#1B2420] rounded-2xl p-6 text-center space-y-4 border-2 border-red-500 shadow-2xl">
            <AlertTriangle size={36} className="mx-auto text-red-600" />
            <h2 className="text-lg font-bold">Fullscreen Mode Required</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              You exited fullscreen mode. This event has been logged ({violations.length}/{MAX_PROCTOR_WARNINGS} warnings). Return to fullscreen immediately to continue your exam.
            </p>
            <button
              type="button"
              onClick={() => {
                document.documentElement
                  .requestFullscreen()
                  .then(() => setIsFullscreen(true))
                  .catch(() => {});
              }}
              className="w-full py-2.5 rounded-lg bg-[#0E4B4A] text-white font-semibold text-sm cursor-pointer"
            >
              Restore Fullscreen &amp; Continue
            </button>
          </div>
        </div>
      )}

      {/* Violation Warning Modal */}
      {warningModal && isFullscreen && (
        <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white text-[#1B2420] rounded-2xl p-6 space-y-4 border-2 border-red-600 shadow-2xl">
            <div className="flex items-center gap-2 text-red-700 font-bold text-base">
              <ShieldAlert size={22} />
              <span>
                Proctoring Violation Warning ({violations.length}/{MAX_PROCTOR_WARNINGS})
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed bg-red-50 border border-red-200 p-3 rounded-lg">
              <strong>Detected:</strong> {warningModal.detail}
              <br />
              {violations.length >= MAX_PROCTOR_WARNINGS
                ? "Maximum warnings reached. Automatically submitting your test now..."
                : `Remaining warnings before automatic termination: ${
                    MAX_PROCTOR_WARNINGS - violations.length
                  }`}
            </p>
            {violations.length < MAX_PROCTOR_WARNINGS && (
              <button
                type="button"
                onClick={() => setWarningModal(null)}
                className="w-full py-2.5 rounded-lg bg-[#1B2420] text-white text-xs font-semibold cursor-pointer"
              >
                Acknowledge &amp; Resume Exam
              </button>
            )}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white text-[#1B2420] rounded-2xl p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h3 className="text-lg font-bold">Submit Final Assessment?</h3>
            <div className="text-xs text-slate-600 space-y-1.5 bg-[#FAF8F5] p-3.5 rounded-lg border">
              <div>
                • <strong>MCQs Answered:</strong> {answeredMcqCount} of {ROUND3_MCQS.length}
              </div>
              <div className="flex justify-between">
                <span>• <strong>Coding Q1 ({code1Lang.toUpperCase()}):</strong></span>
                <span className={code1PassToken ? "text-emerald-700 font-bold" : "text-amber-700 font-semibold"}>
                  {code1PassToken
                    ? "5/5 Test Cases Passed ✅"
                    : code1RunResult
                    ? `${code1RunResult.passedCount}/5 Cases Passed`
                    : "Not verified yet"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>• <strong>Coding Q2 ({code2Lang.toUpperCase()}):</strong></span>
                <span className={code2PassToken ? "text-emerald-700 font-bold" : "text-amber-700 font-semibold"}>
                  {code2PassToken
                    ? "5/5 Test Cases Passed ✅"
                    : code2RunResult
                    ? `${code2RunResult.passedCount}/5 Cases Passed`
                    : "Not verified yet"}
                </span>
              </div>
            </div>
            {(!code1PassToken || !code2PassToken) && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                <strong>Tip:</strong> Any coding problem without verified test cases will still submit your written code, or you can go back and click <em>Run &amp; Verify</em> first.
              </div>
            )}
            <p className="text-xs text-slate-500">
              Once submitted, you cannot reopen or edit your responses.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Back to Exam
              </button>
              <button
                type="button"
                onClick={() => submitAssessment("submitted")}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-lg bg-[#0E4B4A] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
              >
                {submitting ? "Submitting..." : "Confirm Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 grid lg:grid-cols-[260px_1fr] gap-5">
        {/* Question Palette Sidebar */}
        <aside className="bg-white rounded-xl border border-slate-200 p-4 h-fit space-y-5 shadow-sm">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#1B2420] mb-2.5">
              <span className="flex items-center gap-1.5">
                <ListChecks size={15} className="text-[#0E4B4A]" />
                Section A: 15 MCQs
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {answeredMcqCount}/15
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {ROUND3_MCQS.map((q, idx) => {
                const isCurrent = activeView.kind === "mcq" && activeView.index === idx;
                const isAnswered = mcqAnswers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setActiveView({ kind: "mcq", index: idx })}
                    className={`h-9 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      isCurrent
                        ? "bg-[#C5A866] text-[#1B2420] border-[#1B2420]"
                        : isAnswered
                        ? "bg-[#0E4B4A] text-white border-[#0E4B4A]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {q.id}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B2420] mb-2.5">
              <Code2 size={15} className="text-[#0E4B4A]" />
              <span>Section B: Coding (Python / C++)</span>
            </div>
            <div className="space-y-2">
              {ROUND3_CODING.map((c, idx) => {
                const isCurrent = activeView.kind === "code" && activeView.index === idx;
                const isPassed = idx === 0 ? Boolean(code1PassToken) : Boolean(code2PassToken);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setRunError(null);
                      setActiveView({ kind: "code", index: idx });
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold transition border cursor-pointer ${
                      isCurrent
                        ? "bg-[#1B2420] text-[#E8D3A2] border-[#C5A866]"
                        : isPassed
                        ? "bg-emerald-50 text-emerald-900 border-emerald-400"
                        : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate">{c.title}</span>
                      {isPassed && (
                        <CheckCircle2 size={13} className="shrink-0 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-[10px] opacity-75 mt-0.5">{c.topic}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t pt-3 text-[10px] text-slate-500 space-y-1">
            <div>• Anti-paste &amp; extension guard active</div>
            <div>• Tab switch &amp; blur auto-logged</div>
          </div>
        </aside>

        {/* Active Content Panel */}
        <main className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          {currentMcq && activeView.kind === "mcq" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#1B2420] text-[#E8D3A2]">
                    Question {currentMcq.id} of 15
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#EAF2EF] text-[#0E4B4A]">
                    {currentMcq.category} • {currentMcq.topic}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500">2 Marks</span>
              </div>

              <h2 className="text-base font-semibold text-[#1B2420] leading-relaxed">
                {currentMcq.question}
              </h2>

              {currentMcq.codeSnippet && (
                <pre className="bg-[#1B2420] text-[#E8D3A2] p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-[#C5A866]/30">
                  {currentMcq.codeSnippet}
                </pre>
              )}

              <div className="space-y-2.5">
                {currentMcq.options.map((opt, optIdx) => {
                  const selected = mcqAnswers[currentMcq.id] === optIdx;
                  const letter = ["A", "B", "C", "D"][optIdx];
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setMcqAnswers((prev) => ({ ...prev, [currentMcq.id]: optIdx }))
                      }
                      className={`w-full text-left p-3.5 rounded-xl border text-sm transition flex items-start gap-3 cursor-pointer ${
                        selected
                          ? "bg-[#EAF2EF] border-[#0E4B4A] ring-1 ring-[#0E4B4A] font-semibold text-[#1B2420]"
                          : "bg-white border-slate-200 hover:border-slate-400 text-slate-800"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? "bg-[#0E4B4A] text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="leading-relaxed">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <button
                  type="button"
                  disabled={activeView.index === 0}
                  onClick={() =>
                    setActiveView({ kind: "mcq", index: Math.max(0, activeView.index - 1) })
                  }
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  ← Previous
                </button>

                {activeView.index < ROUND3_MCQS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveView({ kind: "mcq", index: activeView.index + 1 })
                    }
                    className="px-5 py-2 rounded-lg bg-[#1B2420] hover:bg-[#0E4B4A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save &amp; Next →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveView({ kind: "code", index: 0 })}
                    className="px-5 py-2 rounded-lg bg-[#0E4B4A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Proceed to Coding Section →
                  </button>
                )}
              </div>
            </div>
          )}

          {currentCoding && activeView.kind === "code" && (
            <div className="grid xl:grid-cols-2 gap-6">
              {/* Left: Problem Statement */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-[#1B2420] text-[#E8D3A2] text-[10px] font-bold uppercase">
                    {currentCoding.difficulty}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#EAF2EF] text-[#0E4B4A] text-[10px] font-semibold">
                    {currentCoding.topic}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#1B2420]">{currentCoding.title}</h2>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {currentCoding.problemStatement}
                </p>

                <div className="bg-[#FAF8F5] rounded-lg p-3.5 border text-xs space-y-2">
                  <div>
                    <strong className="text-[#1B2420]">Input Format:</strong>
                    <div className="text-slate-600 whitespace-pre-line mt-0.5">
                      {currentCoding.inputFormat}
                    </div>
                  </div>
                  <div>
                    <strong className="text-[#1B2420]">Output Format:</strong>
                    <div className="text-slate-600 mt-0.5">{currentCoding.outputFormat}</div>
                  </div>
                  <div>
                    <strong className="text-[#1B2420]">Constraints:</strong>
                    <ul className="list-disc pl-4 text-slate-600 font-mono text-[11px] mt-0.5">
                      {currentCoding.constraints.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {currentCoding.samples.map((s, sIdx) => (
                    <div key={sIdx} className="border rounded-lg p-3 text-xs bg-slate-50 space-y-1.5">
                      <div className="font-bold text-[#0E4B4A]">Sample Case {sIdx + 1}</div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Input</div>
                          <pre className="bg-white border p-2 rounded font-mono text-[11px] mt-0.5">
                            {s.input}
                          </pre>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Output</div>
                          <pre className="bg-white border p-2 rounded font-mono text-[11px] mt-0.5">
                            {s.output}
                          </pre>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-600">{s.explanation}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Code Editor */}
              {(() => {
                const isFirst = activeView.index === 0;
                const lang = isFirst ? code1Lang : code2Lang;
                const code = isFirst ? code1Source : code2Source;
                const setLang = isFirst ? setCode1Lang : setCode2Lang;
                const setCode = isFirst ? setCode1Source : setCode2Source;
                const runResult = isFirst ? code1RunResult : code2RunResult;
                const passToken = isFirst ? code1PassToken : code2PassToken;
                const invalidatePass = () => {
                  if (isFirst) {
                    setCode1PassToken(null);
                    setCode1RunResult(null);
                  } else {
                    setCode2PassToken(null);
                    setCode2RunResult(null);
                  }
                };

                return (
                  <div className="flex flex-col h-full">
                    <div className="bg-[#1B2420] text-white px-4 py-2.5 rounded-t-xl flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#C5A866] font-semibold">Language:</span>
                        {(["python", "cpp"] as const).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => {
                              if (l !== lang) {
                                setLang(l);
                                setCode(currentCoding.starterCode[l]);
                                invalidatePass();
                              }
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                              lang === l
                                ? "bg-[#C5A866] text-[#1B2420]"
                                : "bg-[#24332C] text-slate-200 hover:bg-slate-700"
                            }`}
                          >
                            {l === "python" ? "Python 3" : "C++17"}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCode(currentCoding.starterCode[lang]);
                          invalidatePass();
                        }}
                        className="text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw size={12} />
                        <span>Reset Template</span>
                      </button>
                    </div>

                    <textarea
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        invalidatePass();
                      }}
                      onKeyDown={(e) => handleCodeKeyDown(e, code, (v) => { setCode(v); invalidatePass(); })}
                      onPaste={(e) => {
                        e.preventDefault();
                        showToast("Pasting external code is disabled.");
                      }}
                      onCopy={(e) => {
                        e.preventDefault();
                        showToast("Copying code is disabled.");
                      }}
                      onCut={(e) => {
                        e.preventDefault();
                        showToast("Cutting code is disabled.");
                      }}
                      onDrop={(e) => e.preventDefault()}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      data-gramm="false"
                      data-gramm_editor="false"
                      data-enable-grammarly="false"
                      data-ms-editor="false"
                      className="min-h-[300px] w-full bg-[#0F1714] text-[#F1F5F9] font-mono text-xs p-4 rounded-b-xl border border-t-0 border-slate-700 focus:outline-none leading-relaxed resize-y select-text"
                    />

                    {/* Run & Verify Action Bar */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={runningCode}
                        onClick={() => handleRunCode(currentCoding.id, lang, code)}
                        className="px-4 py-2 rounded-lg bg-[#C5A866] hover:bg-[#E8D3A2] text-[#1B2420] font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {runningCode ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            <span>Compiling &amp; Running 5 Test Cases...</span>
                          </>
                        ) : (
                          <>
                            <Play size={14} />
                            <span>Run &amp; Verify All 5 Test Cases</span>
                          </>
                        )}
                      </button>

                      {runResult && (
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full ${
                            runResult.allPassed
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : "bg-red-100 text-red-700 border border-red-300"
                          }`}
                        >
                          {runResult.allPassed
                            ? `All ${runResult.passedCount}/${runResult.totalCount} Passed — Unlocked ✅`
                            : `${runResult.passedCount}/${runResult.totalCount} Cases Passed`}
                        </span>
                      )}
                    </div>

                    {runError && (
                      <div className="mt-2.5 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                        {runError}
                      </div>
                    )}

                    {/* Test Case Results Breakdown */}
                    {runResult && (
                      <div className="mt-3 border rounded-xl bg-slate-50 p-3 space-y-2 max-h-60 overflow-y-auto">
                        {runResult.verdicts.map((v) => (
                          <div
                            key={v.caseId}
                            className={`p-2.5 rounded-lg border text-xs ${
                              v.passed
                                ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                                : "bg-red-50/70 border-red-200 text-red-900"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="flex items-center gap-1.5">
                                {v.passed ? (
                                  <CheckCircle2 size={14} className="text-emerald-600" />
                                ) : (
                                  <XCircle size={14} className="text-red-600" />
                                )}
                                <span>
                                  {v.isSample ? `Sample Case ${v.caseId}` : `Hidden Case ${v.caseId}`} — {v.status}
                                </span>
                              </span>
                              {v.timeMs && <span className="font-mono text-[10px] opacity-70">{v.timeMs}</span>}
                            </div>

                            {v.isSample && !v.passed && (
                              <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono text-[11px]">
                                <div className="bg-white p-1.5 rounded border">
                                  <span className="text-[10px] text-slate-500 block">Expected:</span>
                                  {v.expectedOutput}
                                </div>
                                <div className="bg-white p-1.5 rounded border">
                                  <span className="text-[10px] text-slate-500 block">Your Output:</span>
                                  {v.actualOutput || "(empty)"}
                                </div>
                              </div>
                            )}

                            {v.errorMessage && (
                              <pre className="mt-1.5 bg-white p-2 rounded border text-[10px] font-mono text-red-700 overflow-x-auto whitespace-pre-wrap">
                                {v.errorMessage}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 mt-2 border-t">
                      <button
                        type="button"
                        onClick={() => {
                          setRunError(null);
                          if (isFirst) {
                            setActiveView({ kind: "mcq", index: ROUND3_MCQS.length - 1 });
                          } else {
                            setActiveView({ kind: "code", index: 0 });
                          }
                        }}
                        className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
                      >
                        ← Previous Question
                      </button>

                      {isFirst ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRunError(null);
                            setActiveView({ kind: "code", index: 1 });
                          }}
                          className="px-5 py-2 rounded-lg bg-[#1B2420] hover:bg-[#0E4B4A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Next: Coding Problem 2 →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowSubmitConfirm(true)}
                          className="px-5 py-2 rounded-lg bg-[#0E4B4A] hover:bg-[#1B2420] text-white text-xs font-semibold cursor-pointer"
                        >
                          Review &amp; Submit Test →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </main>
      </div>

      {/* Floating Live Webcam Proctoring Widget */}
      <div className="fixed bottom-4 right-4 z-40 w-40 rounded-xl overflow-hidden shadow-2xl border border-[#C5A866]/60 bg-[#1B2420] text-white">
        <div className="relative h-24 bg-black flex items-center justify-center">
          <video
            ref={examVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover scale-x-[-1] ${webcamReady ? "block" : "hidden"}`}
          />
          {!webcamReady && (
            <div className="text-[10px] text-red-300 text-center px-2">
              Camera Disconnected
            </div>
          )}
          <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-semibold flex items-center gap-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                webcamReady ? "bg-emerald-400 animate-pulse" : "bg-red-500"
              }`}
            />
            <span>{webcamReady ? "CAM LIVE" : "CAM OFF"}</span>
          </div>
        </div>
        <div className="px-2 py-1 text-[9px] text-slate-300 flex items-center justify-between bg-[#141B18]">
          <span>Proctor Snap</span>
          <span>{lastSnapshotTime || "Active"}</span>
        </div>
      </div>
    </div>
  );
}
