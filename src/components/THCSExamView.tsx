import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ExamGradeLevel } from '../types/curriculum';
import {
  ALL_GRADE_EXAMS,
  ALL_EXAM_GRADES,
  getExamSubjectLabel,
  getExamShortLabel,
  getStandardClassesForGrade,
  StudentSubmission,
  LiveExamSession,
  TabViolationEvent,
  TEACHER_EXAM_PASS,
  TEACHER_PASSWORDS,
  isTeacherPasswordValid,
  EXAM_STORAGE_KEY,
} from '../data/examData';
import {
  FileText,
  CheckCircle2,
  Clock,
  Send,
  Lock,
  Unlock,
  Award,
  Download,
  Trash2,
  Eye,
  RefreshCw,
  Search,
  BookOpen,
  Filter,
  X,
  HelpCircle,
  Sparkles,
  Printer,
  XCircle,
  AlertCircle,
  Check,
  Cloud,
  Wifi,
  ChevronDown,
  ChevronUp,
  Table,
  Trophy,
  Monitor,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { playLaserChirp, playSuccessChirp, playCyberBeep } from '../utils/audio';
import {
  saveSubmissionToCloud,
  subscribeToSubmissions,
  fetchAllSubmissions,
  updateSubmissionInCloud,
  deleteSubmissionFromCloud,
  startOrUpdateLiveSession,
  subscribeToLiveSessions,
  isQuotaExceededError,
} from '../services/firebase';
import { VisitorLeaderboardView } from './VisitorLeaderboardView';
import { LiveExamMonitorView } from './LiveExamMonitorView';

const SUBMISSION_COOLDOWN_MS = 5 * 60 * 1000;
const LAST_SUBMIT_TS_KEY = 'cong_nghe_thcs_last_submit_ts_v1';
const FIRESTORE_UPGRADE_URL =
  'https://console.firebase.google.com/project/mythical-digit-gsmzh/firestore/databases/ai-studio-cngnghthcsgvnguy-962c5768-34f8-44a5-8e5a-4c1e95748386/data?openUpgradeDialog=true';

function getCooldownRemainingSeconds(): number {
  try {
    const raw = localStorage.getItem(LAST_SUBMIT_TS_KEY);
    if (!raw) return 0;
    const lastTs = Number(raw);
    if (!Number.isFinite(lastTs) || lastTs <= 0) return 0;
    const diffMs = lastTs + SUBMISSION_COOLDOWN_MS - Date.now();
    return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
  } catch {
    return 0;
  }
}

function formatCooldown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface THCSExamViewProps {
  initialGrade?: ExamGradeLevel;
  selectedGrade?: ExamGradeLevel;
  onSelectGrade?: (grade: ExamGradeLevel) => void;
  onBackToCurriculum?: () => void;
}

export const THCSExamView: React.FC<THCSExamViewProps> = ({
  initialGrade = 8,
  selectedGrade: propSelectedGrade,
  onSelectGrade,
  onBackToCurriculum,
}) => {
  // Mode: student exam vs visitor leaderboard vs teacher dashboard
  const [activeTab, setActiveTab] = useState<'student' | 'visitor' | 'teacher'>('student');

  // Selected Grade for the exam
  const [selectedGrade, setSelectedGrade] = useState<ExamGradeLevel>(
    propSelectedGrade ?? initialGrade
  );
  const currentExam = ALL_GRADE_EXAMS[selectedGrade];

  // Student Form State
  const [studentName, setStudentName] = useState('');
  const [studentNickname, setStudentNickname] = useState('cute student');
  const [studentClass, setStudentClass] = useState(`${selectedGrade}A1`);
  const [examStarted, setExamStarted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Student Answers
  const [mcAnswers, setMcAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [essayAnswers, setEssayAnswers] = useState<Record<number, string>>({});

  // Submitted result state for student
  const [submittedResult, setSubmittedResult] = useState<StudentSubmission | null>(null);
  const [showSubmitConfirmModal, setShowSubmitConfirmModal] = useState(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);
  const [cloudSaveStatus, setCloudSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [startFormError, setStartFormError] = useState('');
  const [pendingGradeSwitch, setPendingGradeSwitch] = useState<ExamGradeLevel | null>(null);

  // Teacher State
  const [isTeacherAuthenticated, setIsTeacherAuthenticated] = useState(false);
  const [teacherPasswordInput, setTeacherPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<StudentSubmission | null>(null);
  const [pendingDeleteSub, setPendingDeleteSub] = useState<{ id: string; name: string } | null>(null);
  const [teacherToast, setTeacherToast] = useState<string | null>(null);
  const [isRefreshingCloud, setIsRefreshingCloud] = useState(false);

  // Teacher grading modal state
  const [gradingEssayScores, setGradingEssayScores] = useState<Record<number, number>>({});
  const [gradingFeedback, setGradingFeedback] = useState('');
  const [teacherMCFilter, setTeacherMCFilter] = useState<'all' | 'wrong' | 'correct'>('all');
  const [teacherMCExpanded, setTeacherMCExpanded] = useState(true);
  const [expandedTableSubId, setExpandedTableSubId] = useState<string | null>(null);

  // Teacher Filter
  const [filterGrade, setFilterGrade] = useState<'ALL' | ExamGradeLevel>('ALL');
  const [filterClass, setFilterClass] = useState('ALL');
  const [searchStudent, setSearchStudent] = useState('');

  // Live Cloud Connection State
  const [isCloudConnected, setIsCloudConnected] = useState(true);
  const [cloudQuotaExceeded, setCloudQuotaExceeded] = useState(false);

  // 5-minute anti-spam submission cooldown
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState<number>(() =>
    getCooldownRemainingSeconds()
  );
  const [submitRateLimitError, setSubmitRateLimitError] = useState('');

  // Live Exam Monitoring State (Student side)
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  const [liveStartedAtStr, setLiveStartedAtStr] = useState<string>('');
  const [liveStartedAtMs, setLiveStartedAtMs] = useState<number>(0);
  const [currentQuestionId, setCurrentQuestionId] = useState<number>(1);
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [isTabFocused, setIsTabFocused] = useState<boolean>(true);
  const [violationLogs, setViolationLogs] = useState<TabViolationEvent[]>([]);
  const [tabAlertBanner, setTabAlertBanner] = useState<string | null>(null);

  // Live Exam Monitoring State (Teacher side)
  const [teacherSubTab, setTeacherSubTab] = useState<'monitor' | 'submissions'>('submissions');
  const [liveSessions, setLiveSessions] = useState<LiveExamSession[]>([]);

  // Refs for low-overhead, stale-free live sync
  const lastSyncAtMsRef = useRef<number>(0);
  const isAwayRef = useRef<boolean>(false);
  const awayStartMsRef = useRef<number>(0);
  const isSubmittingPromptRef = useRef<boolean>(false);
  const debounceSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCloudFetchAtMsRef = useRef<number>(0);

  const latestLiveStateRef = useRef({
    liveSessionId,
    selectedGrade,
    studentName,
    studentNickname,
    studentClass,
    liveStartedAtStr,
    liveStartedAtMs,
    elapsedSeconds,
    currentQuestionId,
    mcAnswers,
    essayAnswers,
    totalMC: currentExam.multipleChoice.length,
    tabSwitchCount,
    isTabFocused,
    violationLogs,
    examStarted,
    submittedResult,
  });

  latestLiveStateRef.current = {
    liveSessionId,
    selectedGrade,
    studentName,
    studentNickname,
    studentClass,
    liveStartedAtStr,
    liveStartedAtMs,
    elapsedSeconds,
    currentQuestionId,
    mcAnswers,
    essayAnswers,
    totalMC: currentExam.multipleChoice.length,
    tabSwitchCount,
    isTabFocused,
    violationLogs,
    examStarted,
    submittedResult,
  };

  const pushLiveSessionSnapshot = (override?: Partial<LiveExamSession>) => {
    const s = latestLiveStateRef.current;
    const sessionId = override?.id ?? s.liveSessionId;
    if (!sessionId) return;

    const answers = override?.multipleChoiceAnswers ?? s.mcAnswers;
    const payload: LiveExamSession = {
      id: sessionId,
      grade: override?.grade ?? s.selectedGrade,
      studentName: (override?.studentName ?? s.studentName).trim() || 'Học sinh',
      nickname: (override?.nickname ?? s.studentNickname).trim() || 'cute student',
      studentClass: override?.studentClass ?? s.studentClass,
      startedAt: override?.startedAt ?? s.liveStartedAtStr,
      startedAtMs: override?.startedAtMs ?? s.liveStartedAtMs,
      lastActiveAtMs: Date.now(),
      elapsedSeconds: override?.elapsedSeconds ?? s.elapsedSeconds,
      currentQuestionId: override?.currentQuestionId ?? s.currentQuestionId,
      answeredCount: Object.keys(answers).length,
      totalMC: override?.totalMC ?? s.totalMC,
      multipleChoiceAnswers: answers,
      essayAnswers: override?.essayAnswers ?? s.essayAnswers,
      tabSwitchCount: override?.tabSwitchCount ?? s.tabSwitchCount,
      isTabFocused: override?.isTabFocused ?? s.isTabFocused,
      violationLogs: override?.violationLogs ?? s.violationLogs,
      status: override?.status ?? 'in_progress',
    };

    lastSyncAtMsRef.current = Date.now();
    startOrUpdateLiveSession(payload)
      .then(() => {
        setCloudQuotaExceeded(false);
      })
      .catch((err) => {
        if (isQuotaExceededError(err)) {
          setCloudQuotaExceeded(true);
          setIsCloudConnected(false);
        }
        console.warn('[LiveMonitor] Sync pending:', err);
      });
  };

  const scheduleDebouncedLiveSync = () => {
    if (debounceSyncTimerRef.current) {
      clearTimeout(debounceSyncTimerRef.current);
    }
    debounceSyncTimerRef.current = setTimeout(() => {
      const s = latestLiveStateRef.current;
      if (s.examStarted && !s.submittedResult && s.liveSessionId) {
        pushLiveSessionSnapshot();
      }
    }, 5000);
  };

  // Update default student class only when grade changes and current class does not belong to it
  useEffect(() => {
    if (!examStarted) {
      const validClasses = [
        ...getStandardClassesForGrade(selectedGrade),
        `${selectedGrade}A6`,
        'Khác',
      ];
      if (!validClasses.includes(studentClass)) {
        setStudentClass(`${selectedGrade}A1`);
      }
    }
  }, [selectedGrade, examStarted]);

  // Load submissions from localStorage (fallback cache)
  const loadSubmissions = () => {
    try {
      const raw = localStorage.getItem(EXAM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSubmissions(parsed);
        }
      }
    } catch (err) {
      console.warn('Failed to load submissions', err);
    }
  };

  // Tick down 5-minute submission cooldown every second while active
  useEffect(() => {
    if (cooldownRemainingSec <= 0) {
      setSubmitRateLimitError('');
      return;
    }
    const timer = setInterval(() => {
      const next = getCooldownRemainingSeconds();
      setCooldownRemainingSec(next);
      if (next <= 0) {
        setSubmitRateLimitError('');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownRemainingSec > 0]);

  // Fetch latest submissions directly from Cloud Firestore (with 15s cooldown to avoid spam reads)
  const refreshSubmissionsFromCloud = async (force = true) => {
    const now = Date.now();
    if (!force && now - lastCloudFetchAtMsRef.current < 60000) {
      return;
    }
    if (force && now - lastCloudFetchAtMsRef.current < 15000 && submissions.length > 0) {
      return;
    }
    setIsRefreshingCloud(true);
    try {
      const freshList = await fetchAllSubmissions();
      lastCloudFetchAtMsRef.current = Date.now();
      setSubmissions(freshList);
      setIsCloudConnected(true);
      setCloudQuotaExceeded(false);
    } catch (err) {
      console.warn('Cloud refresh issue, keeping cached submissions:', err);
      setIsCloudConnected(false);
      if (isQuotaExceededError(err)) {
        setCloudQuotaExceeded(true);
      }
    } finally {
      setIsRefreshingCloud(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  // Visitor tab: use lightweight one-off fetch (cached 60s) instead of live onSnapshot
  // Teacher tab (authenticated): use real-time onSnapshot subscription
  useEffect(() => {
    if (activeTab === 'visitor') {
      refreshSubmissionsFromCloud(false);
      return;
    }

    if (activeTab === 'teacher' && isTeacherAuthenticated) {
      const unsubscribe = subscribeToSubmissions(
        (liveSubmissions) => {
          lastCloudFetchAtMsRef.current = Date.now();
          setSubmissions(liveSubmissions);
          setIsCloudConnected(true);
          setCloudQuotaExceeded(false);
        },
        (err) => {
          console.warn('Real-time sync issue, fallback to local', err);
          setIsCloudConnected(false);
          if (isQuotaExceededError(err)) {
            setCloudQuotaExceeded(true);
          }
        }
      );

      return () => {
        unsubscribe();
      };
    }
  }, [activeTab, isTeacherAuthenticated]);

  // Teacher-only subscription to live exam monitoring sessions ONLY when Monitor sub-tab is open
  useEffect(() => {
    if (activeTab !== 'teacher' || !isTeacherAuthenticated || teacherSubTab !== 'monitor') {
      return;
    }
    const unsubLive = subscribeToLiveSessions(
      (sessions) => {
        setLiveSessions(sessions);
        setCloudQuotaExceeded(false);
      },
      (err) => {
        console.warn('Live monitor subscription warning:', err);
        if (isQuotaExceededError(err)) {
          setCloudQuotaExceeded(true);
          setIsCloudConnected(false);
        }
      }
    );
    return () => {
      unsubLive();
    };
  }, [activeTab, isTeacherAuthenticated, teacherSubTab]);

  // Timer + 40s lightweight heartbeat for live exam monitoring
  useEffect(() => {
    let interval: any = null;
    if (examStarted && !submittedResult) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
        const s = latestLiveStateRef.current;
        if (s.liveSessionId && Date.now() - lastSyncAtMsRef.current >= 40000) {
          pushLiveSessionSnapshot({ elapsedSeconds: s.elapsedSeconds + 1 });
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [examStarted, submittedResult]);

  // Anti-cheat: detect tab switching / window blur while student is taking exam
  useEffect(() => {
    if (!examStarted || submittedResult || !liveSessionId) return;

    const handleAway = (type: 'tab_switch' | 'window_blur') => {
      if (isSubmittingPromptRef.current || isAwayRef.current) return;
      isAwayRef.current = true;
      awayStartMsRef.current = Date.now();

      const s = latestLiveStateRef.current;
      const nextCount = s.tabSwitchCount + 1;
      const newLog: TabViolationEvent = {
        time: new Date().toLocaleTimeString('vi-VN'),
        type,
      };
      const nextLogs = [...s.violationLogs, newLog].slice(-20);

      setTabSwitchCount(nextCount);
      setIsTabFocused(false);
      setViolationLogs(nextLogs);

      pushLiveSessionSnapshot({
        tabSwitchCount: nextCount,
        isTabFocused: false,
        violationLogs: nextLogs,
      });
    };

    const handleReturn = () => {
      if (!isAwayRef.current) return;
      if (document.visibilityState !== 'visible') return;
      isAwayRef.current = false;

      const awaySec = Math.max(
        1,
        Math.round((Date.now() - awayStartMsRef.current) / 1000)
      );
      const s = latestLiveStateRef.current;
      const updatedLogs = s.violationLogs.map((log, idx) =>
        idx === s.violationLogs.length - 1 ? { ...log, durationSec: awaySec } : log
      );

      setIsTabFocused(true);
      setViolationLogs(updatedLogs);
      setTabAlertBanner(
        `Hệ thống vừa ghi nhận em rời khỏi màn hình làm bài (${awaySec} giây) — Lần ${s.tabSwitchCount}. Giáo viên đang giám sát trực tiếp!`
      );
      playCyberBeep(340, 'sawtooth', 0.08);

      pushLiveSessionSnapshot({
        isTabFocused: true,
        violationLogs: updatedLogs,
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleAway('tab_switch');
      } else {
        handleReturn();
      }
    };

    const onWindowBlur = () => {
      handleAway('window_blur');
    };

    const onWindowFocus = () => {
      handleReturn();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('focus', onWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('focus', onWindowFocus);
    };
  }, [examStarted, submittedResult, liveSessionId]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Sync with prop if provided
  useEffect(() => {
    if (propSelectedGrade !== undefined && propSelectedGrade !== selectedGrade) {
      if (!examStarted) {
        setSelectedGrade(propSelectedGrade);
        setSubmittedResult(null);
        setMcAnswers({});
        setEssayAnswers({});
        setElapsedSeconds(0);
      }
    }
  }, [propSelectedGrade]);

  // Student switch grade before starting
  const applyGradeSwitch = (grade: ExamGradeLevel) => {
    if (debounceSyncTimerRef.current) {
      clearTimeout(debounceSyncTimerRef.current);
    }
    isAwayRef.current = false;
    setLiveSessionId(null);
    setTabSwitchCount(0);
    setIsTabFocused(true);
    setViolationLogs([]);
    setTabAlertBanner(null);
    setPendingGradeSwitch(null);
    setShowSubmitConfirmModal(false);

    playCyberBeep(600 + grade * 50, 'sine', 0.04);
    setSelectedGrade(grade);
    onSelectGrade?.(grade);
    setExamStarted(false);
    setSubmittedResult(null);
    setCloudSaveStatus('idle');
    setMcAnswers({});
    setEssayAnswers({});
    setElapsedSeconds(0);
  };

  const handleSelectGradeTab = (grade: ExamGradeLevel) => {
    if (examStarted && !submittedResult) {
      setPendingGradeSwitch(grade);
      return;
    }
    applyGradeSwitch(grade);
  };

  // Student start exam
  const handleStartExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setStartFormError('Vui lòng nhập Họ và Tên của học sinh trước khi bắt đầu.');
      return;
    }
    setStartFormError('');
    playSuccessChirp();
    const nowMs = Date.now();
    const startedStr = new Date().toLocaleTimeString('vi-VN');
    const newLiveId = `live_${nowMs}_${Math.random().toString(36).substring(2, 7)}`;

    const initEssay: Record<number, string> = {};
    currentExam.essay.forEach((q) => {
      initEssay[q.id] = '';
    });

    isAwayRef.current = false;
    setLiveSessionId(newLiveId);
    setLiveStartedAtStr(startedStr);
    setLiveStartedAtMs(nowMs);
    setCurrentQuestionId(1);
    setTabSwitchCount(0);
    setIsTabFocused(true);
    setViolationLogs([]);
    setTabAlertBanner(null);
    setShowSubmitConfirmModal(false);
    setCloudSaveStatus('idle');

    setExamStarted(true);
    setElapsedSeconds(0);
    setMcAnswers({});
    setEssayAnswers(initEssay);
    setSubmittedResult(null);

    // Push initial live session immediately to teacher's monitor
    pushLiveSessionSnapshot({
      id: newLiveId,
      grade: selectedGrade,
      studentName: studentName.trim(),
      nickname: studentNickname.trim() || 'cute student',
      studentClass,
      startedAt: startedStr,
      startedAtMs: nowMs,
      elapsedSeconds: 0,
      currentQuestionId: 1,
      multipleChoiceAnswers: {},
      essayAnswers: initEssay,
      totalMC: currentExam.multipleChoice.length,
      tabSwitchCount: 0,
      isTabFocused: true,
      violationLogs: [],
      status: 'in_progress',
    });
  };

  // Open in-app submit confirmation modal (never blocked by iframe or repeat browser confirm)
  const handleSubmitExam = () => {
    if (isSubmittingExam) return;
    const remaining = getCooldownRemainingSeconds();
    setCooldownRemainingSec(remaining);
    if (remaining > 0) {
      setSubmitRateLimitError(
        `Hệ thống giới hạn mỗi 5 phút chỉ nộp tối đa 1 bài để tránh quá tải. Vui lòng chờ ${formatCooldown(remaining)} nữa.`
      );
    } else {
      setSubmitRateLimitError('');
    }
    setShowSubmitConfirmModal(true);
  };

  // Confirm & persist exam submission
  const confirmAndSubmitExam = async () => {
    if (isSubmittingExam) return;

    const remaining = getCooldownRemainingSeconds();
    if (remaining > 0) {
      setCooldownRemainingSec(remaining);
      setSubmitRateLimitError(
        `Chưa đủ 5 phút kể từ lần nộp trước. Vui lòng chờ thêm ${formatCooldown(remaining)} trước khi nộp lại.`
      );
      return;
    }

    setSubmitRateLimitError('');
    setIsSubmittingExam(true);

    try {
      localStorage.setItem(LAST_SUBMIT_TS_KEY, String(Date.now()));
    } catch {
      // Ignore storage error
    }
    setCooldownRemainingSec(Math.ceil(SUBMISSION_COOLDOWN_MS / 1000));

    if (debounceSyncTimerRef.current) {
      clearTimeout(debounceSyncTimerRef.current);
    }

    const totalMC = currentExam.multipleChoice.length;
    const totalEssay = currentExam.essay.length;

    // Calculate MC Score
    let correct = 0;
    currentExam.multipleChoice.forEach((q) => {
      if (mcAnswers[q.id] === q.correctAnswer) {
        correct++;
      }
    });

    const mcScore10 = Number(((correct / Math.max(1, totalMC)) * 10).toFixed(2));
    const duration = Math.max(1, Math.round(elapsedSeconds / 60));

    const newSubmission: StudentSubmission = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      grade: selectedGrade,
      studentName: studentName.trim(),
      nickname: studentNickname.trim() || 'cute student',
      studentClass,
      submittedAt: new Date().toLocaleString('vi-VN'),
      durationMinutes: duration,
      multipleChoiceAnswers: { ...mcAnswers },
      essayAnswers: { ...essayAnswers },
      correctCount: correct,
      totalMC,
      mcScoreOn10: mcScore10,
      ...(totalEssay === 0 ? { finalScore: mcScore10 } : {}),
      status: totalEssay === 0 ? 'graded' : 'submitted',
    };

    // Update local React state immediately so Teacher / Visitor tabs reflect it right away
    setSubmissions((prev) => [newSubmission, ...prev.filter((s) => s.id !== newSubmission.id)]);

    // Mark live monitor session as submitted
    if (liveSessionId) {
      pushLiveSessionSnapshot({
        status: 'submitted',
        isTabFocused: true,
      });
    }

    setShowSubmitConfirmModal(false);
    setSubmittedResult(newSubmission);
    setCloudSaveStatus('saving');
    playLaserChirp();

    // Persist to Cloud Firestore & LocalStorage for multi-device sync
    try {
      await saveSubmissionToCloud(newSubmission);
      setIsCloudConnected(true);
      setCloudQuotaExceeded(false);
      setCloudSaveStatus('saved');
    } catch (err) {
      console.warn('Saved locally, cloud sync pending:', err);
      setIsCloudConnected(false);
      if (isQuotaExceededError(err)) {
        setCloudQuotaExceeded(true);
      }
      setCloudSaveStatus('error');
    } finally {
      setIsSubmittingExam(false);
    }
  };

  // Retry syncing a submitted result if initial cloud write failed
  const handleRetryCloudSave = async () => {
    if (!submittedResult) return;
    setCloudSaveStatus('saving');
    try {
      await saveSubmissionToCloud(submittedResult);
      setIsCloudConnected(true);
      setCloudQuotaExceeded(false);
      setCloudSaveStatus('saved');
    } catch (err) {
      setIsCloudConnected(false);
      if (isQuotaExceededError(err)) {
        setCloudQuotaExceeded(true);
      }
      setCloudSaveStatus('error');
    }
  };

  // Teacher Authentication
  const handleTeacherLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (isTeacherPasswordValid(teacherPasswordInput)) {
      playSuccessChirp();
      setIsTeacherAuthenticated(true);
      setPasswordError('');
    } else {
      playCyberBeep(300, 'sawtooth', 0.1);
      setPasswordError('Mật khẩu không chính xác! Vui lòng thử lại.');
    }
  };

  // Teacher Save Grade & Feedback
  const handleSaveTeacherGrade = () => {
    if (!selectedSubmission) return;

    const subExam = ALL_GRADE_EXAMS[selectedSubmission.grade];
    const hasEssay = (subExam?.essay?.length || 0) > 0;
    let totalEssay = 0;
    Object.values(gradingEssayScores).forEach((s) => (totalEssay += s));
    const finalScore = hasEssay
      ? Number((selectedSubmission.mcScoreOn10 * 0.7 + totalEssay * 0.3).toFixed(2))
      : selectedSubmission.mcScoreOn10;

    const updatedList = submissions.map((sub) => {
      if (sub.id === selectedSubmission.id) {
        return {
          ...sub,
          teacherEssayScores: gradingEssayScores,
          teacherFeedback: gradingFeedback,
          finalScore,
          status: 'graded' as const,
        };
      }
      return sub;
    });

    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updatedList));
    setSubmissions(updatedList);

    // Sync to Firestore Cloud Database
    updateSubmissionInCloud(selectedSubmission.id, {
      teacherEssayScores: gradingEssayScores,
      teacherFeedback: gradingFeedback,
      finalScore,
      status: 'graded',
    }).catch((err) => console.warn('Cloud update fallback to local', err));

    setSelectedSubmission(null);
    playSuccessChirp();
    setTeacherToast('Đã lưu kết quả chấm điểm và nhận xét của TỔ STEM FSCBN thành công!');
    setTimeout(() => setTeacherToast(null), 4000);
  };

  // Delete submission (using in-app confirmation modal)
  const handleDeleteSubmission = (id: string, name: string) => {
    setPendingDeleteSub({ id, name });
  };

  const confirmDeleteSubmission = () => {
    if (!pendingDeleteSub) return;
    const { id } = pendingDeleteSub;
    const updated = submissions.filter((s) => s.id !== id);
    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updated));
    setSubmissions(updated);
    setPendingDeleteSub(null);

    // Sync delete to Firestore Cloud Database
    deleteSubmissionFromCloud(id).catch((err) =>
      console.warn('Cloud delete fallback to local', err)
    );

    playCyberBeep(400, 'square', 0.05);
  };

  // Export submissions to CSV
  const handleExportCSV = () => {
    if (submissions.length === 0) {
      setTeacherToast('Chưa có bài thi nào để xuất.');
      setTimeout(() => setTeacherToast(null), 3500);
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,\uFEFF';
    csvContent +=
      'STT,Khối lớp,Họ và tên,Biệt danh,Lớp,Thời gian nộp,Số câu trắc nghiệm đúng,Điểm TN (hệ 10),Trạng thái,Nhận xét của GV\n';

    submissions.forEach((sub, idx) => {
      const row = [
        idx + 1,
        `"Lớp ${sub.grade}"`,
        `"${sub.studentName}"`,
        `"${sub.nickname || 'cute student'}"`,
        `"${sub.studentClass}"`,
        `"${sub.submittedAt}"`,
        `"${sub.correctCount}/${sub.totalMC}"`,
        sub.mcScoreOn10,
        sub.status === 'graded' ? 'Đã chấm' : 'Chưa chấm tự luận',
        `"${sub.teacherFeedback || ''}"`,
      ].join(',');
      csvContent += row + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Bang_diem_Cong_nghe_THCS_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Dynamic class options for teacher filter: always ensuring full A1-A5 per grade
  const teacherClassOptions = useMemo(() => {
    if (filterGrade !== 'ALL') {
      const standard = getStandardClassesForGrade(filterGrade);
      const extra = Array.from(
        new Set(
          submissions
            .filter((s) => s.grade === filterGrade)
            .map((s) => s.studentClass)
            .filter((c) => Boolean(c) && !standard.includes(c))
        )
      );
      return {
        isGrouped: false,
        grade: filterGrade,
        classes: [...standard, ...extra],
      };
    } else {
      const groups = ALL_EXAM_GRADES.map((g) => {
        const standard = getStandardClassesForGrade(g);
        const extra = Array.from(
          new Set(
            submissions
              .filter((s) => s.grade === g)
              .map((s) => s.studentClass)
              .filter((c) => Boolean(c) && !standard.includes(c))
          )
        );
        return {
          grade: g,
          classes: [...standard, ...extra],
        };
      });
      return {
        isGrouped: true,
        groups,
      };
    }
  }, [filterGrade, submissions]);

  // Filtered submissions for teacher
  const filteredSubmissions = submissions.filter((sub) => {
    const matchGrade = filterGrade === 'ALL' || sub.grade === filterGrade;
    const matchClass = filterClass === 'ALL' || sub.studentClass === filterClass;
    const q = searchStudent.toLowerCase().trim();
    const matchName =
      !q ||
      sub.studentName.toLowerCase().includes(q) ||
      (sub.nickname && sub.nickname.toLowerCase().includes(q));
    return matchGrade && matchClass && matchName;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-6 sm:py-8 px-3 sm:px-6 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header & Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-cyan-950/40 to-slate-950 border border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.2)]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-500/50 text-cyan-300">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-cyber font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800">
                  CÔNG NGHỆ THCS
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-medium bg-emerald-950/90 text-emerald-300 border border-emerald-600/80 flex items-center gap-1 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                  <Cloud className="w-3 h-3 text-emerald-400" />
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>ĐỒNG BỘ ĐÁM MÂY LIÊN MÁY TỨC THÌ</span>
                </span>
                <h1 className="font-cyber font-bold text-lg sm:text-xl text-slate-100 tracking-wide w-full sm:w-auto">
                  ÔN THI CUỐI KÌ CÔNG NGHỆ 6, 7, 8, 9
                </h1>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Bộ đề ôn thi cuối kì trắc nghiệm chuẩn sách Kết Nối Tri Thức · Tự động chấm điểm hệ 10 &amp; đồng bộ về Bàn giáo viên TỔ STEM FSCBN
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {onBackToCurriculum && (
              <button
                onClick={onBackToCurriculum}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-cyber border border-slate-700 transition-colors cursor-pointer"
              >
                ← Quay lại Bài học
              </button>
            )}

            <div className="flex p-1 rounded-xl bg-slate-900/90 border border-slate-800">
              <button
                onClick={() => {
                  playCyberBeep(600, 'sine', 0.04);
                  setActiveTab('student');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-cyber transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'student'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Học sinh làm bài</span>
              </button>

              <button
                onClick={() => {
                  playCyberBeep(650, 'sine', 0.04);
                  setActiveTab('visitor');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-cyber transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'visitor'
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Khách tham quan</span>
              </button>

              <button
                onClick={() => {
                  playCyberBeep(700, 'sine', 0.04);
                  setActiveTab('teacher');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-cyber transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'teacher'
                    ? 'bg-purple-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Bàn giáo viên</span>
              </button>
            </div>
          </div>
        </div>

        {/* Grade Selector Tabs for Exam (6, 7, 8, 9) */}
        {activeTab === 'student' && !examStarted && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
            <div className="flex items-center gap-2 text-xs font-cyber text-slate-300">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>CHỌN KHỐI LỚP ÔN THI:</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {ALL_EXAM_GRADES.map((g) => {
                const isCurrent = selectedGrade === g;
                return (
                  <button
                    key={g}
                    onClick={() => handleSelectGradeTab(g)}
                    className={`px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isCurrent
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                        : 'bg-slate-950/70 text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800'
                    }`}
                  >
                    <span>LỚP {g}</span>
                    <span className="text-[10px] opacity-75 font-mono">
                      {ALL_GRADE_EXAMS[g].essay.length > 0
                        ? `(${ALL_GRADE_EXAMS[g].multipleChoice.length} TN + ${ALL_GRADE_EXAMS[g].essay.length} TL)`
                        : `(${ALL_GRADE_EXAMS[g].multipleChoice.length} câu TN)`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================== */}
        {/* TAB 1: STUDENT VIEW                                       */}
        {/* ========================================================== */}
        {activeTab === 'student' && (
          <div className="space-y-6">
            {/* Step 1: Student Information Form before starting */}
            {!examStarted && !submittedResult && (
              <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/80 border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.15)] max-w-xl mx-auto">
                <div className="text-center space-y-2 mb-6">
                  <div className="inline-flex p-3 rounded-full bg-cyan-950/80 border border-cyan-500/50 text-cyan-300">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <h2 className="font-cyber font-bold text-xl text-slate-100">
                    ĐĂNG KÝ BẮT ĐẦU {currentExam.title.toUpperCase()}
                  </h2>
                  <p className="text-xs text-cyan-300 font-mono">
                    {currentExam.subTitle}
                  </p>
                  <p className="text-xs text-slate-400">
                    {currentExam.essay.length > 0
                      ? `Cấu trúc đề: ${currentExam.multipleChoice.length} câu trắc nghiệm khách quan + ${currentExam.essay.length} câu tự luận trọng tâm`
                      : `Cấu trúc đề: ${currentExam.multipleChoice.length} câu trắc nghiệm khách quan (Thang điểm 10 · ${(10 / currentExam.multipleChoice.length).toFixed(2)} điểm/câu)`}
                  </p>
                </div>

                <form onSubmit={handleStartExam} className="space-y-4">
                  <div>
                    <label className="block text-xs font-cyber text-slate-300 mb-1.5">
                      HỌ VÀ TÊN HỌC SINH <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: Nguyễn Văn An"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-slate-100 text-sm outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-cyber text-slate-300 mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        BIỆT DANH (NICKNAME)
                      </span>
                      <span className="text-[11px] font-mono text-cyan-400">
                        Mặc định: cute student
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="cute student"
                        value={studentNickname}
                        onChange={(e) => setStudentNickname(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-slate-100 text-sm outline-none transition-colors"
                      />
                      {studentNickname !== 'cute student' && (
                        <button
                          type="button"
                          onClick={() => setStudentNickname('cute student')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-[10px] font-cyber bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                          title="Đặt lại biệt danh mặc định"
                        >
                          Mặc định
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-cyber text-slate-300 mb-1.5">
                        MÔN / KHỐI LỚP THI
                      </label>
                      <select
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(parseInt(e.target.value) as ExamGradeLevel)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-slate-100 text-sm outline-none transition-colors"
                      >
                        <option value={6}>Công nghệ 6</option>
                        <option value={7}>Công nghệ 7</option>
                        <option value={8}>Công nghệ 8</option>
                        <option value={9}>Công nghệ 9</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-cyber text-slate-300 mb-1.5">
                        LỚP HỌC <span className="text-rose-400">*</span>
                      </label>
                      <select
                        value={studentClass}
                        onChange={(e) => setStudentClass(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 text-slate-100 text-sm outline-none transition-colors"
                      >
                        {getStandardClassesForGrade(selectedGrade).map((cls) => (
                          <option key={cls} value={cls}>
                            Lớp {cls}
                          </option>
                        ))}
                        <option value={`${selectedGrade}A6`}>Lớp {selectedGrade}A6</option>
                        <option value="Khác">Lớp khác</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 space-y-1.5 leading-relaxed">
                    <div className="text-cyan-300 font-semibold font-cyber flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Hướng dẫn làm bài:
                    </div>
                    <p>• Trắc nghiệm: Bấm chọn đáp án đúng nhất (A, B, C hoặc D) cho đủ {currentExam.multipleChoice.length} câu hỏi.</p>
                    {currentExam.essay.length > 0 && (
                      <p>• Tự luận: Trình bày câu trả lời ngắn gọn, rõ ý vào từng khung.</p>
                    )}
                    <p>• Sau khi nộp, hệ thống tự động chấm điểm hệ 10, thông báo tổng số câu đúng/sai và gửi kết quả về Bàn giáo viên TỔ STEM FSCBN.</p>
                    <p>• Để bảo vệ hệ thống ổn định, mỗi thiết bị cách nhau tối thiểu 5 phút giữa 2 lần nộp bài.</p>
                  </div>

                  {startFormError && (
                    <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{startFormError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-slate-950 font-cyber font-bold text-sm tracking-wider shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    {`BẮT ĐẦU LÀM BÀI THI LỚP ${selectedGrade}`}
                  </button>
                </form>
              </div>
            )}

            {/* Step 2: Student Doing Exam */}
            {examStarted && !submittedResult && (
              <div className="space-y-6">
                {/* Floating Exam Info Bar */}
                <div className="sticky top-16 z-30 p-3 sm:p-4 rounded-2xl bg-slate-950/95 backdrop-blur-md border border-cyan-500/50 shadow-[0_0_25px_rgba(6,182,212,0.25)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="font-cyber font-bold text-sm text-cyan-300">
                      {getExamSubjectLabel(selectedGrade)} · Thí sinh: {studentName}{' '}
                      <span className="text-amber-300 font-normal font-mono text-xs">
                        (@{studentNickname.trim() || 'cute student'})
                      </span>{' '}
                      ({studentClass})
                    </span>
                    <span className="hidden sm:inline text-slate-600">|</span>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-amber-300">
                      <Clock className="w-3.5 h-3.5 animate-pulse" />
                      <span>{formatTime(elapsedSeconds)}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-cyber font-bold border flex items-center gap-1 ${
                        tabSwitchCount > 0
                          ? 'bg-rose-950/90 text-rose-300 border-rose-500/70'
                          : 'bg-emerald-950/80 text-emerald-300 border-emerald-600/70'
                      }`}
                    >
                      {tabSwitchCount > 0 ? (
                        <>
                          <ShieldAlert className="w-3 h-3 text-rose-400" />
                          <span>Rời màn hình: {tabSwitchCount} lần</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          <span>Đang giám sát trực tiếp</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-xs font-mono text-slate-300 flex items-center gap-2">
                      <span>
                        Đã làm:{' '}
                        <span className="text-cyan-400 font-bold">
                          {Object.keys(mcAnswers).length}/{currentExam.multipleChoice.length}
                        </span>
                      </span>
                      {currentExam.essay.length > 0 && (
                        <>
                          <span className="text-slate-600">|</span>
                          <span>
                            TL:{' '}
                            <span className="text-purple-400 font-bold">
                              {Object.values(essayAnswers).filter((t) => t && t.trim().length > 0).length}/{currentExam.essay.length}
                            </span>
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      onClick={handleSubmitExam}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-slate-950 font-cyber font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>NỘP BÀI THI</span>
                    </button>
                  </div>
                </div>

                {/* Anti-cheat Tab Switch Warning Banner */}
                {tabAlertBanner && (
                  <div className="p-3.5 rounded-2xl bg-rose-950/85 border border-rose-500 text-rose-100 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(244,63,94,0.3)] animate-fadeIn">
                    <div className="flex items-center gap-2.5">
                      <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                      <span className="font-sans leading-snug">{tabAlertBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTabAlertBanner(null)}
                      className="p-1 rounded-lg hover:bg-rose-900/70 text-rose-300 shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Quick Navigation Numbers */}
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <div>
                    <div className="text-xs font-cyber text-slate-400 mb-2">
                      DANH SÁCH CÂU TRẮC NGHIỆM ({currentExam.multipleChoice.length} CÂU) - BẤM SỐ ĐỂ CHUYỂN NHANH:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {currentExam.multipleChoice.map((q) => {
                        const isAnswered = !!mcAnswers[q.id];
                        return (
                          <a
                            key={q.id}
                            href={`#question-${q.id}`}
                            onClick={() => {
                              setCurrentQuestionId(q.id);
                              latestLiveStateRef.current.currentQuestionId = q.id;
                              scheduleDebouncedLiveSync();
                            }}
                            className={`w-7 h-7 rounded-lg text-xs font-mono flex items-center justify-center transition-all ${
                              isAnswered
                                ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/80 font-bold'
                                : 'bg-slate-950 text-slate-500 border border-slate-800 hover:text-slate-300'
                            }`}
                          >
                            {q.id}
                          </a>
                        );
                      })}
                    </div>
                  </div>

                  {/* Essay Quick Navigation */}
                  {currentExam.essay.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80">
                      <div className="text-xs font-cyber text-purple-300 mb-2 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-purple-400" />
                        DANH SÁCH CÂU TỰ LUẬN ({currentExam.essay.length} CÂU) - BẤM ĐỂ CHUYỂN NHANH:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {currentExam.essay.map((q) => {
                          const isDone = !!essayAnswers[q.id]?.trim();
                          return (
                            <a
                              key={q.id}
                              href={`#essay-${q.id}`}
                              className={`px-3 py-1.5 rounded-xl text-xs font-cyber flex items-center gap-2 transition-all ${
                                isDone
                                  ? 'bg-purple-950 text-purple-200 border border-purple-500 font-bold shadow-[0_0_10px_rgba(168,85,247,0.3)]'
                                  : 'bg-slate-950 text-purple-400/80 border border-purple-900/60 hover:text-purple-200 hover:border-purple-600'
                              }`}
                            >
                              <span>Câu {q.id} TL</span>
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isDone ? 'bg-emerald-400' : 'bg-amber-400/60'
                                }`}
                              />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* PART 1: MULTIPLE CHOICE QUESTIONS */}
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/50 flex items-center justify-between">
                    <h3 className="font-cyber font-bold text-sm text-cyan-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                      PHẦN I: TRẮC NGHIỆM KHÁCH QUAN ({currentExam.multipleChoice.length} CÂU)
                    </h3>
                    <span className="text-xs font-mono text-cyan-400">Chọn 1 đáp án đúng</span>
                  </div>

                  <div className="space-y-4">
                    {currentExam.multipleChoice.map((q) => {
                      const selected = mcAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          id={`question-${q.id}`}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                            selected
                              ? 'bg-slate-900/90 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.1)]'
                              : 'bg-slate-900/50 border-slate-800'
                          }`}
                        >
                          <div className="flex items-start gap-3 mb-3">
                            <span className="px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-300 font-mono text-xs font-bold shrink-0">
                              Câu {q.id}
                            </span>
                            <p className="font-sans text-sm sm:text-base font-semibold text-slate-100 leading-snug">
                              {q.question}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            {q.options.map((opt) => {
                              const isChecked = selected === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => {
                                    playCyberBeep(700, 'sine', 0.02);
                                    const updatedAnswers = {
                                      ...mcAnswers,
                                      [q.id]: opt.key,
                                    };
                                    setMcAnswers(updatedAnswers);
                                    setCurrentQuestionId(q.id);
                                    latestLiveStateRef.current.mcAnswers = updatedAnswers;
                                    latestLiveStateRef.current.currentQuestionId = q.id;
                                    scheduleDebouncedLiveSync();
                                  }}
                                  className={`p-3 rounded-xl text-left text-xs sm:text-sm font-sans flex items-start gap-2.5 transition-all cursor-pointer ${
                                    isChecked
                                      ? 'bg-cyan-950/80 border border-cyan-400 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.3)] font-medium'
                                      : 'bg-slate-950/70 border border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-950'
                                  }`}
                                >
                                  <span
                                    className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-xs shrink-0 ${
                                      isChecked
                                        ? 'bg-cyan-400 text-slate-950 font-bold'
                                        : 'bg-slate-800 text-slate-400'
                                    }`}
                                  >
                                    {opt.key}
                                  </span>
                                  <span className="leading-relaxed">{opt.text}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* PART 2: ESSAY QUESTIONS */}
                {currentExam.essay.length > 0 && (
                  <div className="space-y-4 pt-4">
                    <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-800/50 flex items-center justify-between">
                      <h3 className="font-cyber font-bold text-sm text-purple-300 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-400" />
                        PHẦN II: TỰ LUẬN TRỌNG TÂM ({currentExam.essay.length} CÂU)
                      </h3>
                      <span className="text-xs font-mono text-purple-400">Trình bày câu trả lời của em</span>
                    </div>

                    <div className="space-y-4">
                      {currentExam.essay.map((q) => {
                        const isFilled = !!essayAnswers[q.id]?.trim();
                        return (
                          <div
                            key={q.id}
                            id={`essay-${q.id}`}
                            className={`p-4 sm:p-5 rounded-2xl bg-slate-900/60 border transition-all space-y-3 ${
                              isFilled
                                ? 'border-purple-600/60 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                                : 'border-purple-900/40'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3">
                                <span className="px-2.5 py-1 rounded-lg bg-purple-950 border border-purple-700 text-purple-300 font-cyber text-xs font-bold shrink-0">
                                  Câu {q.id} / {currentExam.essay.length} (Tự luận)
                                </span>
                                <p className="font-sans text-sm sm:text-base font-semibold text-slate-100 leading-snug">
                                  {q.question}
                                </p>
                              </div>

                              <span
                                className={`shrink-0 px-2 py-0.5 rounded text-[11px] font-cyber font-bold border ${
                                  isFilled
                                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600'
                                    : 'bg-amber-950/80 text-amber-300 border-amber-700'
                                }`}
                              >
                                {isFilled ? '✓ Đã viết bài' : 'Chưa viết'}
                              </span>
                            </div>

                            <textarea
                              rows={4}
                              value={essayAnswers[q.id] || ''}
                              onChange={(e) =>
                                setEssayAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder="Nhập câu trả lời của em tại đây..."
                              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-purple-400 text-slate-200 text-xs sm:text-sm outline-none transition-colors leading-relaxed font-sans"
                            />

                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                              <span>Hãy trình bày rõ ràng, đủ ý theo yêu cầu đề bài</span>
                              <span>{essayAnswers[q.id]?.trim().length || 0} ký tự</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Submit button bar */}
                <div className="p-5 rounded-2xl bg-slate-900/90 border border-cyan-500/40 text-center space-y-3">
                  <p className="text-xs text-slate-400">
                    Hãy kiểm tra lại các câu trả lời trước khi nhấn nút Nộp bài thi.
                  </p>
                  {cooldownRemainingSec > 0 && (
                    <div className="max-w-lg mx-auto p-2.5 rounded-xl bg-amber-950/60 border border-amber-500/60 text-amber-200 text-xs font-mono">
                      ⏳ Giới hạn chống quá tải (5 phút/lần nộp): còn chờ {formatCooldown(cooldownRemainingSec)}
                    </div>
                  )}
                  <button
                    onClick={handleSubmitExam}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400 hover:brightness-110 text-slate-950 font-cyber font-bold text-sm tracking-wider shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    HOÀN THÀNH &amp; NỘP BÀI THI CHO TỔ STEM FSCBN
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Student View Submitted Result & Detailed Feedback */}
            {submittedResult && (() => {
              const wrongCount = currentExam.multipleChoice.filter(
                (q) => submittedResult.multipleChoiceAnswers[q.id] !== q.correctAnswer
              ).length;
              const mcScore = submittedResult.mcScoreOn10;
              const ratingText =
                mcScore >= 9
                  ? 'Xuất sắc ⭐⭐⭐'
                  : mcScore >= 8
                  ? 'Giỏi ⭐⭐'
                  : mcScore >= 6.5
                  ? 'Khá ⭐'
                  : mcScore >= 5
                  ? 'Đạt trung bình'
                  : 'Cần cố gắng ôn thêm';

              const mcScoreBadgeColor =
                mcScore >= 8
                  ? 'text-emerald-400 border-emerald-500/60 bg-emerald-950/30'
                  : mcScore >= 5
                  ? 'text-cyan-400 border-cyan-500/60 bg-cyan-950/30'
                  : 'text-amber-400 border-amber-500/60 bg-amber-950/30';

              return (
                <div className="space-y-6 animate-fadeIn">
                  {/* Result Hero Banner */}
                  <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-slate-950 via-cyan-950/60 to-slate-950 border border-cyan-400 shadow-[0_0_30px_rgba(6,182,212,0.3)] text-center space-y-4">
                    <div className="inline-flex p-3 rounded-full bg-cyan-950 border border-cyan-400 text-cyan-300">
                      <CheckCircle2 className="w-10 h-10 animate-bounce" />
                    </div>
                    <div>
                      <h2 className="font-cyber font-bold text-2xl sm:text-3xl text-slate-100">
                        BÀI THI {getExamSubjectLabel(submittedResult.grade).toUpperCase()} ĐÃ NỘP THÀNH CÔNG!
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                        <span>
                          Thí sinh: <strong className="text-cyan-300">{submittedResult.studentName}</strong>
                        </span>
                        <span className="text-amber-300 font-mono">
                          (@{submittedResult.nickname || 'cute student'})
                        </span>
                        <span className="text-slate-600">|</span>
                        <span>
                          Lớp: <strong className="text-cyan-300">{submittedResult.studentClass}</strong>
                        </span>
                        <span className="text-slate-600">|</span>
                        <span>
                          Thời gian nộp: <span className="font-mono text-slate-300">{submittedResult.submittedAt}</span>
                        </span>
                        <span className="text-slate-600">|</span>
                        <span>
                          Thời gian làm: <span className="font-mono text-amber-300">{submittedResult.durationMinutes} phút</span>
                        </span>
                      </p>
                    </div>

                    {/* Score Badges: Only Correct Count, Wrong Count, Score & Rating */}
                    <div className={`grid grid-cols-2 ${currentExam.essay.length > 0 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} gap-3 py-2 max-w-4xl mx-auto`}>
                      <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                        <div className="text-[10px] font-cyber text-emerald-300 uppercase">
                          SỐ CÂU ĐÚNG
                        </div>
                        <div className="text-xl sm:text-2xl font-cyber font-bold text-emerald-300 mt-0.5">
                          {submittedResult.correctCount} / {submittedResult.totalMC}
                        </div>
                        <div className="text-[10px] font-mono text-emerald-400 mt-0.5">
                          Đạt {Math.round((submittedResult.correctCount / submittedResult.totalMC) * 100)}%
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-rose-950/35 border border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.18)]">
                        <div className="text-[10px] font-cyber text-rose-300 uppercase">
                          SỐ CÂU SAI
                        </div>
                        <div className="text-xl sm:text-2xl font-cyber font-bold text-rose-300 mt-0.5">
                          {wrongCount} / {submittedResult.totalMC}
                        </div>
                        <div className="text-[10px] font-mono text-rose-400 mt-0.5">
                          {wrongCount === 0 ? 'Không sai câu nào!' : 'Cần ôn tập thêm'}
                        </div>
                      </div>

                      <div className={`p-3.5 rounded-2xl border shadow-[0_0_15px_rgba(6,182,212,0.2)] ${mcScoreBadgeColor}`}>
                        <div className="text-[10px] font-cyber text-slate-400 uppercase">
                          ĐIỂM ÔN THI CUỐI KÌ
                        </div>
                        <div className="text-xl sm:text-2xl font-cyber font-bold mt-0.5">
                          {submittedResult.mcScoreOn10} / 10 ĐIỂM
                        </div>
                        <div className="text-[10px] font-mono opacity-80 mt-0.5">
                          Hệ 10 tự động chấm
                        </div>
                      </div>

                      {currentExam.essay.length > 0 && (
                        <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/60 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                          <div className="text-[10px] font-cyber text-slate-400 uppercase">
                            PHẦN TỰ LUẬN
                          </div>
                          <div className="text-xl sm:text-2xl font-cyber font-bold text-purple-300 mt-0.5">
                            {currentExam.essay.length} CÂU HỎI
                          </div>
                          <div className="text-[10px] font-mono text-purple-300 mt-0.5">
                            Đã lưu &amp; có gợi ý chuẩn
                          </div>
                        </div>
                      )}

                      <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.2)] col-span-2 sm:col-span-1">
                        <div className="text-[10px] font-cyber text-slate-400 uppercase">
                          XẾP LOẠI NHANH
                        </div>
                        <div className="text-sm sm:text-base font-cyber font-bold text-amber-300 mt-1">
                          {ratingText}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {wrongCount === 0 ? 'Tuyệt đối 100%' : `Đúng ${submittedResult.correctCount} · Sai ${wrongCount}`}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/80 border border-cyan-800/60 text-xs text-slate-300 max-w-2xl mx-auto leading-relaxed space-y-2.5">
                      <p>
                        📢 Kết quả bài ôn thi cuối kì của em đã được ghi nhận lên hệ thống{' '}
                        <strong className="text-cyan-300">TỔ STEM FSCBN</strong> và Bảng vinh danh:{' '}
                        <strong className="text-emerald-300">Đúng {submittedResult.correctCount} câu</strong> ·{' '}
                        <strong className="text-rose-300">Sai {wrongCount} câu</strong> ({submittedResult.mcScoreOn10}/10 điểm).
                      </p>

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        {cloudSaveStatus === 'saving' && (
                          <span className="px-3 py-1 rounded-lg bg-cyan-950/80 border border-cyan-600/60 text-cyan-300 font-mono text-[11px] inline-flex items-center gap-1.5">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Đang gửi bài về máy giáo viên...
                          </span>
                        )}
                        {cloudSaveStatus === 'saved' && (
                          <span className="px-3 py-1 rounded-lg bg-emerald-950/80 border border-emerald-600/60 text-emerald-300 font-mono text-[11px] inline-flex items-center gap-1.5">
                            <Cloud className="w-3.5 h-3.5" />
                            Đã đồng bộ trực tiếp lên Bàn giáo viên
                          </span>
                        )}
                        {cloudSaveStatus === 'error' && (
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <span className="px-3 py-1 rounded-lg bg-amber-950/80 border border-amber-500/60 text-amber-300 font-mono text-[11px] inline-flex items-center gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5" />
                              {cloudQuotaExceeded
                                ? 'Máy chủ đám mây tạm hết hạn mức miễn phí trong ngày — bài đã lưu trên máy em'
                                : 'Mạng yếu — bài tạm lưu trên máy em'}
                            </span>
                            <button
                              type="button"
                              onClick={handleRetryCloudSave}
                              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-cyber font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Gửi lại lên Đám mây
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        onClick={() => {
                          if (debounceSyncTimerRef.current) {
                            clearTimeout(debounceSyncTimerRef.current);
                          }
                          isAwayRef.current = false;
                          setLiveSessionId(null);
                          setTabSwitchCount(0);
                          setIsTabFocused(true);
                          setViolationLogs([]);
                          setTabAlertBanner(null);
                          setShowSubmitConfirmModal(false);
                          setCloudSaveStatus('idle');
                          setExamStarted(false);
                          setSubmittedResult(null);
                          setMcAnswers({});
                          setEssayAnswers({});
                          setElapsedSeconds(0);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-cyber font-bold text-xs shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all cursor-pointer inline-flex items-center gap-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Làm bài thi ôn tập lượt mới
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-cyber border border-slate-700 transition-colors cursor-pointer inline-flex items-center gap-2"
                      >
                        <Printer className="w-4 h-4 text-cyan-400" />
                        In / Lưu bảng kết quả bài làm (PDF)
                      </button>
                    </div>
                  </div>

                  {/* ========================================================== */}
                  {/* PART 2 REVIEW: ESSAY QUESTIONS & SUGGESTED ANSWERS        */}
                  {/* ========================================================== */}
                  {currentExam.essay.length > 0 && (
                    <div className="space-y-4 pt-2">
                      <div className="p-4 rounded-xl bg-gradient-to-r from-purple-950/60 via-slate-950 to-purple-950/60 border border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.2)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-cyber font-bold bg-purple-950 text-purple-300 border border-purple-700">
                              HƯỚNG DẪN CHUẨN
                            </span>
                            <h3 className="font-cyber font-bold text-sm sm:text-base text-purple-200 flex items-center gap-2">
                              <BookOpen className="w-5 h-5 text-purple-400" />
                              GỢI Ý ĐÁP ÁN TỰ LUẬN TRỌNG TÂM {getExamSubjectLabel(submittedResult.grade).toUpperCase()}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-300 mt-1">
                            TỔ STEM FSCBN cung cấp hướng dẫn chấm và đáp án chuẩn để học sinh đối chiếu bài viết của mình.
                          </p>
                        </div>

                        <span className="px-3 py-1 rounded-xl text-xs font-cyber font-bold bg-purple-900/80 text-purple-200 border border-purple-600 shrink-0 self-start sm:self-auto">
                          {currentExam.essay.length} CÂU TỰ LUẬN
                        </span>
                      </div>

                      <div className="space-y-5">
                        {currentExam.essay.map((q) => (
                          <div
                            key={q.id}
                            className="p-5 sm:p-6 rounded-2xl bg-slate-900/90 border border-purple-900/60 shadow-[0_0_20px_rgba(168,85,247,0.12)] space-y-4"
                          >
                            {/* Question Title */}
                            <div className="flex items-start gap-3">
                              <span className="px-3 py-1 rounded-xl bg-purple-950 border border-purple-700 text-purple-300 font-cyber text-xs font-bold shrink-0">
                                CÂU {q.id} (TỰ LUẬN)
                              </span>
                              <h4 className="font-sans text-sm sm:text-base font-bold text-slate-100 leading-snug">
                                {q.question}
                              </h4>
                            </div>

                            {/* Two-block comparison: Student Answer & Suggested Answer */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* Left / Block 1: Student's Actual Answer */}
                              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2 flex flex-col justify-between">
                                <div>
                                  <div className="text-[11px] font-cyber font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-2 pb-1.5 border-b border-slate-800">
                                    <span>✍️ BÀI LÀM CỦA THÍ SINH:</span>
                                    <span className="text-cyan-300 font-bold">{submittedResult.studentName}</span>
                                  </div>
                                  <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed font-sans">
                                    {submittedResult.essayAnswers[q.id]?.trim() ? (
                                      submittedResult.essayAnswers[q.id]
                                    ) : (
                                      <span className="italic text-slate-500">
                                        (Em chưa nhập câu trả lời cho câu hỏi này khi làm bài)
                                      </span>
                                    )}
                                  </p>
                                </div>

                                <div className="text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-900 flex items-center justify-between">
                                  <span>Trạng thái: Đã gửi giáo viên</span>
                                  <span>Độ dài: {submittedResult.essayAnswers[q.id]?.length || 0} ký tự</span>
                                </div>
                              </div>

                              {/* Right / Block 2: Standard Suggested Answer from TỔ STEM FSCBN */}
                              <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-br from-purple-950/40 via-slate-950 to-purple-950/20 border border-purple-500/60 shadow-[0_0_15px_rgba(168,85,247,0.15)] space-y-2.5">
                                <div className="text-xs font-cyber font-bold text-purple-300 flex items-center justify-between pb-2 border-b border-purple-900/50">
                                  <span className="flex items-center gap-1.5">
                                    <Sparkles className="w-4 h-4 text-amber-400" />
                                    GỢI Ý ĐÁP ÁN CHUẨN (TỔ STEM FSCBN)
                                  </span>
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-900 text-purple-200 border border-purple-700">
                                    Thang chuẩn
                                  </span>
                                </div>

                                <div className="text-xs sm:text-sm text-purple-100 space-y-2 font-sans leading-relaxed">
                                  {q.suggestedAnswer.map((line, idx) => {
                                    const isSubBullet =
                                      line.startsWith('•') ||
                                      line.startsWith('-') ||
                                      line.startsWith('+');
                                    const isArrow = line.startsWith('👉');
                                    const isStep =
                                      line.startsWith('1.') ||
                                      line.startsWith('2.') ||
                                      line.startsWith('3.') ||
                                      line.startsWith('Bước');

                                    if (isArrow) {
                                      return (
                                        <div
                                          key={idx}
                                          className="p-2 rounded-lg bg-purple-950/60 border border-purple-700/60 text-amber-300 font-semibold flex items-start gap-2"
                                        >
                                          <span className="shrink-0">{line}</span>
                                        </div>
                                      );
                                    }

                                    if (isStep) {
                                      return (
                                        <div
                                          key={idx}
                                          className="font-semibold text-cyan-300 pl-2 border-l-2 border-cyan-500 py-0.5"
                                        >
                                          {line}
                                        </div>
                                      );
                                    }

                                    if (isSubBullet) {
                                      return (
                                        <div key={idx} className="pl-3 text-slate-200 flex items-start gap-2">
                                          <span className="text-purple-400 font-bold shrink-0">▸</span>
                                          <span>{line.replace(/^[•\-+]\s*/, '')}</span>
                                        </div>
                                      );
                                    }

                                    return (
                                      <div key={idx} className="font-semibold text-purple-200">
                                        {line}
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="mt-3 pt-2 border-t border-purple-900/50 text-[11px] text-slate-400 italic flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  <span>
                                    Lời khuyên: Đối chiếu các ý chính và từ khóa trong bài làm của em với gợi ý trên để tự đánh giá mức độ hoàn thiện.
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================== */}
        {/* TAB 2: VISITOR LEADERBOARD & RESULTS (KHÁCH THAM QUAN)     */}
        {/* ========================================================== */}
        {activeTab === 'visitor' && (
          <VisitorLeaderboardView
            submissions={submissions}
            isCloudConnected={isCloudConnected}
            onRefresh={() => {
              refreshSubmissionsFromCloud();
            }}
          />
        )}

        {/* ========================================================== */}
        {/* TAB 3: TEACHER DASHBOARD (taind93)                         */}
        {/* ========================================================== */}
        {activeTab === 'teacher' && (
          <div className="space-y-6">
            {!isTeacherAuthenticated ? (
              // Teacher Password Screen
              <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/90 border border-purple-500/40 shadow-[0_0_25px_rgba(168,85,247,0.2)] max-w-md mx-auto text-center space-y-4">
                <div className="inline-flex p-3 rounded-full bg-purple-950 border border-purple-500 text-purple-300">
                  <Lock className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="font-cyber font-bold text-lg text-slate-100">
                    BÀN LÀM VIỆC GIÁO VIÊN
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Vui lòng nhập mật khẩu bàn giáo viên để xem danh sách bài nộp và chấm điểm các khối 6, 7, 8, 9
                  </p>
                </div>

                <form onSubmit={handleTeacherLogin} className="space-y-3">
                  <input
                    type="password"
                    autoFocus
                    placeholder="Nhập mật khẩu..."
                    value={teacherPasswordInput}
                    onChange={(e) => setTeacherPasswordInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-purple-400 text-slate-100 text-sm outline-none text-center font-mono tracking-widest"
                  />

                  {passwordError && (
                    <div className="text-xs text-rose-400 font-mono">{passwordError}</div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:brightness-110 text-slate-950 font-cyber font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Unlock className="w-4 h-4" />
                    MỞ KHÓA HỆ THỐNG
                  </button>
                </form>
              </div>
            ) : (
              // Teacher Workspace
              <div className="space-y-6">
                {/* Cloud Sync Status Banner */}
                {cloudQuotaExceeded ? (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/50 border border-rose-500/70 shadow-[0_0_20px_rgba(244,63,94,0.2)] space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-rose-950 border border-rose-500 text-rose-300 shrink-0">
                          <AlertCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-cyber font-bold text-xs sm:text-sm text-rose-300">
                            CƠ SỞ DỮ LIỆU FIRESTORE TẠM HẾT HẠN MỨC LƯỢT ĐỌC MIỄN PHÍ HÔM NAY (QUOTA EXCEEDED)
                          </div>
                          <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-relaxed">
                            Đây là nguyên nhân khiến bài nộp từ máy học sinh chưa thể tải về Bàn giáo viên. Hạn mức miễn phí (gói Spark / Enterprise edition) sẽ tự động khôi phục vào ngày mai.
                          </p>
                        </div>
                      </div>
                      <a
                        href={FIRESTORE_UPGRADE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-cyber font-bold text-[11px] shrink-0 text-center"
                      >
                        Nâng cấp / Kiểm tra Firebase
                      </a>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isCloudConnected
                        ? 'bg-gradient-to-r from-emerald-950/50 via-slate-900 to-cyan-950/50 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                        : 'bg-gradient-to-r from-amber-950/50 via-slate-900 to-slate-900 border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-2 rounded-xl border ${
                          isCloudConnected
                            ? 'bg-emerald-950 border-emerald-600 text-emerald-300'
                            : 'bg-amber-950 border-amber-600 text-amber-300'
                        }`}
                      >
                        <Cloud className={`w-5 h-5 ${isCloudConnected ? 'animate-pulse' : ''}`} />
                      </div>
                      <div>
                        <div
                          className={`font-cyber font-bold text-xs sm:text-sm flex items-center gap-2 ${
                            isCloudConnected ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          <span>ĐỒNG BỘ ĐÁM MÂY (FIREBASE REALTIME SYNC)</span>
                          {isCloudConnected && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          {isCloudConnected
                            ? 'Giám sát trực tiếp màn hình học sinh đang làm bài & tự động nhận bài nộp theo thời gian thực!'
                            : 'Kết nối đám mây đang gián đoạn, bấm "Cập nhật bài mới" để thử tải lại dữ liệu.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-cyber font-bold border flex items-center gap-1.5 ${
                          isCloudConnected
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                            : 'bg-amber-950 text-amber-300 border-amber-600'
                        }`}
                      >
                        <Wifi
                          className={`w-3.5 h-3.5 ${
                            isCloudConnected ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        />
                        <span>{isCloudConnected ? 'KẾT NỐI TRỰC TUYẾN' : 'CHẾ ĐỘ NGOẠI TUYẾN'}</span>
                      </span>
                    </div>
                  </div>
                )}

                {/* Teacher Workspace Sub-Tabs: Live Monitor vs Submitted Grading */}
                {(() => {
                  const activeLiveCount = liveSessions.filter(
                    (s) => s.status === 'in_progress' && Date.now() - s.lastActiveAtMs <= 65000
                  ).length;
                  const awayLiveCount = liveSessions.filter(
                    (s) =>
                      s.status === 'in_progress' &&
                      Date.now() - s.lastActiveAtMs <= 65000 &&
                      !s.isTabFocused
                  ).length;

                  return (
                    <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          playCyberBeep(650, 'sine', 0.03);
                          setTeacherSubTab('monitor');
                        }}
                        className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-cyber tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                          teacherSubTab === 'monitor'
                            ? 'bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                            : 'text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <Monitor className="w-4 h-4" />
                        <span>Giám sát màn hình trực tiếp</span>
                        {teacherSubTab === 'monitor' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-950/20 text-slate-950">
                            {activeLiveCount} đang thi
                          </span>
                        )}
                        {teacherSubTab === 'monitor' && awayLiveCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-slate-950 animate-pulse">
                            🚨 {awayLiveCount} rời màn hình
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playCyberBeep(700, 'sine', 0.03);
                          setTeacherSubTab('submissions');
                        }}
                        className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-cyber tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                          teacherSubTab === 'submissions'
                            ? 'bg-purple-500 text-slate-950 font-bold shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                            : 'text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <Table className="w-4 h-4" />
                        <span>Danh sách bài đã nộp &amp; Chấm điểm</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            teacherSubTab === 'submissions'
                              ? 'bg-slate-950/20 text-slate-950'
                              : 'bg-purple-950 text-purple-300 border border-purple-700'
                          }`}
                        >
                          {submissions.length} bài
                        </span>
                      </button>
                    </div>
                  );
                })()}

                {/* SUBTAB 1: LIVE SCREEN MONITOR */}
                {teacherSubTab === 'monitor' && (
                  <LiveExamMonitorView
                    sessions={liveSessions}
                    isCloudConnected={isCloudConnected}
                  />
                )}

                {/* SUBTAB 2: SUBMITTED EXAMS & GRADING */}
                {teacherSubTab === 'submissions' && (
                  <div className="space-y-6">
                {/* Stats & Action Toolbar for All Grades */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] font-cyber text-slate-400">TỔNG BÀI NỘP</div>
                    <div className="text-xl font-cyber font-bold text-cyan-300 mt-1">
                      {submissions.length} bài
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] font-cyber text-slate-400">KHỐI 6 NỘP</div>
                    <div className="text-xl font-cyber font-bold text-blue-400 mt-1">
                      {submissions.filter((s) => s.grade === 6).length} bài
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] font-cyber text-slate-400">KHỐI 7 NỘP</div>
                    <div className="text-xl font-cyber font-bold text-emerald-400 mt-1">
                      {submissions.filter((s) => s.grade === 7).length} bài
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] font-cyber text-slate-400">KHỐI 8 NỘP</div>
                    <div className="text-xl font-cyber font-bold text-amber-400 mt-1">
                      {submissions.filter((s) => s.grade === 8).length} bài
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] font-cyber text-slate-400">KHỐI 9 NỘP</div>
                    <div className="text-xl font-cyber font-bold text-purple-400 mt-1">
                      {submissions.filter((s) => s.grade === 9).length} bài
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] font-cyber text-slate-400">ĐIỂM TN TB</div>
                    <div className="text-xl font-cyber font-bold text-teal-400 mt-1">
                      {submissions.length > 0
                        ? (
                            submissions.reduce((acc, cur) => acc + cur.mcScoreOn10, 0) /
                            submissions.length
                          ).toFixed(1)
                        : '0'}
                      /10
                    </div>
                  </div>
                </div>

                {/* Search & Export Toolbar */}
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Filter Grade */}
                    <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
                      <span className="text-slate-400 font-cyber">Khối:</span>
                      <select
                        value={filterGrade}
                        onChange={(e) => {
                          const val =
                            e.target.value === 'ALL'
                              ? 'ALL'
                              : (parseInt(e.target.value) as ExamGradeLevel);
                          setFilterGrade(val);
                          // Auto reset class if the class doesn't belong to the newly selected grade
                          if (
                            filterClass !== 'ALL' &&
                            val !== 'ALL' &&
                            !filterClass.startsWith(`${val}`)
                          ) {
                            setFilterClass('ALL');
                          }
                        }}
                        className="bg-transparent text-slate-200 outline-none cursor-pointer"
                      >
                        <option value="ALL" className="bg-slate-900 text-slate-100">Tất cả các khối</option>
                        <option value={6} className="bg-slate-900 text-slate-100">Khối 6</option>
                        <option value={7} className="bg-slate-900 text-slate-100">Khối 7</option>
                        <option value={8} className="bg-slate-900 text-slate-100">Khối 8</option>
                        <option value={9} className="bg-slate-900 text-slate-100">Khối 9</option>
                      </select>
                    </div>

                    {/* Filter Class */}
                    <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
                      <Filter className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-400 font-cyber">Lớp:</span>
                      <select
                        value={filterClass}
                        onChange={(e) => setFilterClass(e.target.value)}
                        className="bg-transparent text-slate-200 outline-none cursor-pointer max-w-[170px] sm:max-w-none"
                      >
                        <option value="ALL" className="bg-slate-900 text-slate-100">
                          {filterGrade === 'ALL'
                            ? 'Tất cả các lớp (A1 → A5)'
                            : `Tất cả lớp ${getExamShortLabel(filterGrade)} (A1 → A5)`}
                        </option>
                        {teacherClassOptions.isGrouped && teacherClassOptions.groups
                          ? teacherClassOptions.groups.map((grp) => (
                              <optgroup
                                key={grp.grade}
                                label={`--- ${getExamShortLabel(grp.grade)} ---`}
                                className="bg-slate-900 text-cyan-400 font-bold"
                              >
                                {grp.classes.map((cls) => (
                                  <option
                                    key={cls}
                                    value={cls}
                                    className="bg-slate-900 text-slate-200 font-normal"
                                  >
                                    Lớp {cls}
                                  </option>
                                ))}
                              </optgroup>
                            ))
                          : teacherClassOptions.classes?.map((cls) => (
                              <option
                                key={cls}
                                value={cls}
                                className="bg-slate-900 text-slate-200"
                              >
                                Lớp {cls}
                              </option>
                            ))}
                      </select>
                    </div>

                    {/* Search student name */}
                    <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
                      <Search className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Tìm tên học sinh..."
                        value={searchStudent}
                        onChange={(e) => setSearchStudent(e.target.value)}
                        className="bg-transparent text-slate-200 outline-none w-36 sm:w-44"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => refreshSubmissionsFromCloud(true)}
                      disabled={isRefreshingCloud}
                      className="px-3.5 py-2 rounded-xl bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/50 text-xs font-cyber transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCloud ? 'animate-spin' : ''}`} />
                      <span>{isRefreshingCloud ? 'Đang tải...' : 'Cập nhật bài mới'}</span>
                    </button>

                    <button
                      onClick={handleExportCSV}
                      className="px-3.5 py-2 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/50 text-xs font-cyber transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Xuất bảng điểm (Excel/CSV)</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsTeacherAuthenticated(false);
                        setTeacherPasswordInput('');
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-cyber transition-colors cursor-pointer"
                    >
                      Khóa lại [Thoát]
                    </button>
                  </div>
                </div>

                {teacherToast && (
                  <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs font-cyber flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      {teacherToast}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTeacherToast(null)}
                      className="text-emerald-400 hover:text-emerald-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Submissions Table */}
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-950 text-slate-400 font-cyber text-[11px] border-b border-slate-800">
                        <tr>
                          <th className="p-3.5">KHỐI</th>
                          <th className="p-3.5">HỌ VÀ TÊN</th>
                          <th className="p-3.5">LỚP</th>
                          <th className="p-3.5">THỜI GIAN NỘP</th>
                          <th className="p-3.5 text-center">TRẮC NGHIỆM</th>
                          <th className="p-3.5 text-center">ĐIỂM TN (HỆ 10)</th>
                          <th className="p-3.5 text-center">TRẠNG THÁI</th>
                          <th className="p-3.5 text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-sans">
                        {filteredSubmissions.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="p-8 text-center text-slate-500">
                              Chưa có học sinh nào nộp bài (hoặc không khớp bộ lọc).
                            </td>
                          </tr>
                        ) : (
                          filteredSubmissions.map((sub) => {
                            const subExam = ALL_GRADE_EXAMS[sub.grade];
                            const mcList = subExam?.multipleChoice || [];
                            const wrongQuestions = mcList.filter(
                              (q) => sub.multipleChoiceAnswers[q.id] !== q.correctAnswer
                            );
                            const isExpanded = expandedTableSubId === sub.id;

                            return (
                              <React.Fragment key={sub.id}>
                                <tr className="hover:bg-slate-800/40 transition-colors">
                                  <td className="p-3.5 font-cyber text-amber-400 font-bold">
                                    Lớp {sub.grade}
                                  </td>
                                  <td className="p-3.5 font-semibold text-slate-100">
                                    <div>{sub.studentName}</div>
                                    <div className="text-[11px] font-mono text-cyan-400 font-normal flex items-center gap-1 mt-0.5">
                                      <span className="text-slate-500">🏷️</span>
                                      <span>{sub.nickname || 'cute student'}</span>
                                    </div>
                                  </td>
                                  <td className="p-3.5 font-mono text-cyan-400">
                                    {sub.studentClass}
                                  </td>
                                  <td className="p-3.5 text-slate-400 font-mono text-xs">
                                    {sub.submittedAt}
                                  </td>
                                  <td className="p-3.5 text-center">
                                    <div className="flex flex-col items-center gap-1">
                                      <div className="flex items-center gap-1 font-mono text-xs">
                                        <span className="px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-600/70 font-bold flex items-center gap-1">
                                          <Check className="w-3 h-3 text-emerald-400" /> {sub.correctCount} Đúng
                                        </span>
                                        {wrongQuestions.length > 0 ? (
                                          <span className="px-2 py-0.5 rounded bg-rose-950/90 text-rose-300 border border-rose-600/70 font-bold flex items-center gap-1">
                                            <X className="w-3 h-3 text-rose-400" /> {wrongQuestions.length} Sai
                                          </span>
                                        ) : (
                                          <span className="px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700 text-[10px] font-bold">
                                            100%
                                          </span>
                                        )}
                                      </div>

                                      {/* Highlight specific wrong question numbers */}
                                      {wrongQuestions.length > 0 ? (
                                        <div className="text-[11px] font-mono text-rose-300 flex items-center gap-1">
                                          <span className="text-slate-400 text-[10px]">Sai câu:</span>
                                          <span className="font-bold underline decoration-rose-500">
                                            C{wrongQuestions.map((q) => q.id).join(', C')}
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="text-[10px] text-emerald-400 font-sans">
                                          Đúng toàn bộ {sub.totalMC} câu
                                        </span>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => setExpandedTableSubId(isExpanded ? null : sub.id)}
                                        className="text-[10px] font-cyber text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-0.5 cursor-pointer mt-0.5"
                                      >
                                        {isExpanded ? (
                                          <>Đóng kết quả từng câu <ChevronUp className="w-3 h-3" /></>
                                        ) : (
                                          <>Xem kết quả từng câu <ChevronDown className="w-3 h-3" /></>
                                        )}
                                      </button>
                                    </div>
                                  </td>
                                  <td className="p-3.5 text-center font-mono text-emerald-400 font-bold text-base">
                                    {sub.mcScoreOn10}đ
                                  </td>
                                  <td className="p-3.5 text-center">
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-cyber ${
                                        sub.status === 'graded'
                                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                                          : 'bg-amber-950 text-amber-300 border border-amber-700'
                                      }`}
                                    >
                                      {sub.status === 'graded'
                                        ? (subExam?.essay?.length ? 'Đã chấm tự luận' : 'Đã hoàn thành')
                                        : 'Chờ chấm'}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                                    <button
                                      onClick={() => {
                                        setSelectedSubmission(sub);
                                        setTeacherMCFilter('all');
                                        setTeacherMCExpanded(true);
                                        if (sub.teacherEssayScores) {
                                          setGradingEssayScores(sub.teacherEssayScores);
                                        } else {
                                          const defaultScores: Record<number, number> = {};
                                          const subExam = ALL_GRADE_EXAMS[sub.grade];
                                          const perQuestion = subExam?.essay?.length
                                            ? 10 / subExam.essay.length
                                            : 2.5;
                                          subExam?.essay?.forEach((q) => {
                                            defaultScores[q.id] = parseFloat(perQuestion.toFixed(1));
                                          });
                                          setGradingEssayScores(defaultScores);
                                        }
                                        setGradingFeedback(sub.teacherFeedback || '');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700 text-xs font-cyber inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye className="w-3 h-3" />
                                      <span>Xem &amp; Chấm</span>
                                    </button>

                                    <button
                                      onClick={() => handleDeleteSubmission(sub.id, sub.studentName)}
                                      className="p-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer inline-flex items-center"
                                      title="Xóa bài thi này"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>

                                {/* Inline Expanded Row: Question Cards with Full Prompt & 4 Options */}
                                {isExpanded && (
                                  <tr className="bg-slate-950/95 border-b border-slate-800">
                                    <td colSpan={8} className="p-4 sm:p-5">
                                      <div className="rounded-2xl border border-cyan-800/60 bg-slate-900/95 p-4 sm:p-5 space-y-4 shadow-xl">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                                          <div>
                                            <div className="flex items-center gap-2">
                                              <span className="px-2.5 py-0.5 rounded bg-cyan-950 text-cyan-300 text-xs font-cyber font-bold border border-cyan-700">
                                                CHI TIẾT ĐỀ BÀI &amp; 4 ĐÁP ÁN
                                              </span>
                                              <span className="font-cyber font-bold text-sm sm:text-base text-slate-100">
                                                Học sinh: {sub.studentName} ({sub.studentClass})
                                              </span>
                                            </div>
                                            <p className="text-xs text-slate-400 mt-1">
                                              Đúng hiển thị <strong className="text-emerald-400">Màu Xanh</strong> · Sai hiển thị <strong className="text-rose-400">Màu Đỏ</strong> kèm đối chiếu rõ ràng
                                            </p>
                                          </div>

                                          <div className="flex items-center gap-2.5 text-xs">
                                            <span className="px-3 py-1 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-600 font-mono font-bold flex items-center gap-1">
                                              <Check className="w-3.5 h-3.5 text-emerald-400" /> {sub.correctCount} Đúng
                                            </span>
                                            <span className="px-3 py-1 rounded-full bg-rose-950/90 text-rose-300 border border-rose-600 font-mono font-bold flex items-center gap-1">
                                              <X className="w-3.5 h-3.5 text-rose-400" /> {wrongQuestions.length} Sai
                                            </span>
                                          </div>
                                        </div>

                                        {/* Full Question Cards matching Student View */}
                                        <div className="max-h-[560px] overflow-y-auto space-y-4 pr-1.5">
                                          {mcList.map((q) => {
                                            const userChoice = sub.multipleChoiceAnswers[q.id];
                                            const isCorrect = userChoice === q.correctAnswer;
                                            const hasAnswered = !!userChoice;
                                            const correctOptObj = q.options.find((o) => o.key === q.correctAnswer);
                                            const userOptObj = q.options.find((o) => o.key === userChoice);

                                            return (
                                              <div
                                                key={q.id}
                                                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                                                  isCorrect
                                                    ? 'bg-emerald-950/15 border-emerald-500/50'
                                                    : 'bg-rose-950/20 border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.12)]'
                                                }`}
                                              >
                                                {/* Prompt Header */}
                                                <div className="flex items-start justify-between gap-3 mb-3.5">
                                                  <div className="font-semibold text-slate-100 flex items-start gap-2.5 text-sm sm:text-base leading-snug">
                                                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-400 font-bold shrink-0 text-xs mt-0.5">
                                                      Câu {q.id}
                                                    </span>
                                                    <span>{q.question}</span>
                                                  </div>

                                                  <div className="shrink-0">
                                                    {isCorrect ? (
                                                      <span className="px-3 py-1 rounded-full text-xs font-cyber font-bold bg-emerald-950 text-emerald-300 border border-emerald-600 flex items-center gap-1">
                                                        <Check className="w-3.5 h-3.5" /> ĐÚNG (+{(10 / sub.totalMC).toFixed(2)}đ)
                                                      </span>
                                                    ) : hasAnswered ? (
                                                      <span className="px-3 py-1 rounded-full text-xs font-cyber font-bold bg-rose-950 text-rose-300 border border-rose-600 flex items-center gap-1">
                                                        <X className="w-3.5 h-3.5" /> SAI (0đ)
                                                      </span>
                                                    ) : (
                                                      <span className="px-3 py-1 rounded-full text-xs font-cyber font-bold bg-amber-950 text-amber-300 border border-amber-600 flex items-center gap-1">
                                                        <AlertCircle className="w-3.5 h-3.5" /> CHƯA LÀM (0đ)
                                                      </span>
                                                    )}
                                                  </div>
                                                </div>

                                                {/* 4 Options: Full text, wrapping naturally without truncation */}
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm font-sans">
                                                  {q.options.map((opt) => {
                                                    const isUserPick = userChoice === opt.key;
                                                    const isCorrectAnswer = q.correctAnswer === opt.key;

                                                    let optStyles = 'bg-slate-950/60 text-slate-300 border-slate-800/80';
                                                    if (isCorrectAnswer) {
                                                      optStyles =
                                                        'bg-emerald-950/80 text-emerald-100 border-emerald-500/80 font-medium shadow-[0_0_12px_rgba(16,185,129,0.25)]';
                                                    } else if (isUserPick && !isCorrect) {
                                                      optStyles =
                                                        'bg-rose-950/80 text-rose-100 border-rose-500/80 font-medium shadow-[0_0_12px_rgba(244,63,94,0.25)]';
                                                    }

                                                    return (
                                                      <div
                                                        key={opt.key}
                                                        className={`p-3 rounded-xl border flex items-start gap-2.5 transition-all ${optStyles}`}
                                                      >
                                                        <span
                                                          className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5 ${
                                                            isCorrectAnswer
                                                              ? 'bg-emerald-400 text-slate-950'
                                                              : isUserPick
                                                              ? 'bg-rose-500 text-slate-950'
                                                              : 'bg-slate-800 text-slate-400'
                                                          }`}
                                                        >
                                                          {opt.key}
                                                        </span>

                                                        <div className="flex-1 leading-relaxed break-words">
                                                          <span>{opt.text}</span>
                                                        </div>

                                                        {isCorrectAnswer && (
                                                          <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-cyber font-bold bg-emerald-900 text-emerald-200 border border-emerald-600">
                                                            ✓ Đáp án đúng
                                                          </span>
                                                        )}
                                                        {!isCorrect && isUserPick && (
                                                          <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-cyber font-bold bg-rose-900 text-rose-200 border border-rose-600">
                                                            ✗ Học sinh chọn
                                                          </span>
                                                        )}
                                                      </div>
                                                    );
                                                  })}
                                                </div>

                                                {/* Comparison Review Bar */}
                                                <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs font-sans">
                                                  {!isCorrect ? (
                                                    <div className="text-rose-300 flex items-center gap-1.5 leading-relaxed">
                                                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                                      <span>
                                                        <strong>Thí sinh chọn:</strong> [{userChoice || 'Để trống'}] {userOptObj?.text || ''}{' '}
                                                        — <strong className="text-emerald-300">Đáp án chuẩn:</strong> [{q.correctAnswer}] {correctOptObj?.text}
                                                      </span>
                                                    </div>
                                                  ) : (
                                                    <div className="text-emerald-300 flex items-center gap-1.5 leading-relaxed">
                                                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                      <span>
                                                        <strong>Chính xác:</strong> Thí sinh chọn đúng đáp án [{q.correctAnswer}]: {correctOptObj?.text}
                                                      </span>
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>

                                        <div className="flex justify-end pt-1">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSelectedSubmission(sub);
                                              setTeacherMCFilter('all');
                                              setTeacherMCExpanded(true);
                                              if (sub.teacherEssayScores) {
                                                setGradingEssayScores(sub.teacherEssayScores);
                                              } else {
                                                const defaultScores: Record<number, number> = {};
                                                const subExam = ALL_GRADE_EXAMS[sub.grade];
                                                const perQuestion = subExam?.essay?.length
                                                  ? 10 / subExam.essay.length
                                                  : 2.5;
                                                subExam?.essay?.forEach((q) => {
                                                  defaultScores[q.id] = parseFloat(perQuestion.toFixed(1));
                                                });
                                                setGradingEssayScores(defaultScores);
                                              }
                                              setGradingFeedback(sub.teacherFeedback || '');
                                            }}
                                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 hover:brightness-110 text-slate-950 font-cyber font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
                                          >
                                            <FileText className="w-4 h-4" />
                                            <span>
                                              {subExam?.essay?.length
                                                ? 'Mở toàn bộ giao diện Chấm Tự Luận của thí sinh này'
                                                : 'Mở chi tiết & Nhận xét thí sinh này'}
                                            </span>
                                          </button>
                                        </div>
                                      </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })
                          )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Modal: View & Grade Student Submission */}
                {selectedSubmission && (
                  <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
                    <div className="bg-slate-900 border border-cyan-500/50 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl">
                      {/* Modal Header */}
                      <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 font-cyber text-xs border border-amber-800">
                              KHỐI {selectedSubmission.grade}
                            </span>
                            <h3 className="font-cyber font-bold text-base text-slate-100">
                              BÀI THI: {selectedSubmission.studentName}
                            </h3>
                            <span className="px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 font-mono text-xs border border-amber-800">
                              @{selectedSubmission.nickname || 'cute student'}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono text-xs border border-cyan-800">
                              Lớp {selectedSubmission.studentClass}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Nộp lúc: {selectedSubmission.submittedAt} · Thời gian làm: {selectedSubmission.durationMinutes} phút
                          </p>
                        </div>

                        <button
                          onClick={() => setSelectedSubmission(null)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <div className="p-5 overflow-y-auto space-y-6 flex-1 text-xs sm:text-sm">
                        {/* PART I: MULTIPLE CHOICE DETAILS FOR TEACHER */}
                        {(() => {
                          const subExam = ALL_GRADE_EXAMS[selectedSubmission.grade];
                          const mcList = subExam?.multipleChoice || [];
                          const wrongMCList = mcList.filter(
                            (q) => selectedSubmission.multipleChoiceAnswers[q.id] !== q.correctAnswer
                          );
                          const correctMCList = mcList.filter(
                            (q) => selectedSubmission.multipleChoiceAnswers[q.id] === q.correctAnswer
                          );

                          const filteredMCList =
                            teacherMCFilter === 'wrong'
                              ? wrongMCList
                              : teacherMCFilter === 'correct'
                              ? correctMCList
                              : mcList;

                          return (
                            <div className="space-y-3.5 rounded-2xl bg-slate-950/80 border border-cyan-800/60 p-4 sm:p-5 shadow-lg">
                              {/* Header & Stats Banner */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-cyber font-bold bg-cyan-950 text-cyan-300 border border-cyan-700">
                                      PHẦN I
                                    </span>
                                    <h4 className="font-cyber font-bold text-sm sm:text-base text-cyan-200 flex items-center gap-2">
                                      <HelpCircle className="w-4 h-4 text-cyan-400" />
                                      KẾT QUẢ CHI TIẾT TỪNG CÂU TRẮC NGHIỆM ({selectedSubmission.totalMC} CÂU)
                                    </h4>
                                  </div>
                                  <p className="text-xs text-slate-400 mt-1">
                                    Chi tiết từng câu: đánh dấu Đúng/Sai rõ ràng, đối chiếu lựa chọn của học sinh và đáp án chuẩn.
                                  </p>
                                </div>

                                <div className="flex items-center gap-3">
                                  <div className="text-right">
                                    <div className="text-xl font-cyber font-bold text-emerald-400 font-mono">
                                      {selectedSubmission.mcScoreOn10} / 10 ĐIỂM
                                    </div>
                                    <div className="text-[11px] font-mono text-cyan-300">
                                      Đúng {selectedSubmission.correctCount}/{selectedSubmission.totalMC} câu ({Math.round((selectedSubmission.correctCount / selectedSubmission.totalMC) * 100)}%)
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setTeacherMCExpanded(!teacherMCExpanded)}
                                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 transition-colors cursor-pointer"
                                    title={teacherMCExpanded ? 'Thu gọn danh sách câu' : 'Mở rộng danh sách câu'}
                                  >
                                    {teacherMCExpanded ? (
                                      <ChevronUp className="w-4 h-4 text-cyan-400" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-cyan-400" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              {/* Metric Cards Row */}
                              <div className="grid grid-cols-3 gap-2.5">
                                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center">
                                  <span className="text-[10px] font-cyber text-slate-400 block uppercase">Tổng số câu</span>
                                  <span className="font-mono font-bold text-cyan-300 text-base">{selectedSubmission.totalMC} câu</span>
                                </div>
                                <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/50 text-center">
                                  <span className="text-[10px] font-cyber text-emerald-400 block uppercase">Số câu Đúng</span>
                                  <span className="font-mono font-bold text-emerald-300 text-base flex items-center justify-center gap-1">
                                    <Check className="w-4 h-4 text-emerald-400" />
                                    {selectedSubmission.correctCount} câu
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/50 text-center">
                                  <span className="text-[10px] font-cyber text-rose-400 block uppercase">Số câu Sai</span>
                                  <span className="font-mono font-bold text-rose-300 text-base flex items-center justify-center gap-1">
                                    <X className="w-4 h-4 text-rose-400" />
                                    {wrongMCList.length} câu
                                  </span>
                                </div>
                              </div>

                              {/* Bubble Sheet Matrix (1 đến N) for instant teacher inspection */}
                              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] font-cyber text-slate-400">
                                  <span>BẢNG TỔNG QUAN PHIẾU TRẢ LỜI CỦA THÍ SINH:</span>
                                  <div className="flex items-center gap-3">
                                    <span className="text-emerald-400 font-sans flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Đúng
                                    </span>
                                    <span className="text-rose-400 font-sans flex items-center gap-1">
                                      <span className="w-2 h-2 rounded-full bg-rose-500"></span> Sai
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-wrap gap-1.5 pt-1 max-h-36 overflow-y-auto">
                                  {mcList.map((q) => {
                                    const userChoice = selectedSubmission.multipleChoiceAnswers[q.id];
                                    const isCorrect = userChoice === q.correctAnswer;
                                    return (
                                      <a
                                        key={q.id}
                                        href={`#teacher-mc-q-${q.id}`}
                                        className={`px-2 py-1 rounded-lg font-mono text-[11px] flex items-center gap-1 border transition-all ${
                                          isCorrect
                                            ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                                            : userChoice
                                            ? 'bg-rose-950/80 border-rose-500/60 text-rose-300 font-bold'
                                            : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
                                        }`}
                                        title={`Câu ${q.id}: Học sinh chọn [${userChoice || 'Để trống'}] - Đáp án đúng [${q.correctAnswer}]`}
                                      >
                                        <span>C{q.id}:</span>
                                        <span>{userChoice || '-'}</span>
                                        {isCorrect ? (
                                          <Check className="w-3 h-3 text-emerald-400" />
                                        ) : (
                                          <span className="text-rose-400 font-bold text-[10px]">({q.correctAnswer})</span>
                                        )}
                                      </a>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Wrong Questions Callout Box for Rapid Inspection */}
                              {wrongMCList.length > 0 ? (
                                <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/50 space-y-2">
                                  <div className="flex items-center justify-between text-xs font-cyber text-rose-300">
                                    <span className="flex items-center gap-1.5 font-bold">
                                      <X className="w-4 h-4 text-rose-400" />
                                      CÁC CÂU HỌC SINH LÀM SAI ({wrongMCList.length} CÂU):
                                    </span>
                                    <span className="text-[11px] text-slate-400 font-sans">
                                      Bấm vào từng câu để xem đối chiếu đáp án chi tiết
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap gap-2">
                                    {wrongMCList.map((q) => {
                                      const userChoice = selectedSubmission.multipleChoiceAnswers[q.id];
                                      return (
                                        <button
                                          key={q.id}
                                          type="button"
                                          onClick={() => {
                                            setTeacherMCFilter('wrong');
                                            setTeacherMCExpanded(true);
                                          }}
                                          className="px-2.5 py-1 rounded-lg bg-rose-950/80 border border-rose-600/80 text-rose-200 text-xs font-mono flex items-center gap-1.5 hover:bg-rose-900 transition-colors cursor-pointer"
                                        >
                                          <span className="font-bold text-rose-400">Câu {q.id}:</span>
                                          <span>HS chọn [{userChoice || 'Để trống'}] ✗</span>
                                          <span className="text-emerald-400 font-bold">→ Chuẩn [{q.correctAnswer}] ✓</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/50 flex items-center gap-2 text-xs text-emerald-300 font-cyber">
                                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                                  <span>XUẤT SẮC: Thí sinh trả lời ĐÚNG 100% toàn bộ {selectedSubmission.totalMC} câu trắc nghiệm!</span>
                                </div>
                              )}

                              {/* Filter buttons */}
                              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setTeacherMCFilter('all')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-cyber transition-all cursor-pointer ${
                                      teacherMCFilter === 'all'
                                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-400 font-bold shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                                    }`}
                                  >
                                    Tất cả ({mcList.length} câu)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTeacherMCFilter('wrong')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-cyber transition-all cursor-pointer flex items-center gap-1 ${
                                      teacherMCFilter === 'wrong'
                                        ? 'bg-rose-950 text-rose-300 border border-rose-400 font-bold shadow-[0_0_8px_rgba(244,63,94,0.3)]'
                                        : 'bg-slate-900 text-rose-400 border border-rose-900/40 hover:bg-rose-950/40'
                                    }`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    Chỉ xem câu Sai ({wrongMCList.length} câu)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTeacherMCFilter('correct')}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-cyber transition-all cursor-pointer flex items-center gap-1 ${
                                      teacherMCFilter === 'correct'
                                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-400 font-bold shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                                        : 'bg-slate-900 text-emerald-400 border border-emerald-900/40 hover:bg-emerald-950/40'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Chỉ xem câu Đúng ({correctMCList.length} câu)
                                  </button>
                                </div>

                                <span className="text-[11px] font-mono text-slate-400">
                                  Đang hiển thị: <strong className="text-cyan-300">{filteredMCList.length}</strong> / {mcList.length} câu
                                </span>
                              </div>

                              {/* Question Cards: Exact layout as Student View, with full prompt and 4 full options */}
                              {teacherMCExpanded && (
                                <div className="space-y-4 pt-2 max-h-[520px] overflow-y-auto pr-1">
                                  {filteredMCList.length === 0 ? (
                                    <div className="p-5 text-center text-slate-400 italic bg-slate-900/60 rounded-xl border border-slate-800">
                                      Không có câu nào trong bộ lọc này.
                                    </div>
                                  ) : (
                                    filteredMCList.map((q) => {
                                      const userChoice = selectedSubmission.multipleChoiceAnswers[q.id];
                                      const isCorrect = userChoice === q.correctAnswer;
                                      const hasAnswered = !!userChoice;
                                      const correctOptObj = q.options.find((o) => o.key === q.correctAnswer);
                                      const userOptObj = q.options.find((o) => o.key === userChoice);

                                      return (
                                        <div
                                          key={q.id}
                                          id={`teacher-mc-q-${q.id}`}
                                          className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                                            isCorrect
                                              ? 'bg-emerald-950/15 border-emerald-500/50'
                                              : 'bg-rose-950/20 border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.12)]'
                                          }`}
                                        >
                                          {/* Prompt Header */}
                                          <div className="flex items-start justify-between gap-3 mb-3.5">
                                            <div className="font-semibold text-slate-100 flex items-start gap-2.5 text-sm sm:text-base leading-snug">
                                              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-400 font-bold shrink-0 text-xs mt-0.5">
                                                Câu {q.id}
                                              </span>
                                              <span className="font-sans">{q.question}</span>
                                            </div>

                                            <div className="shrink-0">
                                              {isCorrect ? (
                                                <span className="px-3 py-1 rounded-full text-xs font-cyber font-bold bg-emerald-950 text-emerald-300 border border-emerald-600 flex items-center gap-1">
                                                  <Check className="w-3.5 h-3.5" /> ĐÚNG (+{(10 / selectedSubmission.totalMC).toFixed(2)}đ)
                                                </span>
                                              ) : hasAnswered ? (
                                                <span className="px-3 py-1 rounded-full text-xs font-cyber font-bold bg-rose-950 text-rose-300 border border-rose-600 flex items-center gap-1">
                                                  <X className="w-3.5 h-3.5" /> SAI (0đ)
                                                </span>
                                              ) : (
                                                <span className="px-3 py-1 rounded-full text-xs font-cyber font-bold bg-amber-950 text-amber-300 border border-amber-600 flex items-center gap-1">
                                                  <AlertCircle className="w-3.5 h-3.5" /> CHƯA LÀM (0đ)
                                                </span>
                                              )}
                                            </div>
                                          </div>

                                          {/* 4 Options: Full text, wrapping naturally without truncation */}
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm font-sans">
                                            {q.options.map((opt) => {
                                              const isUserPick = userChoice === opt.key;
                                              const isCorrectAnswer = q.correctAnswer === opt.key;

                                              let optStyles = 'bg-slate-950/60 text-slate-300 border-slate-800/80';
                                              if (isCorrectAnswer) {
                                                optStyles =
                                                  'bg-emerald-950/80 text-emerald-100 border-emerald-500/80 font-medium shadow-[0_0_12px_rgba(16,185,129,0.25)]';
                                              } else if (isUserPick && !isCorrect) {
                                                optStyles =
                                                  'bg-rose-950/80 text-rose-100 border-rose-500/80 font-medium shadow-[0_0_12px_rgba(244,63,94,0.25)]';
                                              }

                                              return (
                                                <div
                                                  key={opt.key}
                                                  className={`p-3 rounded-xl border flex items-start gap-2.5 transition-all ${optStyles}`}
                                                >
                                                  <span
                                                    className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5 ${
                                                      isCorrectAnswer
                                                        ? 'bg-emerald-400 text-slate-950'
                                                        : isUserPick
                                                        ? 'bg-rose-500 text-slate-950'
                                                        : 'bg-slate-800 text-slate-400'
                                                    }`}
                                                  >
                                                    {opt.key}
                                                  </span>

                                                  <div className="flex-1 leading-relaxed break-words">
                                                    <span>{opt.text}</span>
                                                  </div>

                                                  {isCorrectAnswer && (
                                                    <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-cyber font-bold bg-emerald-900 text-emerald-200 border border-emerald-600">
                                                      ✓ Đáp án đúng
                                                    </span>
                                                  )}
                                                  {!isCorrect && isUserPick && (
                                                    <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-cyber font-bold bg-rose-900 text-rose-200 border border-rose-600">
                                                      ✗ Học sinh chọn
                                                    </span>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>

                                          {/* Comparison Review Bar */}
                                          <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs font-sans">
                                            {!isCorrect ? (
                                              <div className="text-rose-300 flex items-center gap-1.5 leading-relaxed">
                                                <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                                <span>
                                                  <strong>Thí sinh chọn:</strong> [{userChoice || 'Để trống'}] {userOptObj?.text || ''}{' '}
                                                  — <strong className="text-emerald-300">Đáp án chuẩn:</strong> [{q.correctAnswer}] {correctOptObj?.text}
                                                </span>
                                              </div>
                                            ) : (
                                              <div className="text-emerald-300 flex items-center gap-1.5 leading-relaxed">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                <span>
                                                  <strong>Chính xác:</strong> Thí sinh chọn đúng đáp án [{q.correctAnswer}]: {correctOptObj?.text}
                                                </span>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Essay Questions Grading Section */}
                        {(ALL_GRADE_EXAMS[selectedSubmission.grade]?.essay || []).length > 0 && (
                          <div className="space-y-4">
                            <div className="font-cyber font-bold text-purple-300 flex items-center gap-2 text-sm">
                              <FileText className="w-4 h-4 text-purple-400" />
                              CHẤM BÀI TỰ LUẬN CỦA HỌC SINH (LỚP {selectedSubmission.grade})
                            </div>

                            {(ALL_GRADE_EXAMS[selectedSubmission.grade]?.essay || []).map((q) => (
                              <div
                                key={q.id}
                                className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5"
                              >
                                <div className="font-cyber font-bold text-slate-200">
                                  Câu {q.id}. {q.question}
                                </div>

                                <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 font-sans text-slate-300 whitespace-pre-line leading-relaxed">
                                  <span className="text-[10px] font-cyber text-slate-500 block mb-1">
                                    Học sinh viết:
                                  </span>
                                  {selectedSubmission.essayAnswers[q.id] || '(Học sinh để trống)'}
                                </div>

                                {/* Standard suggested answer for teacher reference */}
                                <div className="p-3 rounded-lg bg-purple-950/30 border border-purple-800/40 text-xs text-purple-200 space-y-1">
                                  <span className="text-[10px] font-cyber font-bold text-purple-300 block mb-1 flex items-center gap-1.5">
                                    <Sparkles className="w-3 h-3 text-purple-400" /> Gợi ý đáp án chuẩn của TỔ STEM FSCBN:
                                  </span>
                                  <ul className="list-disc pl-4 space-y-0.5 text-xs text-purple-200 font-sans">
                                    {q.suggestedAnswer.map((line, idx) => (
                                      <li key={idx}>{line}</li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="flex items-center gap-3 pt-1">
                                  <span className="text-xs font-cyber text-purple-300">
                                    Điểm câu {q.id}:
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    max="5"
                                    step="0.25"
                                    value={gradingEssayScores[q.id] ?? 2.5}
                                    onChange={(e) =>
                                      setGradingEssayScores((prev) => ({
                                        ...prev,
                                        [q.id]: parseFloat(e.target.value) || 0,
                                      }))
                                    }
                                    className="w-20 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-purple-200 text-center font-mono outline-none focus:border-purple-400"
                                  />
                                  <span className="text-xs text-slate-400 font-mono">điểm</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Teacher Feedback Note */}
                        <div className="space-y-1.5">
                          <label className="block text-xs font-cyber text-slate-300">
                            LỜI NHẬN XÉT CỦA TỔ STEM FSCBN DÀNH CHO HỌC SINH:
                          </label>
                          <textarea
                            rows={3}
                            value={gradingFeedback}
                            onChange={(e) => setGradingFeedback(e.target.value)}
                            placeholder="Ví dụ: Nắm vững kiến thức bài học, trình bày tự luận rõ ràng mạch lạc..."
                            className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-purple-400 text-slate-200 outline-none text-xs"
                          />
                        </div>
                      </div>

                      {/* Modal Footer */}
                      <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
                        <button
                          onClick={() => setSelectedSubmission(null)}
                          className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-cyber cursor-pointer"
                        >
                          Đóng
                        </button>

                        <button
                          onClick={handleSaveTeacherGrade}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 text-slate-950 font-cyber font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(168,85,247,0.4)] cursor-pointer"
                        >
                          LƯU ĐIỂM &amp; NHẬN XÉT
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* IN-APP SUBMIT CONFIRMATION MODAL (NEVER BLOCKED BY IFRAME/REPEAT)   */}
      {/* =================================================================== */}
      {showSubmitConfirmModal && (() => {
        const answeredCount = Object.keys(mcAnswers).length;
        const totalMC = currentExam.multipleChoice.length;
        const answeredEssayCount = Object.values(essayAnswers).filter((t) => t && t.trim().length > 0).length;
        const totalEssay = currentExam.essay.length;
        const nickLabel = studentNickname.trim() ? ` (@${studentNickname.trim()})` : '';

        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-cyan-500/60 shadow-[0_0_35px_rgba(6,182,212,0.3)] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Send className="w-5 h-5 text-cyan-400" />
                  <h3 className="font-cyber font-bold text-base text-slate-100">
                    XÁC NHẬN NỘP BÀI THI
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirmModal(false)}
                  disabled={isSubmittingExam}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs sm:text-sm">
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                  <div className="text-slate-300">
                    Thí sinh: <strong className="text-cyan-300">{studentName.trim()}</strong>
                    <span className="text-amber-300 font-mono text-xs">{nickLabel}</span>
                  </div>
                  <div className="text-slate-300">
                    Môn / Lớp: <strong className="text-slate-100">{getExamSubjectLabel(selectedGrade)}</strong> · Lớp <strong className="text-cyan-300">{studentClass}</strong>
                  </div>
                  <div className="text-slate-300 font-mono text-xs">
                    Trắc nghiệm đã làm: <strong className="text-emerald-400">{answeredCount}/{totalMC} câu</strong>
                  </div>
                  {totalEssay > 0 && (
                    <div className="text-slate-300 font-mono text-xs">
                      Tự luận đã làm: <strong className="text-purple-300">{answeredEssayCount}/{totalEssay} câu</strong>
                    </div>
                  )}
                </div>

                {(answeredCount < totalMC || (totalEssay > 0 && answeredEssayCount < totalEssay)) && (
                  <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/60 text-amber-200 text-xs space-y-1">
                    {answeredCount < totalMC && (
                      <div className="flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Em mới chọn {answeredCount}/{totalMC} câu trắc nghiệm (còn {totalMC - answeredCount} câu chưa chọn).</span>
                      </div>
                    )}
                    {totalEssay > 0 && answeredEssayCount < totalEssay && (
                      <div className="flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Em mới làm {answeredEssayCount}/{totalEssay} câu tự luận.</span>
                      </div>
                    )}
                  </div>
                )}

                {cooldownRemainingSec > 0 && (
                  <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/70 text-rose-200 text-xs space-y-1">
                    <div className="font-cyber font-bold text-rose-300 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>GIỚI HẠN NỘP BÀI (5 PHÚT / 1 BÀI)</span>
                    </div>
                    <p className="leading-relaxed">
                      {submitRateLimitError ||
                        `Để tránh spam làm quá tải hệ thống, mỗi lần nộp bài cần cách nhau tối thiểu 5 phút. Vui lòng chờ thêm ${formatCooldown(cooldownRemainingSec)} nữa.`}
                    </p>
                  </div>
                )}

                <p className="text-slate-300 text-xs leading-relaxed">
                  Em có chắc chắn muốn nộp bài ngay bây giờ không? Kết quả sẽ được chấm điểm và gửi thẳng về Bàn giáo viên.
                </p>
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-950/90 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirmModal(false)}
                  disabled={isSubmittingExam}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-cyber cursor-pointer"
                >
                  Quay lại kiểm tra
                </button>
                <button
                  type="button"
                  onClick={confirmAndSubmitExam}
                  disabled={isSubmittingExam || cooldownRemainingSec > 0}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-slate-950 font-cyber font-bold text-xs tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.4)] cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmittingExam ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>ĐANG NỘP...</span>
                    </>
                  ) : cooldownRemainingSec > 0 ? (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      <span>CHỜ {formatCooldown(cooldownRemainingSec)}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>XÁC NHẬN NỘP BÀI</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* IN-APP GRADE SWITCH CONFIRMATION MODAL                              */}
      {/* =================================================================== */}
      {pendingGradeSwitch !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/60 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-950/90 font-cyber font-bold text-sm text-amber-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span>ĐỔI MÔN / KHỐI LỚP THI?</span>
            </div>
            <div className="p-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Em đang trong bài thi hiện tại. Đổi sang {getExamSubjectLabel(pendingGradeSwitch)} sẽ làm mới bài làm chưa nộp của em.
            </div>
            <div className="p-3.5 border-t border-slate-800 bg-slate-950/90 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingGradeSwitch(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-cyber cursor-pointer"
              >
                Ở lại làm tiếp
              </button>
              <button
                type="button"
                onClick={() => applyGradeSwitch(pendingGradeSwitch)}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-cyber font-bold text-xs cursor-pointer"
              >
                Đổi môn thi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* IN-APP TEACHER DELETE SUBMISSION MODAL                              */}
      {/* =================================================================== */}
      {pendingDeleteSub && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-rose-500/60 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-950/90 font-cyber font-bold text-sm text-rose-300 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>XÁC NHẬN XÓA BÀI NỘP</span>
            </div>
            <div className="p-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Thầy có chắc chắn muốn xóa bài thi của học sinh <strong className="text-slate-100">{pendingDeleteSub.name}</strong> khỏi hệ thống không?
            </div>
            <div className="p-3.5 border-t border-slate-800 bg-slate-950/90 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteSub(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-cyber cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirmDeleteSubmission}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-cyber font-bold text-xs cursor-pointer"
              >
                Xóa bài này
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
