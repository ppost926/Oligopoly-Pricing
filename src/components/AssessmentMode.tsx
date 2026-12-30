import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Sliders,
  Filter,
  Layers,
  Building2,
  Flame,
  Scale,
  Zap,
  BarChart3,
  Download,
} from 'lucide-react';
import { SupplyDeterminant } from '../types/economics';
import {
  AssessmentScenario,
  generateRandomScenario,
  ShiftDirection,
  SupplyCurveShift,
  OutputEffect,
} from '../data/assessmentScenarios';
import { AssessmentCurveGraph } from './AssessmentCurveGraph';
import { DETERMINANTS_INFO } from '../data/determinantsData';
import { AssessmentReportModal } from './AssessmentReportModal';
import {
  AssessmentAttempt,
  buildAssessmentReportSummary,
  generateReportHtml,
  triggerFileDownload,
} from '../utils/assessmentReport';
import { useAssignment } from '../context/AssignmentContext';

type ModeType = 'practice' | 'exam';

export const AssessmentMode: React.FC = () => {
  const { state, updateAssessmentProgress, openScoreSheet } = useAssignment();
  const [filterDeterminant, setFilterDeterminant] = useState<SupplyDeterminant | 'all'>('all');
  const [modeType, setModeType] = useState<ModeType>(() =>
    state.assessment.examCompleted || state.assessment.examQuestionsAnswered > 0 ? 'exam' : 'practice'
  );

  // Active Scenario State
  const [currentScenario, setCurrentScenario] = useState<AssessmentScenario>(() =>
    generateRandomScenario()
  );

  // Student Answers
  const [selectedDeterminant, setSelectedDeterminant] = useState<SupplyDeterminant | null>(null);
  const [selectedMcShift, setSelectedMcShift] = useState<ShiftDirection | null>(null);
  const [selectedAvcShift, setSelectedAvcShift] = useState<ShiftDirection | null>(null);
  const [selectedAtcShift, setSelectedAtcShift] = useState<ShiftDirection | null>(null);
  const [selectedSupplyShift, setSelectedSupplyShift] = useState<SupplyCurveShift | null>(null);
  const [selectedOutputEffect, setSelectedOutputEffect] = useState<OutputEffect | null>(null);

  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // Exam Session Tracking
  const [examTotalQuestions] = useState<number>(5);
  const [examCurrentIndex, setExamCurrentIndex] = useState<number>(() =>
    state.assessment.examCompleted
      ? 5
      : Math.min(5, Math.max(1, state.assessment.examQuestionsAnswered + 1))
  );
  const [examScore, setExamScore] = useState<number>(() => state.assessment.examPerfectCount);
  const [examCompleted, setExamCompleted] = useState<boolean>(() => state.assessment.examCompleted);

  // Lifetime Practice Stats & Detailed Attempt History
  const [stats, setStats] = useState<{
    completed: number;
    correctTotal: number;
    streak: number;
    bestStreak: number;
  }>(() => ({
    completed: state.assessment.allAttempts.length,
    correctTotal: state.assessment.allAttempts.filter((a) => a.isPerfect).length,
    streak: 0,
    bestStreak: state.assessment.bestStreak,
  }));
  const [attemptHistory, setAttemptHistory] = useState<AssessmentAttempt[]>(
    () => state.assessment.allAttempts
  );
  const [examAttempts, setExamAttempts] = useState<AssessmentAttempt[]>(
    () => state.assessment.examAttempts
  );
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [reportDefaultScope, setReportDefaultScope] = useState<'all' | 'exam'>('all');

  // Check which answers are correct
  const answerEvaluation = useMemo(() => {
    if (!isSubmitted) return null;
    const isDetCorrect = selectedDeterminant === currentScenario.determinant;
    const isMcCorrect = selectedMcShift === currentScenario.correctMcShift;
    const isAvcCorrect = selectedAvcShift === currentScenario.correctAvcShift;
    const isAtcCorrect = selectedAtcShift === currentScenario.correctAtcShift;
    const isSupplyCorrect = selectedSupplyShift === currentScenario.correctSupplyShift;
    const isOutputCorrect = selectedOutputEffect === currentScenario.correctOutputEffect;

    const correctCount = [
      isDetCorrect,
      isMcCorrect,
      isAvcCorrect,
      isAtcCorrect,
      isSupplyCorrect,
      isOutputCorrect,
    ].filter(Boolean).length;

    const isPerfect = correctCount === 6;

    return {
      isDetCorrect,
      isMcCorrect,
      isAvcCorrect,
      isAtcCorrect,
      isSupplyCorrect,
      isOutputCorrect,
      correctCount,
      isPerfect,
    };
  }, [
    isSubmitted,
    selectedDeterminant,
    selectedMcShift,
    selectedAvcShift,
    selectedAtcShift,
    selectedSupplyShift,
    selectedOutputEffect,
    currentScenario,
  ]);

  const syncAssessmentState = (
    nextAll: AssessmentAttempt[],
    nextExam: AssessmentAttempt[],
    isExamDone: boolean,
    nextBestStreak: number
  ) => {
    const examTotalItems = examTotalQuestions * 6;
    const examCorrectItems = nextExam.reduce((sum, a) => sum + a.correctCount, 0);
    const examDetCorrect = nextExam.filter((a) => a.isDetCorrect).length;
    const practiceAttempts = nextAll.filter((a) => a.mode === 'practice');

    updateAssessmentProgress({
      examCompleted: isExamDone,
      examQuestionsAnswered: nextExam.length,
      examTotalQuestions,
      examPerfectCount: nextExam.filter((a) => a.isPerfect).length,
      examItemAccuracyPct:
        examTotalItems > 0 ? Math.round((examCorrectItems / examTotalItems) * 100) : 0,
      examDetIdRatePct:
        nextExam.length > 0 ? Math.round((examDetCorrect / nextExam.length) * 100) : 0,
      practiceCompleted: practiceAttempts.length,
      practicePerfect: practiceAttempts.filter((a) => a.isPerfect).length,
      bestStreak: nextBestStreak,
      examAttempts: nextExam,
      allAttempts: nextAll,
      updatedAt: new Date().toISOString(),
    });
  };

  const clearSelections = () => {
    setIsSubmitted(false);
    setSelectedDeterminant(null);
    setSelectedMcShift(null);
    setSelectedAvcShift(null);
    setSelectedAtcShift(null);
    setSelectedSupplyShift(null);
    setSelectedOutputEffect(null);
  };

  const handleNextScenario = () => {
    clearSelections();

    if (modeType === 'exam') {
      if (examCurrentIndex >= examTotalQuestions || examAttempts.length >= examTotalQuestions) {
        setExamCompleted(true);
        syncAssessmentState(attemptHistory, examAttempts, true, stats.bestStreak);
        return;
      }
      setExamCurrentIndex((prev) => prev + 1);
    }

    const activeFilter = modeType === 'exam' ? 'all' : filterDeterminant;
    const next = generateRandomScenario(activeFilter === 'all' ? undefined : activeFilter);
    setCurrentScenario(next);
  };

  const handleResetExam = (clearExamProgress = true) => {
    setExamCurrentIndex(1);
    setExamScore(0);
    setExamCompleted(false);
    setExamAttempts([]);
    clearSelections();
    const activeFilter = modeType === 'exam' ? 'all' : filterDeterminant;
    setCurrentScenario(generateRandomScenario(activeFilter === 'all' ? undefined : activeFilter));
    if (clearExamProgress) {
      syncAssessmentState(attemptHistory, [], false, stats.bestStreak);
    }
  };

  const handleSubmit = () => {
    if (isSubmitted) return;
    if (modeType === 'exam' && (examCompleted || examAttempts.length >= examTotalQuestions)) {
      return;
    }
    if (
      !selectedDeterminant ||
      !selectedMcShift ||
      !selectedAvcShift ||
      !selectedAtcShift ||
      !selectedSupplyShift ||
      !selectedOutputEffect
    ) {
      return;
    }

    setIsSubmitted(true);

    const isDetCorrect = selectedDeterminant === currentScenario.determinant;
    const isMcCorrect = selectedMcShift === currentScenario.correctMcShift;
    const isAvcCorrect = selectedAvcShift === currentScenario.correctAvcShift;
    const isAtcCorrect = selectedAtcShift === currentScenario.correctAtcShift;
    const isSupplyCorrect = selectedSupplyShift === currentScenario.correctSupplyShift;
    const isOutputCorrect = selectedOutputEffect === currentScenario.correctOutputEffect;

    const correctCount = [
      isDetCorrect,
      isMcCorrect,
      isAvcCorrect,
      isAtcCorrect,
      isSupplyCorrect,
      isOutputCorrect,
    ].filter(Boolean).length;

    const allCorrect = correctCount === 6;
    const nextExamNumber = modeType === 'exam' ? examAttempts.length + 1 : undefined;

    const newAttempt: AssessmentAttempt = {
      id: `${currentScenario.id}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      mode: modeType,
      examSessionNumber: nextExamNumber,
      headline: currentScenario.headline,
      industry: currentScenario.industry,
      determinant: currentScenario.determinant,
      determinantName: currentScenario.determinantName,
      selectedDeterminant,
      isDetCorrect,
      isMcCorrect,
      isAvcCorrect,
      isAtcCorrect,
      isSupplyCorrect,
      isOutputCorrect,
      correctCount,
      isPerfect: allCorrect,
      expected: {
        mc: currentScenario.correctMcShift,
        avc: currentScenario.correctAvcShift,
        atc: currentScenario.correctAtcShift,
        supply: currentScenario.correctSupplyShift,
        output: currentScenario.correctOutputEffect,
      },
      student: {
        mc: selectedMcShift,
        avc: selectedAvcShift,
        atc: selectedAtcShift,
        supply: selectedSupplyShift,
        output: selectedOutputEffect,
      },
      keyTakeaway: currentScenario.explanation.keyTakeaway,
    };

    const nextAllAttempts = [...attemptHistory, newAttempt];
    const nextExamAttempts = modeType === 'exam' ? [...examAttempts, newAttempt] : examAttempts;
    const newStreak = allCorrect ? stats.streak + 1 : 0;
    const nextBestStreak = Math.max(stats.bestStreak, newStreak);

    setAttemptHistory(nextAllAttempts);
    if (modeType === 'exam') {
      setExamAttempts(nextExamAttempts);
    }

    // Update stats
    setStats((prev) => ({
      completed: prev.completed + 1,
      correctTotal: allCorrect ? prev.correctTotal + 1 : prev.correctTotal,
      streak: newStreak,
      bestStreak: Math.max(prev.bestStreak, newStreak),
    }));

    if (modeType === 'exam' && allCorrect) {
      setExamScore((prev) => prev + 1);
    }

    const isExamNowDone = modeType === 'exam' && nextExamAttempts.length >= examTotalQuestions;
    syncAssessmentState(nextAllAttempts, nextExamAttempts, isExamNowDone, nextBestStreak);
  };

  const handleFilterChange = (det: SupplyDeterminant | 'all') => {
    if (modeType === 'exam' && !examCompleted) {
      return;
    }
    setFilterDeterminant(det);
    clearSelections();
    setCurrentScenario(generateRandomScenario(det === 'all' ? undefined : det));
  };

  const allQuestionsAnswered =
    Boolean(selectedDeterminant) &&
    Boolean(selectedMcShift) &&
    Boolean(selectedAvcShift) &&
    Boolean(selectedAtcShift) &&
    Boolean(selectedSupplyShift) &&
    Boolean(selectedOutputEffect);

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Collegiate Examination Lab
              </span>
              <span className="text-slate-300">·</span>
              <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                The 6 Determinants of Supply
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 leading-tight">
              Assessment Mode: Cost Curve Shift Diagnostic
            </h2>
          </div>
        </div>

        {/* Stats & Session Mode Toggles */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Mode Selector */}
          <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              onClick={() => {
                if (modeType === 'practice') return;
                if (modeType === 'exam' && examAttempts.length >= examTotalQuestions) {
                  setExamCompleted(true);
                }
                setModeType('practice');
                clearSelections();
                setCurrentScenario(
                  generateRandomScenario(filterDeterminant === 'all' ? undefined : filterDeterminant)
                );
              }}
              className={`rounded-lg px-3 py-1.5 transition-all cursor-pointer ${
                modeType === 'practice'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Practice Mode (Infinite)
            </button>
            <button
              onClick={() => {
                if (modeType === 'exam') return;
                const isDone = examCompleted || examAttempts.length >= examTotalQuestions;
                setModeType('exam');
                setExamCompleted(isDone);
                clearSelections();
                if (!isDone) {
                  setFilterDeterminant('all');
                  setExamCurrentIndex(Math.min(examTotalQuestions, examAttempts.length + 1));
                  setCurrentScenario(generateRandomScenario());
                }
              }}
              className={`rounded-lg px-3 py-1.5 transition-all cursor-pointer ${
                modeType === 'exam'
                  ? 'bg-indigo-600 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Exam Session (5 Questions)
            </button>
          </div>

          {/* Quick Metrics & Performance Report Trigger */}
          <div className="flex items-center gap-2 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono">
              <span className="text-slate-400 text-[10px] block font-sans">Streak</span>
              <span className="font-bold text-emerald-700">🔥 {stats.streak}</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono">
              <span className="text-slate-400 text-[10px] block font-sans">Accuracy</span>
              <span className="font-bold text-slate-800">
                {stats.completed > 0 ? Math.round((stats.correctTotal / stats.completed) * 100) : 0}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setReportDefaultScope(modeType === 'exam' && examAttempts.length > 0 ? 'exam' : 'all');
                setIsReportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 transition-colors cursor-pointer"
              title="View determinant identification rates, personalized study tips, and download report"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Report ({attemptHistory.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar by Determinant */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs text-xs">
        <div className="flex items-center gap-2 text-slate-600 font-semibold">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <span>
            {modeType === 'exam' && !examCompleted
              ? 'Exam Focus (All 6 Determinants Active):'
              : 'Filter Scenario Focus:'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
              (modeType === 'exam' && !examCompleted ? 'all' : filterDeterminant) === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All 6 Determinants
          </button>
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('resource_costs')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
              filterDeterminant === 'resource_costs' && !(modeType === 'exam' && !examCompleted)
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            1. Resource Costs
          </button>
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('technology')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
              filterDeterminant === 'technology' && !(modeType === 'exam' && !examCompleted)
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            2. Technology
          </button>
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('taxes_subsidies')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
              filterDeterminant === 'taxes_subsidies' && !(modeType === 'exam' && !examCompleted)
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            3. Taxes &amp; Subsidies
          </button>
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('expectations')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
              filterDeterminant === 'expectations' && !(modeType === 'exam' && !examCompleted)
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            4. Expectations
          </button>
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('competitors')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
              filterDeterminant === 'competitors' && !(modeType === 'exam' && !examCompleted)
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            5. Competitors
          </button>
          <button
            disabled={modeType === 'exam' && !examCompleted}
            onClick={() => handleFilterChange('price_of_other_goods')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
              filterDeterminant === 'price_of_other_goods' && !(modeType === 'exam' && !examCompleted)
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            6. Price of Other Goods
          </button>
        </div>
      </div>

      {/* Exam Completed Modal / Summary Card */}
      {modeType === 'exam' && examCompleted ? (
        <div className="rounded-2xl border border-indigo-200 bg-white p-8 shadow-md text-center max-w-2xl mx-auto space-y-5 animate-in zoom-in-95 duration-200">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 mx-auto border border-indigo-200">
            <Award className="h-8 w-8" />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Exam Session Complete
            </span>
            <h3 className="text-2xl font-black text-slate-900">
              Score: {examScore} / {examTotalQuestions} (
              {Math.round((examScore / examTotalQuestions) * 100)}%)
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {examScore === examTotalQuestions
                ? 'Outstanding Mastery! You have mastered the cost curve shifts and profit-maximizing conditions across all six determinants of supply.'
                : examScore >= 3
                ? 'Solid Performance! You have a good grasp of curve shifts. Watch out for tricky distinctions like per-unit vs. lump-sum taxes and market vs. firm supply.'
                : 'Keep practicing! Review the Supply Codex and pay close attention to which determinants shift the firm\'s internal cost curves vs. the market supply curve.'}
            </p>
          </div>

          {/* Quick Exam Diagnostics Preview */}
          {examAttempts.length > 0 && (
            <div className="grid grid-cols-3 gap-3 text-left rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Determinant ID Rate</span>
                <span className="font-mono text-base font-black text-indigo-700">
                  {Math.round(
                    (examAttempts.filter((a) => a.isDetCorrect).length / examAttempts.length) * 100
                  )}
                  %
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Avg Dimension Score</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {(
                    examAttempts.reduce((acc, a) => acc + a.correctCount, 0) / examAttempts.length
                  ).toFixed(1)}{' '}
                  / 6
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Item Accuracy</span>
                <span className="font-mono text-base font-black text-emerald-700">
                  {Math.round(
                    (examAttempts.reduce((acc, a) => acc + a.correctCount, 0) /
                      (examAttempts.length * 6)) *
                      100
                  )}
                  %
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openScoreSheet}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-indigo-700 transition-all cursor-pointer"
            >
              <span>Open Canvas Score Sheet</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setReportDefaultScope('exam');
                setIsReportOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3 text-sm font-bold text-indigo-800 hover:bg-indigo-100 transition-all cursor-pointer"
            >
              <BarChart3 className="h-4 w-4" />
              <span>View Report &amp; Study Plan</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const summary = buildAssessmentReportSummary(examAttempts, stats.bestStreak);
                const html = generateReportHtml(
                  summary,
                  `Exam Session (${examAttempts.length} Questions)`,
                  {
                    fullName: state.profile.fullName,
                    studentId: state.profile.studentId,
                    courseSection: state.profile.courseSection,
                  }
                );
                const dateSlug = new Date().toISOString().slice(0, 10);
                triggerFileDownload(
                  html,
                  `microeconomics-exam-report-${dateSlug}.html`,
                  'text/html;charset=utf-8'
                );
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-emerald-700 transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Download Report</span>
            </button>

            <button
              onClick={() => handleResetExam(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 transition-all cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retake Exam Session</span>
            </button>
          </div>
        </div>
      ) : (
        /* Main Assessment Grid: Scenario Briefing & Question Console on Left, Graph on Right */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Scenario & Answer Console */}
          <div className="lg:col-span-6 space-y-5">
            {/* Scenario Narrative Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    {currentScenario.industry}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs font-semibold text-slate-500">
                    {currentScenario.companyName || currentScenario.company || 'Enterprise'}
                  </span>
                </div>

                {modeType === 'exam' && (
                  <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    Question {examCurrentIndex} of {examTotalQuestions}
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-black text-slate-900 leading-snug">
                  {currentScenario.headline}
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {currentScenario.narrative}
                </p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 font-medium">
                <strong className="block font-bold text-amber-900 mb-0.5">
                  ⚡ Specific Economic Shock:
                </strong>
                {currentScenario.shockDescription}
              </div>
            </div>

            {/* Questions Console */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-bold text-slate-900 text-sm">
                  Required Student Identification:
                </span>
                <span className="text-[11px] text-slate-400">Answer all 6 dimensions</span>
              </div>

              {/* Question 1: Primary Determinant */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>1. Which Determinant of Supply is operating?</span>
                  {isSubmitted && (
                    <span
                      className={`text-[11px] font-bold flex items-center gap-1 ${
                        answerEvaluation?.isDetCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {answerEvaluation?.isDetCorrect ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" /> Correct: {currentScenario.determinantName}
                        </>
                      )}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
                  {(
                    [
                      'resource_costs',
                      'technology',
                      'taxes_subsidies',
                      'expectations',
                      'competitors',
                      'price_of_other_goods',
                    ] as SupplyDeterminant[]
                  ).map((det) => (
                    <button
                      key={det}
                      disabled={isSubmitted}
                      onClick={() => setSelectedDeterminant(det)}
                      className={`rounded-lg p-2 text-left font-semibold transition-all border text-[11px] cursor-pointer ${
                        selectedDeterminant === det
                          ? isSubmitted
                            ? answerEvaluation?.isDetCorrect
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-500 font-bold'
                              : 'bg-rose-50 text-rose-900 border-rose-500 font-bold'
                            : 'bg-indigo-50 text-indigo-900 border-indigo-400 font-bold shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {DETERMINANTS_INFO[det].name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 2: Marginal Cost (MC) Shift */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>2. Marginal Cost (MC) Curve:</span>
                  {isSubmitted && (
                    <span
                      className={`text-[11px] font-bold flex items-center gap-1 ${
                        answerEvaluation?.isMcCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {answerEvaluation?.isMcCorrect ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" /> Correct: {currentScenario.correctMcShift.toUpperCase()}
                        </>
                      )}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedMcShift('up')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedMcShift === 'up'
                        ? isSubmitted
                          ? answerEvaluation?.isMcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Shifts UP ↑</span>
                  </button>

                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedMcShift('down')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedMcShift === 'down'
                        ? isSubmitted
                          ? answerEvaluation?.isMcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <TrendingDown className="h-3.5 w-3.5" />
                    <span>Shifts DOWN ↓</span>
                  </button>

                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedMcShift('none')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedMcShift === 'none'
                        ? isSubmitted
                          ? answerEvaluation?.isMcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                    <span>NO Shift —</span>
                  </button>
                </div>
              </div>

              {/* Question 3: Average Variable Cost (AVC) Shift */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>3. Average Variable Cost (AVC) Curve:</span>
                  {isSubmitted && (
                    <span
                      className={`text-[11px] font-bold flex items-center gap-1 ${
                        answerEvaluation?.isAvcCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {answerEvaluation?.isAvcCorrect ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" /> Correct: {currentScenario.correctAvcShift.toUpperCase()}
                        </>
                      )}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedAvcShift('up')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedAvcShift === 'up'
                        ? isSubmitted
                          ? answerEvaluation?.isAvcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Shifts UP ↑</span>
                  </button>

                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedAvcShift('down')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedAvcShift === 'down'
                        ? isSubmitted
                          ? answerEvaluation?.isAvcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <TrendingDown className="h-3.5 w-3.5" />
                    <span>Shifts DOWN ↓</span>
                  </button>

                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedAvcShift('none')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedAvcShift === 'none'
                        ? isSubmitted
                          ? answerEvaluation?.isAvcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                    <span>NO Shift —</span>
                  </button>
                </div>
              </div>

              {/* Question 4: Average Total Cost (ATC) Shift */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>4. Average Total Cost (ATC) Curve:</span>
                  {isSubmitted && (
                    <span
                      className={`text-[11px] font-bold flex items-center gap-1 ${
                        answerEvaluation?.isAtcCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {answerEvaluation?.isAtcCorrect ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" /> Correct: {currentScenario.correctAtcShift.toUpperCase()}
                        </>
                      )}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedAtcShift('up')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedAtcShift === 'up'
                        ? isSubmitted
                          ? answerEvaluation?.isAtcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Shifts UP ↑</span>
                  </button>

                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedAtcShift('down')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedAtcShift === 'down'
                        ? isSubmitted
                          ? answerEvaluation?.isAtcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <TrendingDown className="h-3.5 w-3.5" />
                    <span>Shifts DOWN ↓</span>
                  </button>

                  <button
                    disabled={isSubmitted}
                    onClick={() => setSelectedAtcShift('none')}
                    className={`rounded-lg py-2 px-3 text-center font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedAtcShift === 'none'
                        ? isSubmitted
                          ? answerEvaluation?.isAtcCorrect
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                            : 'bg-rose-50 text-rose-900 border-rose-500'
                          : 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                    <span>NO Shift —</span>
                  </button>
                </div>
              </div>

              {/* Question 5: Supply Curve Shift & Output Effect */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 block">
                    5. Supply Curve Direction:
                  </label>
                  <div className="flex flex-col gap-1 text-xs">
                    {(['right', 'left', 'none'] as SupplyCurveShift[]).map((dir) => (
                      <button
                        key={dir}
                        disabled={isSubmitted}
                        onClick={() => setSelectedSupplyShift(dir)}
                        className={`rounded-lg px-2.5 py-1.5 text-left font-bold transition-all border cursor-pointer ${
                          selectedSupplyShift === dir
                            ? isSubmitted
                              ? answerEvaluation?.isSupplyCorrect
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                                : 'bg-rose-50 text-rose-900 border-rose-500'
                              : 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {dir === 'right'
                          ? 'Shift RIGHT (Increase in Supply)'
                          : dir === 'left'
                          ? 'Shift LEFT (Decrease in Supply)'
                          : 'NO Shift (Movement Along Curve)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 block">
                    6. Profit-Maximizing Output (q*):
                  </label>
                  <div className="flex flex-col gap-1 text-xs">
                    {(['increase', 'decrease', 'unchanged'] as OutputEffect[]).map((eff) => (
                      <button
                        key={eff}
                        disabled={isSubmitted}
                        onClick={() => setSelectedOutputEffect(eff)}
                        className={`rounded-lg px-2.5 py-1.5 text-left font-bold transition-all border cursor-pointer ${
                          selectedOutputEffect === eff
                            ? isSubmitted
                              ? answerEvaluation?.isOutputCorrect
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-500'
                                : 'bg-rose-50 text-rose-900 border-rose-500'
                              : 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {eff === 'increase'
                          ? 'Optimal Output q* Increases'
                          : eff === 'decrease'
                          ? 'Optimal Output q* Decreases'
                          : 'q* Remains UNCHANGED'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                {!isSubmitted ? (
                  <button
                    disabled={!allQuestionsAnswered}
                    onClick={handleSubmit}
                    className={`w-full rounded-xl py-3 text-xs font-bold text-white shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      allQuestionsAnswered
                        ? 'bg-indigo-600 hover:bg-indigo-700'
                        : 'bg-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <span>Submit Curve Shift Diagnostics</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={handleNextScenario}
                    className="w-full rounded-xl py-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Next Randomized Scenario &rarr;</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Graph & Detailed Economic Mathematical Explanations */}
          <div className="lg:col-span-6 space-y-5">
            {/* The Curve Shift SVG Graph */}
            <AssessmentCurveGraph
              baselineParams={currentScenario.baselineParams}
              shockedParams={currentScenario.shockedParams}
              showRevealedCurves={isSubmitted}
              userMcAnswer={selectedMcShift}
              userAvcAnswer={selectedAvcShift}
              userAtcAnswer={selectedAtcShift}
              userSupplyAnswer={selectedSupplyShift}
            />

            {/* In-depth Pedagogical Mathematical Explanation Card (shown once submitted) */}
            {isSubmitted && (
              <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    <span className="font-bold text-slate-900 text-sm">
                      Microeconomic Calculus &amp; Analytical Derivation
                    </span>
                  </div>
                  <span className="rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                    Score: {answerEvaluation?.correctCount} / 6
                  </span>
                </div>

                <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                    <strong className="text-emerald-900 block font-bold">
                      1. Marginal Cost (MC) Derivation:
                    </strong>
                    <p>{currentScenario.explanation.mcReason}</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                    <strong className="text-amber-900 block font-bold">
                      2. Average Variable Cost (AVC) Derivation:
                    </strong>
                    <p>{currentScenario.explanation.avcReason}</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                    <strong className="text-indigo-900 block font-bold">
                      3. Average Total Cost (ATC) Derivation:
                    </strong>
                    <p>{currentScenario.explanation.atcReason}</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">
                      4. Supply &amp; Optimal Output (q*) Derivation:
                    </strong>
                    <p>{currentScenario.explanation.supplyReason}</p>
                    <p className="font-mono text-[11px] text-indigo-800 bg-white p-2 rounded border border-slate-200 mt-1">
                      {currentScenario.explanation.mathBreakdown}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3 text-emerald-950 font-semibold">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700 block mb-0.5">
                      Core Exam Takeaway:
                    </span>
                    {currentScenario.explanation.keyTakeaway}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <AssessmentReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        allAttempts={attemptHistory}
        examAttempts={examAttempts}
        bestStreak={stats.bestStreak}
        defaultScope={reportDefaultScope}
        onPracticeDeterminant={(det) => {
          setModeType('practice');
          handleFilterChange(det);
        }}
      />
    </div>
  );
};
