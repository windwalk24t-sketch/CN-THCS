import React, { useState } from 'react';
import {
  Zap,
  Power,
  Shield,
  ShieldCheck,
  ToggleLeft,
  Plug,
  Cpu,
  CheckCircle,
  AlertTriangle,
  BookOpen,
  Award,
  Sparkles,
  HelpCircle,
  Layers,
  Activity,
  FileText,
  RotateCcw,
  Check,
  X,
  Lock,
} from 'lucide-react';
import { CircuitSimulator } from './simulators/CircuitSimulator';
import { grade9Data } from '../data/grade9';
import { playCyberBeep, playLaserChirp, playSuccessChirp } from '../utils/audio';

interface Grade9ElectricLessonViewProps {
  onGoToExam?: () => void;
}

export const Grade9ElectricLessonView: React.FC<Grade9ElectricLessonViewProps> = ({
  onGoToExam,
}) => {
  const lesson = grade9Data.chapters[0].lessons[0];
  const [activeTab, setActiveTab] = useState<'content' | 'simulator' | 'quiz'>('content');
  const [selectedSubSection, setSelectedSubSection] = useState<'all' | 'part1' | 'part2'>('all');

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const handleSelectQuiz = (qIndex: number, optIndex: number) => {
    if (quizSubmitted) return;
    playCyberBeep(550 + optIndex * 80, 'sine', 0.04);
    setQuizAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };

  const handleResetQuiz = () => {
    playLaserChirp();
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const calculateScore = () => {
    let correct = 0;
    lesson.quiz.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answerIndex) correct++;
    });
    return correct;
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Top Banner: Module & Lesson Title */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-950/60 via-slate-900/90 to-purple-950/60 border border-amber-500/40 shadow-[0_0_35px_rgba(245,158,11,0.2)]">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-950/90 border border-amber-400 text-amber-300 text-xs font-cyber font-bold flex items-center gap-1.5 shadow-[0_0_12px_rgba(245,158,11,0.4)]">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>CÔNG NGHỆ 9 · GDPT 2018</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-cyan-950/90 border border-cyan-400 text-cyan-300 text-xs font-cyber font-semibold">
                TRẢI NGHIỆM NGHỀ NGHIỆP
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500 text-emerald-300 text-xs font-cyber font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                ĐANG MỞ BÀI 1
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-cyber text-amber-300 tracking-wider uppercase">
                MÔ ĐUN: LẮP ĐẶT MẠNG ĐIỆN TRONG NHÀ
              </div>
              <h1 className="text-2xl sm:text-3xl font-cyber font-extrabold text-slate-100 tracking-wide">
                BÀI 1. THIẾT BỊ ĐÓNG CẮT VÀ LẤY ĐIỆN TRONG GIA ĐÌNH
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Trang bị kiến thức chuẩn mực về nguyên lý hoạt động, cấu tạo chi tiết, chức năng và các thông số kĩ thuật định mức cốt lõi của khí cụ đóng cắt bảo vệ (Công tắc, Cầu dao, Aptomat) và phụ kiện lấy điện (Ổ cắm, Phích cắm) trong mạng điện dân dụng gia đình.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            {onGoToExam && (
              <button
                onClick={onGoToExam}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-slate-950 font-cyber font-bold text-xs tracking-wider transition-all cursor-pointer shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4" />
                <span>LUYỆN ĐỀ ÔN THI KHỐI 9</span>
              </button>
            )}

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-slate-400 space-y-1">
              <div className="flex items-center gap-1.5 text-amber-300 font-cyber">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Tiến trình mở bài:</span>
              </div>
              <p>• Khối 9: Đã mở Bài 1 Mạng điện</p>
              <p>• Các bài khác & Khối 6, 7, 8 sẽ mở sau</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar for Lesson 1 */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-900/90 border border-slate-800 rounded-2xl">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => {
              playCyberBeep(600, 'sine', 0.04);
              setActiveTab('content');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'content'
                ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>NỘI DUNG BÀI HỌC (I & II)</span>
          </button>

          <button
            onClick={() => {
              playCyberBeep(650, 'sine', 0.04);
              setActiveTab('simulator');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'simulator'
                ? 'bg-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>MÔ PHỎNG ĐÓNG CẮT & QUÁ TẢI</span>
          </button>

          <button
            onClick={() => {
              playCyberBeep(700, 'sine', 0.04);
              setActiveTab('quiz');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-cyber font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'quiz'
                ? 'bg-purple-400 text-slate-950 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>TRẮC NGHIỆM CỦNG CỐ ({lesson.quiz.length} CÂU)</span>
          </button>
        </div>

        {activeTab === 'content' && (
          <div className="flex items-center gap-1 text-xs font-cyber">
            <span className="text-slate-400 hidden sm:inline mr-1">Bộ lọc mục:</span>
            <button
              onClick={() => setSelectedSubSection('all')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                selectedSubSection === 'all'
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/50'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Tất cả
            </button>
            <button
              onClick={() => setSelectedSubSection('part1')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                selectedSubSection === 'part1'
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/50'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              I. Đóng cắt
            </button>
            <button
              onClick={() => setSelectedSubSection('part2')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                selectedSubSection === 'part2'
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/50'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              II. Lấy điện
            </button>
          </div>
        )}
      </div>

      {/* ========================================================== */}
      {/* TAB 1: FULL DETAILED THEORY (I & II)                       */}
      {/* ========================================================== */}
      {activeTab === 'content' && (
        <div className="space-y-8">
          {/* -------------------------------------------------------- */}
          {/* PHẦN I: THIẾT BỊ ĐÓNG CẮT                                 */}
          {/* -------------------------------------------------------- */}
          {(selectedSubSection === 'all' || selectedSubSection === 'part1') && (
            <div className="space-y-6">
              {/* Part I Section Header */}
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-950/40 border border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
                <div className="p-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold">
                  <Power className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-cyber uppercase tracking-wider text-amber-400">
                    Phần Trọng Tâm
                  </div>
                  <h2 className="text-lg sm:text-xl font-cyber font-extrabold text-amber-200">
                    I. THIẾT BỊ ĐÓNG CẮT TRONG GIA ĐÌNH
                  </h2>
                </div>
                <span className="ml-auto px-3 py-1 rounded-xl text-xs font-mono font-bold bg-amber-950 text-amber-300 border border-amber-700">
                  3 Khí cụ điện
                </span>
              </div>

              {/* 1. CÔNG TẮC ĐIỆN */}
              <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-5 hover:border-amber-500/50 transition-all shadow-xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-amber-950 text-amber-400 border border-amber-500/60 font-cyber font-extrabold text-sm flex items-center justify-center">
                      1
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-cyber font-bold text-slate-100 flex items-center gap-2">
                        <span>CÔNG TẮC ĐIỆN</span>
                        <span className="text-xs font-mono font-normal text-amber-400">
                          (Electric Switch)
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Khí cụ đóng cắt điều khiển phụ tải công suất nhỏ trong mạng điện chiếu sáng
                      </p>
                    </div>
                  </div>
                  <ToggleLeft className="w-6 h-6 text-amber-400 shrink-0" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* a) Chức năng */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-amber-950 text-amber-400 text-[10px] font-bold flex items-center justify-center border border-amber-600">a</span>
                      CHỨC NĂNG
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-disc pl-4 font-sans">
                      <li>
                        Dùng để <strong>đóng, cắt</strong> mạch điện chiếu sáng hoặc các thiết bị đồ dùng điện có công suất nhỏ (quạt bàn, đèn sợi đốt, đèn huỳnh quang, đèn LED...).
                      </li>
                      <li>
                        Trong mạch điện, công tắc thường được <strong>mắc trên dây pha (dây nóng)</strong>, nối tiếp với phụ tải và sau thiết bị bảo vệ (cầu chì hoặc aptomat) để đảm bảo an toàn tuyệt đối khi tắt đèn.
                      </li>
                    </ul>
                  </div>

                  {/* b) Cấu tạo */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-cyan-950 text-cyan-400 text-[10px] font-bold flex items-center justify-center border border-cyan-600">b</span>
                      CẤU TẠO (3 BỘ PHẬN)
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed font-sans">
                      <li>
                        • <strong>Vỏ cách điện:</strong> Bằng nhựa nhiệt rắn, sứ hoặc nhựa kỹ thuật chịu nhiệt, bảo vệ các bộ phận bên trong và an toàn cho người dùng.
                      </li>
                      <li>
                        • <strong>Cực dẫn điện:</strong> Gồm cực động (tiếp điểm động) và cực tĩnh (tiếp điểm tĩnh) làm bằng đồng/hợp kim đồng đàn hồi tốt.
                      </li>
                      <li>
                        • <strong>Bộ phận tác động:</strong> Núm bật, phím ấn hoặc cần gạt bằng nhựa cách điện để người dùng thao tác.
                      </li>
                    </ul>
                  </div>

                  {/* c) Thông số kĩ thuật */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-emerald-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center border border-emerald-600">c</span>
                      THÔNG SỐ KĨ THUẬT
                    </div>
                    <div className="space-y-2 text-xs font-sans">
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Điện áp định mức (Uđm):</span>
                        <span className="text-emerald-300 font-bold">220V, 250V</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng điện định mức (Iđm):</span>
                        <span className="text-cyan-300 font-bold">5A, 6A, 10A, 16A</span>
                      </div>
                      <p className="text-[11px] text-slate-400 italic">
                        Ý nghĩa: Không được dùng cho tải có dòng lớn hơn Iđm để tránh quá nhiệt làm cháy tiếp điểm.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. CẦU DAO */}
              <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-5 hover:border-amber-500/50 transition-all shadow-xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-amber-950 text-amber-400 border border-amber-500/60 font-cyber font-extrabold text-sm flex items-center justify-center">
                      2
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-cyber font-bold text-slate-100 flex items-center gap-2">
                        <span>CẦU DAO ĐIỆN</span>
                        <span className="text-xs font-mono font-normal text-amber-400">
                          (Knife Switch)
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Khí cụ đóng cắt đồng thời cả nguồn điện (pha và trung tính) công suất vừa và lớn
                      </p>
                    </div>
                  </div>
                  <Power className="w-6 h-6 text-amber-400 shrink-0" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* a) Chức năng */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-amber-950 text-amber-400 text-[10px] font-bold flex items-center justify-center border border-amber-600">a</span>
                      CHỨC NĂNG
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-disc pl-4 font-sans">
                      <li>
                        Dùng để <strong>đóng, cắt đồng thời cả nguồn điện</strong> (dây pha và dây trung tính) vào mạng điện trong nhà hoặc từng nhánh mạch điện công suất vừa và lớn.
                      </li>
                      <li>
                        Thường dùng làm thiết bị đóng cắt tổng hoặc ngắt mạch an toàn khi cần sửa chữa, bảo trì mạng điện trong nhà.
                      </li>
                    </ul>
                  </div>

                  {/* b) Cấu tạo */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-cyan-950 text-cyan-400 text-[10px] font-bold flex items-center justify-center border border-cyan-600">b</span>
                      CẤU TẠO (3 BỘ PHẬN)
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed font-sans">
                      <li>
                        • <strong>Vỏ (đế cầu dao):</strong> Làm bằng sứ cách điện hoặc nhựa chịu nhiệt Bakelite cách điện cao, chống phóng điện.
                      </li>
                      <li>
                        • <strong>Các cực dẫn điện:</strong> Lưỡi dao bằng đồng (cực động) gắn trên trục và ngàm kẹp bằng đồng (cực tĩnh) gắn trên đế.
                      </li>
                      <li>
                        • <strong>Tay nắm thao tác:</strong> Bằng sứ hoặc nhựa cách điện giúp người vận hành kéo đóng/cắt an toàn dứt khoát.
                      </li>
                    </ul>
                  </div>

                  {/* c) Thông số kĩ thuật */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-emerald-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center border border-emerald-600">c</span>
                      THÔNG SỐ KĨ THUẬT
                    </div>
                    <div className="space-y-2 text-xs font-sans">
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Điện áp định mức (Uđm):</span>
                        <span className="text-emerald-300 font-bold">220V, 250V, 500V</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng điện định mức (Iđm):</span>
                        <span className="text-cyan-300 font-bold">15A, 20A, 30A, 60A...</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Số cực:</span>
                        <span className="text-purple-300 font-bold">2 cực (1 pha), 3 cực</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. APTOMAT (CẦU DAO TỰ ĐỘNG) */}
              <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-5 hover:border-amber-500/50 transition-all shadow-xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-amber-950 text-amber-400 border border-amber-500/60 font-cyber font-extrabold text-sm flex items-center justify-center">
                      3
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-cyber font-bold text-slate-100 flex items-center gap-2">
                        <span>APTOMAT (CẦU DAO TỰ ĐỘNG)</span>
                        <span className="text-xs font-mono font-normal text-amber-400">
                          (Circuit Breaker - MCB / MCCB / ELCB)
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Thiết bị bảo vệ hiện đại: Tự động ngắt khi quá tải, ngắn mạch và chống dòng rò
                      </p>
                    </div>
                  </div>
                  <ShieldCheck className="w-6 h-6 text-amber-400 shrink-0" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* a) Chức năng */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-amber-950 text-amber-400 text-[10px] font-bold flex items-center justify-center border border-amber-600">a</span>
                      CHỨC NĂNG
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-disc pl-4 font-sans">
                      <li>
                        Là khí cụ đóng cắt tự động <strong>kết hợp chức năng của cầu dao và cầu chì</strong>: vừa đóng cắt bằng tay, vừa <strong>tự động ngắt mạch</strong> khi có sự cố <em>quá tải</em> hoặc <em>ngắn mạch (chập điện)</em>.
                      </li>
                      <li>
                        Loại Aptomat chống giật (ELCB/RCBO) còn phát hiện dòng rò để ngắt điện tức thì, bảo vệ an toàn tính mạng con người và phòng chống cháy nổ do phóng điện.
                      </li>
                    </ul>
                  </div>

                  {/* b) Cấu tạo */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-cyan-950 text-cyan-400 text-[10px] font-bold flex items-center justify-center border border-cyan-600">b</span>
                      CẤU TẠO (3 HỆ THỐNG)
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed font-sans">
                      <li>
                        • <strong>Vỏ:</strong> Bằng nhựa đúc khối kỹ thuật chống cháy, chịu nhiệt cao và cách điện hoàn toàn.
                      </li>
                      <li>
                        • <strong>Hệ thống tiếp điểm & buồng dập hồ quang:</strong> Dập tắt nhanh tia lửa điện nhiệt độ cao khi ngắt dòng lớn.
                      </li>
                      <li>
                        • <strong>Cơ cấu đóng cắt & tự ngắt:</strong> Lẫy gạt tay kết hợp thanh lưỡng kim (ngắt quá tải nhiệt) và nam châm điện (ngắt ngắn mạch tức thời).
                      </li>
                    </ul>
                  </div>

                  {/* c) Thông số kĩ thuật */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-emerald-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center border border-emerald-600">c</span>
                      THÔNG SỐ KĨ THUẬT
                    </div>
                    <div className="space-y-2 text-xs font-sans">
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Điện áp định mức (Uđm):</span>
                        <span className="text-emerald-300 font-bold">220V - 240V (1P)</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng định mức (In):</span>
                        <span className="text-cyan-300 font-bold">10A, 16A, 20A, 32A, 63A</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng cắt ngắn mạch (Icu):</span>
                        <span className="text-amber-300 font-bold">4.5kA, 6kA</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng rò ngắt (ELCB):</span>
                        <span className="text-rose-300 font-bold">30mA</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* -------------------------------------------------------- */}
          {/* PHẦN II: THIẾT BỊ LẤY ĐIỆN                                */}
          {/* -------------------------------------------------------- */}
          {(selectedSubSection === 'all' || selectedSubSection === 'part2') && (
            <div className="space-y-6 pt-4">
              {/* Part II Section Header */}
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
                <div className="p-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold">
                  <Plug className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-cyber uppercase tracking-wider text-cyan-400">
                    Phần Trọng Tâm
                  </div>
                  <h2 className="text-lg sm:text-xl font-cyber font-extrabold text-cyan-200">
                    II. THIẾT BỊ LẤY ĐIỆN TRONG GIA ĐÌNH
                  </h2>
                </div>
                <span className="ml-auto px-3 py-1 rounded-xl text-xs font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-700">
                  2 Phụ kiện điện
                </span>
              </div>

              {/* 1. Ổ CẮM ĐIỆN */}
              <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-5 hover:border-cyan-500/50 transition-all shadow-xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-cyan-950 text-cyan-400 border border-cyan-500/60 font-cyber font-extrabold text-sm flex items-center justify-center">
                      1
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-cyber font-bold text-slate-100 flex items-center gap-2">
                        <span>Ổ CẮM ĐIỆN</span>
                        <span className="text-xs font-mono font-normal text-cyan-400">
                          (Electrical Socket / Outlet)
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Thiết bị lấy điện cố định trên bảng điện, tường nhà cung cấp điện cho các đồ dùng
                      </p>
                    </div>
                  </div>
                  <Plug className="w-6 h-6 text-cyan-400 shrink-0" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* a) Chức năng */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-amber-950 text-amber-400 text-[10px] font-bold flex items-center justify-center border border-amber-600">a</span>
                      CHỨC NĂNG
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-disc pl-4 font-sans">
                      <li>
                        Dùng để <strong>lấy điện từ mạng điện gia đình</strong> cung cấp cho các thiết bị đồ dùng điện di động (nồi cơm điện, quạt, tivi, máy tính, tủ lạnh, máy giặt, máy sấy...).
                      </li>
                      <li>
                        Thường được lắp cố định trên bảng điện, hộp nổi hoặc lắp âm chìm trong tường ở vị trí thuận tiện thao tác.
                      </li>
                    </ul>
                  </div>

                  {/* b) Cấu tạo */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-cyan-950 text-cyan-400 text-[10px] font-bold flex items-center justify-center border border-cyan-600">b</span>
                      CẤU TẠO (3 BỘ PHẬN)
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed font-sans">
                      <li>
                        • <strong>Vỏ bảo vệ:</strong> Bằng nhựa kỹ thuật chống cháy chịu nhiệt (PC/ABS); ổ cắm hiện đại có màng che cơ học chống trẻ em chọc vật lạ.
                      </li>
                      <li>
                        • <strong>Chấu tiếp điện:</strong> Hợp kim đồng đàn hồi giữ chặt chân phích cắm, chống phát nhiệt và chống đánh tia lửa điện.
                      </li>
                      <li>
                        • <strong>Cực tiếp địa (PE):</strong> Trên ổ cắm 3 chấu để dẫn dòng rò xuống đất an toàn.
                      </li>
                    </ul>
                  </div>

                  {/* c) Thông số kĩ thuật */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-emerald-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center border border-emerald-600">c</span>
                      THÔNG SỐ KĨ THUẬT
                    </div>
                    <div className="space-y-2 text-xs font-sans">
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Điện áp định mức (Uđm):</span>
                        <span className="text-emerald-300 font-bold">220V - 250V</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng điện định mức (Iđm):</span>
                        <span className="text-cyan-300 font-bold">10A, 16A</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Công suất tối đa:</span>
                        <span className="text-amber-300 font-bold">2200W - 3500W</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. PHÍCH CẮM ĐIỆN */}
              <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-5 hover:border-cyan-500/50 transition-all shadow-xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-cyan-950 text-cyan-400 border border-cyan-500/60 font-cyber font-extrabold text-sm flex items-center justify-center">
                      2
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-cyber font-bold text-slate-100 flex items-center gap-2">
                        <span>PHÍCH CẮM ĐIỆN</span>
                        <span className="text-xs font-mono font-normal text-cyan-400">
                          (Plug)
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Thiết bị lấy điện cơ động nối trực tiếp với dây dẫn của đồ dùng điện
                      </p>
                    </div>
                  </div>
                  <Plug className="w-6 h-6 text-cyan-400 shrink-0" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* a) Chức năng */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-amber-950 text-amber-400 text-[10px] font-bold flex items-center justify-center border border-amber-600">a</span>
                      CHỨC NĂNG
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed list-disc pl-4 font-sans">
                      <li>
                        Được gắn vào đầu dây dẫn của các đồ dùng điện di động, dùng để <strong>cắm vào ổ cắm điện</strong> nhằm lấy điện từ nguồn cấp cho đồ dùng hoạt động.
                      </li>
                      <li>
                        Cho phép kết nối và ngắt kết nối đồ dùng điện với nguồn một cách linh hoạt, cơ động và an toàn.
                      </li>
                    </ul>
                  </div>

                  {/* b) Cấu tạo */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-cyan-950 text-cyan-400 text-[10px] font-bold flex items-center justify-center border border-cyan-600">b</span>
                      CẤU TẠO (3 BỘ PHẬN)
                    </div>
                    <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed font-sans">
                      <li>
                        • <strong>Thân vỏ cách điện:</strong> Bằng nhựa hoặc cao su cách điện dẻo dai, chịu va đập, bảo vệ các mối nối dây bên trong.
                      </li>
                      <li>
                        • <strong>Chốt cắm (chân cắm):</strong> Bằng đồng hoặc đồng mạ niken dẫn điện tốt, gồm 2 hoặc 3 chốt (chân tròn hoặc chân dẹt).
                      </li>
                      <li>
                        • <strong>Kẹp giữ dây:</strong> Khóa chặt ruột và vỏ cáp điện chống tuột dây khi giật rút phích cắm.
                      </li>
                    </ul>
                  </div>

                  {/* c) Thông số kĩ thuật */}
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="text-xs font-cyber font-bold text-emerald-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold flex items-center justify-center border border-emerald-600">c</span>
                      THÔNG SỐ KĨ THUẬT
                    </div>
                    <div className="space-y-2 text-xs font-sans">
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Điện áp định mức (Uđm):</span>
                        <span className="text-emerald-300 font-bold">220V - 250V</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Dòng điện định mức (Iđm):</span>
                        <span className="text-cyan-300 font-bold">2.5A, 6A, 10A, 16A</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between font-mono">
                        <span className="text-slate-400">Kiểu dáng:</span>
                        <span className="text-purple-300 font-bold">Chân tròn Ø4/4.8mm, Chân dẹt</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Practical Summary Table of Specifications */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-sm font-cyber font-bold text-slate-200">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>BẢNG TỔNG HỢP SO SÁNH THÔNG SỐ CÁC THIẾT BỊ BÀI 1:</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/80 font-cyber text-slate-400">
                    <th className="p-3">Nhóm</th>
                    <th className="p-3">Thiết bị</th>
                    <th className="p-3">Điện áp định mức Uđm</th>
                    <th className="p-3">Dòng điện định mức Iđm</th>
                    <th className="p-3">Đặc điểm / Tính năng nổi bật</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-sans">
                  <tr className="hover:bg-slate-800/40">
                    <td className="p-3 font-cyber text-amber-300 font-bold" rowSpan={3}>
                      I. Thiết bị đóng cắt
                    </td>
                    <td className="p-3 font-semibold text-slate-200">1. Công tắc điện</td>
                    <td className="p-3 font-mono text-emerald-400">220V - 250V</td>
                    <td className="p-3 font-mono text-cyan-400">5A, 6A, 10A, 16A</td>
                    <td className="p-3 text-slate-300">Mắc trên dây pha, đóng cắt đèn và tải nhỏ</td>
                  </tr>
                  <tr className="hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-slate-200">2. Cầu dao</td>
                    <td className="p-3 font-mono text-emerald-400">220V - 500V</td>
                    <td className="p-3 font-mono text-cyan-400">15A - 100A</td>
                    <td className="p-3 text-slate-300">Đóng cắt đồng thời cả pha và trung tính, ngắt tổng an toàn</td>
                  </tr>
                  <tr className="hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-slate-200">3. Aptomat (MCB)</td>
                    <td className="p-3 font-mono text-emerald-400">220V - 415V</td>
                    <td className="p-3 font-mono text-cyan-400">10A - 63A</td>
                    <td className="p-3 text-slate-300">Tự động ngắt khi quá tải & ngắn mạch; ELCB chống giật 30mA</td>
                  </tr>
                  <tr className="hover:bg-slate-800/40">
                    <td className="p-3 font-cyber text-cyan-300 font-bold" rowSpan={2}>
                      II. Thiết bị lấy điện
                    </td>
                    <td className="p-3 font-semibold text-slate-200">1. Ổ cắm điện</td>
                    <td className="p-3 font-mono text-emerald-400">220V - 250V</td>
                    <td className="p-3 font-mono text-cyan-400">10A, 16A</td>
                    <td className="p-3 text-slate-300">Lắp cố định, chấu đồng đàn hồi, màng che an toàn trẻ em</td>
                  </tr>
                  <tr className="hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-slate-200">2. Phích cắm điện</td>
                    <td className="p-3 font-mono text-emerald-400">220V - 250V</td>
                    <td className="p-3 font-mono text-cyan-400">2.5A - 16A</td>
                    <td className="p-3 text-slate-300">Nối di động với dây đồ dùng điện, chân tròn hoặc dẹt</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* TAB 2: INTERACTIVE CIRCUIT SIMULATOR                       */}
      {/* ========================================================== */}
      {activeTab === 'simulator' && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-cyan-950/40 border border-cyan-800/60 flex items-start gap-3">
            <Activity className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-cyber font-bold text-sm text-cyan-200">
                THỰC HÀNH MÔ PHỎNG: HOẠT ĐỘNG CỦA APTOMAT VÀ CÔNG TẮC ĐIỆN
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Thử nghiệm cơ chế đóng ngắt Aptomat (bảo vệ nguồn), bật tắt công tắc điều khiển đèn và cắm thêm các đồ dùng điện để quan sát hiện tượng quá tải (Overload Trip) khi dòng điện vượt quá định mức 10A!
              </p>
            </div>
          </div>

          <CircuitSimulator />
        </div>
      )}

      {/* ========================================================== */}
      {/* TAB 3: QUICK QUIZ ON LESSON 1                              */}
      {/* ========================================================== */}
      {activeTab === 'quiz' && (
        <div className="space-y-6 max-w-3xl mx-auto">
          <div className="p-5 rounded-2xl bg-purple-950/40 border border-purple-800/60 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-cyber font-bold text-base text-purple-200 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-purple-400" />
                TRẮC NGHIỆM CỦNG CỐ KIẾN THỨC BÀI 1
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Bộ câu hỏi trắc nghiệm kiểm tra độ hiểu bài về thiết bị đóng cắt và lấy điện.
              </p>
            </div>

            {quizSubmitted && (
              <div className="text-right">
                <div className="text-[10px] font-cyber text-slate-400 uppercase">Điểm số</div>
                <div className="text-2xl font-cyber font-black text-amber-300">
                  {calculateScore()} / {lesson.quiz.length}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {lesson.quiz.map((q, qIdx) => {
              const userChoice = quizAnswers[qIdx];
              const isSubmitted = quizSubmitted;
              const isCorrect = userChoice === q.answerIndex;

              return (
                <div
                  key={qIdx}
                  className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-700 font-mono text-xs font-bold shrink-0">
                      Câu {qIdx + 1}
                    </span>
                    <p className="font-sans text-sm font-semibold text-slate-100">
                      {q.question}
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = userChoice === optIdx;
                      const isAnswer = optIdx === q.answerIndex;

                      let btnStyle = 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700';
                      if (isSubmitted) {
                        if (isAnswer) {
                          btnStyle = 'bg-emerald-950/80 text-emerald-200 border-emerald-500 font-bold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-rose-950/80 text-rose-200 border-rose-600 font-bold';
                        }
                      } else if (isSelected) {
                        btnStyle = 'bg-cyan-950 text-cyan-200 border-cyan-400 font-bold';
                      }

                      return (
                        <button
                          key={optIdx}
                          disabled={quizSubmitted}
                          onClick={() => handleSelectQuiz(qIdx, optIdx)}
                          className={`w-full p-3 rounded-xl border text-xs text-left transition-all flex items-center justify-between gap-3 ${btnStyle} cursor-pointer`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-5 h-5 rounded font-mono font-bold flex items-center justify-center shrink-0 bg-slate-900 border border-slate-700">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span>{opt}</span>
                          </div>

                          {isSubmitted && isAnswer && (
                            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                          {isSubmitted && isSelected && !isCorrect && (
                            <X className="w-4 h-4 text-rose-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isSubmitted && (
                    <div className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-sans space-y-1">
                      <div className="font-cyber font-bold text-purple-300 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Giải thích chi tiết:</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            {!quizSubmitted ? (
              <button
                onClick={() => {
                  playSuccessChirp();
                  setQuizSubmitted(true);
                }}
                disabled={Object.keys(quizAnswers).length < lesson.quiz.length}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-cyber font-bold text-xs cursor-pointer shadow-lg transition-all"
              >
                NỘP BÀI KIỂM TRA TRẮC NGHIỆM
              </button>
            ) : (
              <button
                onClick={handleResetQuiz}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-cyber font-bold text-xs cursor-pointer flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>LÀM LẠI BÀI KIỂM TRA</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
