import React, { useState, useEffect, useMemo } from 'react';
import {
  Monitor,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Search,
  Filter,
  Trash2,
  X,
  Check,
  Wifi,
  WifiOff,
  ShieldAlert,
  ShieldCheck,
  Maximize2,
  Sparkles,
  Users,
} from 'lucide-react';
import { ExamGradeLevel } from '../types/curriculum';
import {
  ALL_GRADE_EXAMS,
  ALL_EXAM_GRADES,
  LiveExamSession,
  getExamSubjectLabel,
  getExamShortLabel,
} from '../data/examData';
import { deleteLiveSession, clearLiveSessions } from '../services/firebase';
import { playCyberBeep } from '../utils/audio';

interface LiveExamMonitorViewProps {
  sessions: LiveExamSession[];
  isCloudConnected: boolean;
}

const STALE_THRESHOLD_MS = 35000;

export const LiveExamMonitorView: React.FC<LiveExamMonitorViewProps> = ({
  sessions,
  isCloudConnected,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [filterGrade, setFilterGrade] = useState<'ALL' | ExamGradeLevel>('ALL');
  const [filterClass, setFilterClass] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'alert' | 'submitted'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLiveGrading, setShowLiveGrading] = useState(true);
  const [viewingSessionId, setViewingSessionId] = useState<string | null>(null);
  const [confirmClearOld, setConfirmClearOld] = useState(false);

  // Smooth 1s ticker so elapsed timers & connection health update live on teacher screen
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getSessionHealth = (s: LiveExamSession) => {
    if (s.status === 'submitted') return 'submitted' as const;
    if (nowMs - s.lastActiveAtMs <= STALE_THRESHOLD_MS) return 'active' as const;
    return 'stale' as const;
  };

  const getLiveElapsedSeconds = (s: LiveExamSession) => {
    if (s.status === 'submitted') return s.elapsedSeconds;
    const health = getSessionHealth(s);
    if (health === 'stale') return s.elapsedSeconds;
    const deltaSec = Math.max(0, Math.floor((nowMs - s.lastActiveAtMs) / 1000));
    return s.elapsedSeconds + Math.min(deltaSec, 35);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Class options A1 -> A5 dynamically matching selected grade
  const classOptions = useMemo(() => {
    const suffixes = ['A1', 'A2', 'A3', 'A4', 'A5'];
    if (filterGrade !== 'ALL') {
      const std = suffixes.map((suf) => `${filterGrade}${suf}`);
      const extra = Array.from(
        new Set(
          sessions
            .filter((s) => s.grade === filterGrade)
            .map((s) => s.studentClass)
            .filter((c) => Boolean(c) && !std.includes(c))
        )
      );
      return { isGrouped: false as const, classes: [...std, ...extra] };
    }
    const groups = ALL_EXAM_GRADES.map((g) => {
      const std = suffixes.map((suf) => `${g}${suf}`);
      const extra = Array.from(
        new Set(
          sessions
            .filter((s) => s.grade === g)
            .map((s) => s.studentClass)
            .filter((c) => Boolean(c) && !std.includes(c))
        )
      );
      return { grade: g, classes: [...std, ...extra] };
    });
    return { isGrouped: true as const, groups };
  }, [filterGrade, sessions]);

  // Stats calculation
  const stats = useMemo(() => {
    let activeCount = 0;
    let awayRightNowCount = 0;
    let alertCount = 0;
    let submittedCount = 0;

    sessions.forEach((s) => {
      const health = getSessionHealth(s);
      if (health === 'active') {
        activeCount++;
        if (!s.isTabFocused) {
          awayRightNowCount++;
        }
      } else if (health === 'submitted') {
        submittedCount++;
      }
      if (s.tabSwitchCount > 0 || (health === 'active' && !s.isTabFocused)) {
        alertCount++;
      }
    });

    return { activeCount, awayRightNowCount, alertCount, submittedCount };
  }, [sessions, nowMs]);

  // Filtered list
  const filteredSessions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return sessions.filter((s) => {
      if (filterGrade !== 'ALL' && s.grade !== filterGrade) return false;
      if (filterClass !== 'ALL' && s.studentClass !== filterClass) return false;
      if (q) {
        const matchName = s.studentName.toLowerCase().includes(q);
        const matchNick = (s.nickname || '').toLowerCase().includes(q);
        if (!matchName && !matchNick) return false;
      }
      const health = getSessionHealth(s);
      if (statusFilter === 'active' && health !== 'active') return false;
      if (
        statusFilter === 'alert' &&
        s.tabSwitchCount === 0 &&
        !(health === 'active' && !s.isTabFocused)
      ) {
        return false;
      }
      if (statusFilter === 'submitted' && health !== 'submitted') return false;
      return true;
    });
  }, [sessions, filterGrade, filterClass, searchQuery, statusFilter, nowMs]);

  // Always read the latest live snapshot for the zoomed modal
  const viewingSession = useMemo(
    () => sessions.find((s) => s.id === viewingSessionId) || null,
    [sessions, viewingSessionId]
  );

  const handleCleanupFinishedOrStale = async () => {
    const targetIds = sessions
      .filter((s) => {
        const health = getSessionHealth(s);
        return health === 'submitted' || health === 'stale';
      })
      .map((s) => s.id);
    if (targetIds.length === 0) return;
    await clearLiveSessions(targetIds);
    setConfirmClearOld(false);
    playCyberBeep(520, 'sine', 0.05);
  };

  const cleanupCandidatesCount = sessions.filter(
    (s) => getSessionHealth(s) !== 'active'
  ).length;

  return (
    <div className="space-y-5">
      {/* Live Monitor Header Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-purple-950/50 border border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.15)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-500/60 text-cyan-300 shrink-0">
            <Monitor className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-cyber font-bold text-sm sm:text-base text-cyan-200 tracking-wide">
                PHÒNG GIÁM SÁT MÀN HÌNH LÀM BÀI TRỰC TIẾP
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-bold border flex items-center gap-1.5 ${
                  isCloudConnected
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                    : 'bg-rose-950 text-rose-300 border-rose-500/60'
                }`}
              >
                {isCloudConnected ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    <span>TRỰC TUYẾN</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3" />
                    <span>MẤT KẾT NỐI</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Theo dõi thời gian thực từng câu học sinh đang làm, đáp án đang chọn và cảnh báo ngay khi học sinh chuyển tab / rời màn hình thi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLiveGrading(!showLiveGrading)}
            className={`px-3 py-1.5 rounded-xl text-xs font-cyber border transition-all cursor-pointer flex items-center gap-1.5 ${
              showLiveGrading
                ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60 font-bold'
                : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
            }`}
          >
            {showLiveGrading ? <Check className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showLiveGrading ? 'Đang bật chấm Đúng/Sai' : 'Chỉ xem đáp án đã chọn'}</span>
          </button>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'active'
              ? 'bg-emerald-950/50 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
              : 'bg-slate-900/80 border-slate-800 hover:border-emerald-700'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-cyber text-slate-400">
            <span>ĐANG LÀM BÀI</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-cyber font-bold text-emerald-300 mt-1">
            {stats.activeCount} <span className="text-xs font-normal text-slate-400">học sinh</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'alert' ? 'all' : 'alert')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'alert'
              ? 'bg-rose-950/60 border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
              : stats.awayRightNowCount > 0
              ? 'bg-rose-950/30 border-rose-500/60 animate-pulse'
              : 'bg-slate-900/80 border-slate-800 hover:border-rose-700'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-cyber text-slate-400">
            <span>ĐANG RỜI MÀN HÌNH</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-cyber font-bold text-rose-400 mt-1">
            {stats.awayRightNowCount}{' '}
            <span className="text-xs font-normal text-slate-400">ngay lúc này</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'alert' ? 'all' : 'alert')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'alert'
              ? 'bg-amber-950/50 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
              : 'bg-slate-900/80 border-slate-800 hover:border-amber-700'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-cyber text-slate-400">
            <span>CẢNH BÁO CHUYỂN TAB</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-cyber font-bold text-amber-300 mt-1">
            {stats.alertCount} <span className="text-xs font-normal text-slate-400">lượt vi phạm</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'submitted' ? 'all' : 'submitted')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'submitted'
              ? 'bg-cyan-950/50 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)]'
              : 'bg-slate-900/80 border-slate-800 hover:border-cyan-700'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-cyber text-slate-400">
            <span>ĐÃ NỘP XONG</span>
            <CheckCircle2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-cyber font-bold text-cyan-300 mt-1">
            {stats.submittedCount} <span className="text-xs font-normal text-slate-400">học sinh</span>
          </div>
        </button>
      </div>

      {/* Filter & Cleanup Bar */}
      <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Grade Filter */}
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
                if (filterClass !== 'ALL' && val !== 'ALL' && !filterClass.startsWith(`${val}`)) {
                  setFilterClass('ALL');
                }
              }}
              className="bg-transparent text-slate-200 outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900">Tất cả khối</option>
              <option value={6} className="bg-slate-900">Khối 6</option>
              <option value={7} className="bg-slate-900">Khối 7</option>
              <option value={8} className="bg-slate-900">Khối 8</option>
              <option value={9} className="bg-slate-900">Khối 9</option>
              <option value={11} className="bg-slate-900">Tin học 11</option>
            </select>
          </div>

          {/* Class Filter */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 font-cyber">Lớp:</span>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="bg-transparent text-slate-200 outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900">Tất cả lớp (A1 → A5)</option>
              {classOptions.isGrouped
                ? classOptions.groups.map((grp) => (
                    <optgroup
                      key={grp.grade}
                      label={`--- ${getExamShortLabel(grp.grade)} ---`}
                      className="bg-slate-900 text-cyan-400 font-bold"
                    >
                      {grp.classes.map((cls) => (
                        <option key={cls} value={cls} className="bg-slate-900 text-slate-200 font-normal">
                          Lớp {cls}
                        </option>
                      ))}
                    </optgroup>
                  ))
                : classOptions.classes.map((cls) => (
                    <option key={cls} value={cls} className="bg-slate-900 text-slate-200">
                      Lớp {cls}
                    </option>
                  ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
            <span className="text-slate-400 font-cyber">Trạng thái:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-transparent text-slate-200 outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900">Tất cả ({sessions.length})</option>
              <option value="active" className="bg-slate-900">Đang làm bài ({stats.activeCount})</option>
              <option value="alert" className="bg-slate-900">Có cảnh báo chuyển tab ({stats.alertCount})</option>
              <option value="submitted" className="bg-slate-900">Đã nộp xong ({stats.submittedCount})</option>
            </select>
          </div>

          {/* Search */}
          <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên học sinh..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-slate-200 outline-none w-36 sm:w-44"
            />
          </div>
        </div>

        {/* Cleanup finished/stale */}
        {cleanupCandidatesCount > 0 && (
          <div className="flex items-center gap-2">
            {!confirmClearOld ? (
              <button
                type="button"
                onClick={() => setConfirmClearOld(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-600/60 text-xs font-cyber transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Dọn phiên đã nộp / mất kết nối ({cleanupCandidatesCount})</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/60 px-2.5 py-1 rounded-xl text-xs">
                <span className="text-rose-200 font-cyber">Xác nhận xóa {cleanupCandidatesCount} phiên?</span>
                <button
                  type="button"
                  onClick={handleCleanupFinishedOrStale}
                  className="px-2 py-0.5 rounded bg-rose-500 text-slate-950 font-cyber font-bold cursor-pointer"
                >
                  Xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOld(false)}
                  className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-cyber cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Monitor Grid */}
      {filteredSessions.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900/50 border border-slate-800 text-center space-y-2.5">
          <div className="inline-flex p-3 rounded-full bg-slate-950 border border-slate-800 text-cyan-400">
            <Monitor className="w-8 h-8 opacity-75" />
          </div>
          <h4 className="font-cyber font-bold text-sm text-slate-200">
            Chưa có học sinh nào đang làm bài trên màn hình giám sát
          </h4>
          <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
            Ngay khi học sinh bấm <strong className="text-cyan-300">Bắt đầu làm bài thi</strong> ở máy tính hoặc điện thoại, màn hình bài làm của em đó sẽ tự động hiện lên đây theo thời gian thực.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSessions.map((s) => {
            const health = getSessionHealth(s);
            const isAwayNow = health === 'active' && !s.isTabFocused;
            const examSet = ALL_GRADE_EXAMS[s.grade];
            const mcList = examSet?.multipleChoice || [];
            const currentQObj = mcList.find((q) => q.id === s.currentQuestionId);
            const liveElapsed = getLiveElapsedSeconds(s);
            const progressPct = Math.round((s.answeredCount / Math.max(1, s.totalMC)) * 100);

            let liveCorrectCount = 0;
            mcList.forEach((q) => {
              if (s.multipleChoiceAnswers?.[q.id] === q.correctAnswer) {
                liveCorrectCount++;
              }
            });

            const cardBorder = isAwayNow
              ? 'border-rose-500 shadow-[0_0_22px_rgba(244,63,94,0.35)] ring-1 ring-rose-500/60'
              : health === 'active'
              ? 'border-emerald-500/60 shadow-[0_0_18px_rgba(16,185,129,0.15)]'
              : health === 'submitted'
              ? 'border-cyan-600/50'
              : 'border-slate-700 opacity-80';

            return (
              <div
                key={s.id}
                className={`rounded-2xl bg-slate-900/90 border p-4 flex flex-col justify-between gap-3 transition-all ${cardBorder}`}
              >
                {/* Top Status & Student Identity */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    {isAwayNow ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-bold bg-rose-950 text-rose-300 border border-rose-500 flex items-center gap-1.5 animate-pulse">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                        <span>ĐANG RỜI MÀN HÌNH!</span>
                      </span>
                    ) : health === 'active' ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-bold bg-emerald-950 text-emerald-300 border border-emerald-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span>ĐANG LÀM BÀI</span>
                      </span>
                    ) : health === 'submitted' ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-bold bg-cyan-950 text-cyan-300 border border-cyan-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>ĐÃ NỘP BÀI</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-bold bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1">
                        <WifiOff className="w-3 h-3" />
                        <span>MẤT TÍN HIỆU</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 text-xs font-mono">
                      <span className="px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-700/60 font-cyber text-[10px] font-bold">
                        Lớp {s.studentClass}
                      </span>
                      <span className="flex items-center gap-1 text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[11px]">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        {formatTimer(liveElapsed)}
                      </span>
                    </div>
                  </div>

                  {/* Student Name & Tab Switch Counter */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-cyber font-bold text-sm text-slate-100 truncate">
                        {s.studentName}
                      </div>
                      <div className="text-[11px] font-mono text-cyan-400 truncate">
                        @{s.nickname || 'cute student'} · {getExamSubjectLabel(s.grade)}
                      </div>
                    </div>

                    <div
                      className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-cyber font-bold border flex items-center gap-1 ${
                        s.tabSwitchCount > 0
                          ? 'bg-rose-950/90 text-rose-300 border-rose-600/80'
                          : 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
                      }`}
                      title="Số lần học sinh chuyển sang tab khác hoặc rời cửa sổ thi"
                    >
                      {s.tabSwitchCount > 0 ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span>Rời tab: {s.tabSwitchCount}</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          <span>Nghiêm túc</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Mini Screen Mirror Preview */}
                  <div className="p-3 rounded-xl bg-slate-950/95 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-cyber text-cyan-300 flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-cyan-400" />
                        Đang xem: <strong>Câu {s.currentQuestionId}/{s.totalMC}</strong>
                      </span>
                      <span className="font-mono text-slate-400">
                        Đã chọn: <strong className="text-slate-200">{s.answeredCount}/{s.totalMC}</strong>
                        {showLiveGrading && (
                          <span className="text-emerald-400 ml-1.5">
                            ({liveCorrectCount} đúng)
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Current Question Text Preview */}
                    {currentQObj && (
                      <div className="text-[11px] text-slate-300 bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800/80 line-clamp-2 leading-snug">
                        <span className="text-cyan-400 font-mono font-bold mr-1">
                          C{currentQObj.id}:
                        </span>
                        {currentQObj.question}
                      </div>
                    )}

                    {/* Progress bar */}
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    {/* Live 25-Question Mini Answer Screen Grid */}
                    <div className="grid grid-cols-5 gap-1 pt-0.5">
                      {mcList.map((q) => {
                        const chosen = s.multipleChoiceAnswers?.[q.id];
                        const isCurrent = s.currentQuestionId === q.id && health === 'active';
                        const isCorrect = chosen === q.correctAnswer;

                        let cellStyle = 'bg-slate-900 text-slate-500 border-slate-800';
                        if (chosen) {
                          if (showLiveGrading) {
                            cellStyle = isCorrect
                              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-600/80 font-bold'
                              : 'bg-rose-950/90 text-rose-300 border-rose-600/80 font-bold';
                          } else {
                            cellStyle = 'bg-cyan-950/90 text-cyan-200 border-cyan-500/70 font-bold';
                          }
                        }

                        return (
                          <div
                            key={q.id}
                            className={`px-1 py-1 rounded text-[10px] font-mono text-center border transition-all ${cellStyle} ${
                              isCurrent ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-slate-950' : ''
                            }`}
                            title={`Câu ${q.id}: ${chosen ? `Chọn ${chosen}` : 'Chưa chọn'}`}
                          >
                            {q.id}:{chosen || '-'}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card Action Bar */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playCyberBeep(650, 'sine', 0.03);
                      setViewingSessionId(s.id);
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-cyan-950/90 hover:bg-cyan-900 text-cyan-200 border border-cyan-600/70 text-xs font-cyber font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Phóng to màn hình học sinh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteLiveSession(s.id)}
                    title="Xóa phiên theo dõi này"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-600/60 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =================================================================== */}
      {/* FULL LIVE SCREEN MIRROR MODAL                                       */}
      {/* =================================================================== */}
      {viewingSession && (() => {
        const health = getSessionHealth(viewingSession);
        const isAwayNow = health === 'active' && !viewingSession.isTabFocused;
        const examSet = ALL_GRADE_EXAMS[viewingSession.grade];
        const mcList = examSet?.multipleChoice || [];
        const liveElapsed = getLiveElapsedSeconds(viewingSession);
        let liveCorrect = 0;
        mcList.forEach((q) => {
          if (viewingSession.multipleChoiceAnswers?.[q.id] === q.correctAnswer) {
            liveCorrect++;
          }
        });
        const liveScore10 = Number(
          ((liveCorrect / Math.max(1, viewingSession.totalMC)) * 10).toFixed(2)
        );

        return (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
            <div className="bg-slate-900 border border-cyan-500/60 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-[0_0_40px_rgba(6,182,212,0.25)] overflow-hidden">
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-600 font-cyber text-[10px] font-bold flex items-center gap-1">
                      <Monitor className="w-3 h-3" />
                      MÀN HÌNH TRỰC TIẾP
                    </span>
                    <h3 className="font-cyber font-bold text-base text-slate-100">
                      {viewingSession.studentName}
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 font-mono text-xs border border-amber-700">
                      Lớp {viewingSession.studentClass}
                    </span>
                    <span className="text-xs font-mono text-cyan-400">
                      @{viewingSession.nickname || 'cute student'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Clock className="w-3.5 h-3.5" /> Thời gian: {formatTimer(liveElapsed)}
                    </span>
                    <span>•</span>
                    <span>
                      Đang ở: <strong className="text-cyan-300">Câu {viewingSession.currentQuestionId}/{viewingSession.totalMC}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Đã làm: <strong className="text-emerald-300">{viewingSession.answeredCount}/{viewingSession.totalMC}</strong>
                    </span>
                    {showLiveGrading && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold">
                          Điểm tạm tính: {liveScore10}đ ({liveCorrect} đúng)
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLiveGrading(!showLiveGrading)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-cyber border cursor-pointer ${
                      showLiveGrading
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {showLiveGrading ? 'Ẩn Đúng/Sai' : 'Hiện Đúng/Sai'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewingSessionId(null)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Live Focus Alert Banner */}
              {isAwayNow ? (
                <div className="px-5 py-3 bg-rose-950/90 border-b border-rose-500/60 text-rose-200 text-xs font-cyber flex items-center gap-2 animate-pulse">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    CẢNH BÁO TRỰC TIẾP: Học sinh này hiện KHÔNG ở trên màn hình bài thi (đang chuyển tab hoặc mở ứng dụng khác)!
                  </span>
                </div>
              ) : health === 'active' ? (
                <div className="px-5 py-2.5 bg-emerald-950/40 border-b border-emerald-800/60 text-emerald-300 text-xs font-cyber flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                    Học sinh đang tập trung trên màn hình làm bài · Cập nhật tự động theo từng thao tác
                  </span>
                  <span className="font-mono text-[11px]">
                    Chuyển tab: {viewingSession.tabSwitchCount} lần
                  </span>
                </div>
              ) : null}

              {/* Modal Body */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
                {/* Tab Violation Logs */}
                {viewingSession.violationLogs && viewingSession.violationLogs.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/50 space-y-2">
                    <div className="text-xs font-cyber font-bold text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      NHẬT KÝ RỜI KHỎI MÀN HÌNH THI ({viewingSession.tabSwitchCount} LẦN):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {viewingSession.violationLogs.map((log, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-rose-700/60 text-rose-200 text-[11px] font-mono"
                        >
                          Lần {i + 1}: {log.time} ({log.type === 'tab_switch' ? 'Chuyển tab' : 'Rời cửa sổ'}
                          {log.durationSec ? ` · ${log.durationSec}s` : ''})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Full Question List Mirror */}
                <div className="space-y-3.5">
                  {mcList.map((q) => {
                    const userChoice = viewingSession.multipleChoiceAnswers?.[q.id];
                    const isCurrent =
                      viewingSession.currentQuestionId === q.id && health === 'active';
                    const isCorrect = userChoice === q.correctAnswer;

                    return (
                      <div
                        key={q.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isCurrent
                            ? 'bg-cyan-950/25 border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.2)]'
                            : userChoice
                            ? 'bg-slate-950/80 border-slate-700'
                            : 'bg-slate-950/40 border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2.5">
                          <div className="font-semibold text-slate-100 flex items-start gap-2 text-xs sm:text-sm">
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-cyan-400 font-bold shrink-0">
                              Câu {q.id}
                            </span>
                            <span>{q.question}</span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-500 font-cyber text-[10px] font-bold flex items-center gap-1 animate-pulse">
                                <Sparkles className="w-3 h-3" /> ĐANG XEM
                              </span>
                            )}
                            {userChoice ? (
                              showLiveGrading ? (
                                isCorrect ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-600 font-cyber text-[10px] font-bold">
                                    ✓ Đúng ({userChoice})
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-600 font-cyber text-[10px] font-bold">
                                    ✗ Sai ({userChoice} → {q.correctAnswer})
                                  </span>
                                )
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-600 font-cyber text-[10px] font-bold">
                                  Đã chọn {userChoice}
                                </span>
                              )
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-slate-500 border border-slate-800 font-cyber text-[10px]">
                                Chưa chọn
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.options.map((opt) => {
                            const isPicked = userChoice === opt.key;
                            const isAns = q.correctAnswer === opt.key;
                            let optClass = 'bg-slate-900/60 border-slate-800 text-slate-400';
                            if (showLiveGrading) {
                              if (isPicked && isAns) {
                                optClass = 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-medium';
                              } else if (isPicked && !isAns) {
                                optClass = 'bg-rose-950/80 border-rose-500 text-rose-100 font-medium';
                              } else if (isAns && userChoice) {
                                optClass = 'bg-emerald-950/30 border-emerald-700/60 text-emerald-300';
                              }
                            } else if (isPicked) {
                              optClass = 'bg-cyan-950/80 border-cyan-400 text-cyan-100 font-medium';
                            }

                            return (
                              <div
                                key={opt.key}
                                className={`p-2.5 rounded-xl border flex items-start gap-2 ${optClass}`}
                              >
                                <span className="font-mono font-bold shrink-0">{opt.key}.</span>
                                <span>{opt.text}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-3.5 border-t border-slate-800 bg-slate-950/90 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingSessionId(null)}
                  className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-cyber cursor-pointer"
                >
                  Đóng màn hình phóng to
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
