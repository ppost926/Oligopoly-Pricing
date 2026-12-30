import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import {
  ECONOMICS_QUIZ_BANK,
  QUIZ_TOPIC_LABELS,
  QuizDifficulty,
  QuizQuestion,
  QuizTopic,
} from '../data/quizBankData';
import { AppTabId } from './IntroPage';
import { useAssignment } from '../context/AssignmentContext';

interface QuizBankModuleProps {
  onNavigate?: (tab: Exclude<AppTabId, 'intro'>) => void;
}

type TopicFilter = 'all' | QuizTopic;
type DifficultyFilter = 'all' | QuizDifficulty;
type QuizMode = 'practice' | 'exam';

const STORAGE_KEY = 'micro_econ_quiz_bank_v1';

interface SavedQuizState {
  answers: Record<string, number>;
  flaggedIds: string[];
  bestScorePct: number | null;
}

function loadSavedState(): SavedQuizState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { answers: {}, flaggedIds: [], bestScorePct: null };
    const parsed = JSON.parse(raw) as Partial<SavedQuizState>;
    return {
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      flaggedIds: Array.isArray(parsed.flaggedIds) ? parsed.flaggedIds : [],
      bestScorePct: typeof parsed.bestScorePct === 'number' ? parsed.bestScorePct : null,
    };
  } catch {
    return { answers: {}, flaggedIds: [], bestScorePct: null };
  }
}

export const QuizBankModule: React.FC<QuizBankModuleProps> = ({ onNavigate }) => {
  const { state, updateQuizBankProgress, openScoreSheet } = useAssignment();
  const initialSaved = useMemo(() => loadSavedState(), []);

  const [topicFilter, setTopicFilter] = useState<TopicFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [quizMode, setQuizMode] = useState<QuizMode>('practice');
  const [missedOnly, setMissedOnly] = useState<boolean>(false);

  const [questionOrder, setQuestionOrder] = useState<string[]>(() =>
    ECONOMICS_QUIZ_BANK.map((q) => q.id)
  );
  const [answers, setAnswers] = useState<Record<string, number>>(initialSaved.answers);
  const [flaggedIds, setFlaggedIds] = useState<string[]>(initialSaved.flaggedIds);
  const [bestScorePct, setBestScorePct] = useState<number | null>(initialSaved.bestScorePct);

  const [examSubmitted, setExamSubmitted] = useState<boolean>(false);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);

  // Persist user progress in localStorage
  useEffect(() => {
    try {
      const payload: SavedQuizState = { answers, flaggedIds, bestScorePct };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [answers, flaggedIds, bestScorePct]);

  // Question lookup map
  const questionMap = useMemo(() => {
    const map = new Map<string, QuizQuestion>();
    for (const q of ECONOMICS_QUIZ_BANK) {
      map.set(q.id, q);
    }
    return map;
  }, []);

  // Filtered ordered questions
  const filteredQuestions = useMemo(() => {
    return questionOrder
      .map((id) => questionMap.get(id))
      .filter((q): q is QuizQuestion => Boolean(q))
      .filter((q) => (topicFilter === 'all' ? true : q.topic === topicFilter))
      .filter((q) => (difficultyFilter === 'all' ? true : q.difficulty === difficultyFilter))
      .filter((q) => {
        if (!missedOnly) return true;
        const chosen = answers[q.id];
        return chosen !== undefined && chosen !== q.correctIndex;
      });
  }, [questionOrder, questionMap, topicFilter, difficultyFilter, missedOnly, answers]);

  // Keep activeQuestionIdx valid when filters change
  useEffect(() => {
    if (activeQuestionIdx >= filteredQuestions.length) {
      setActiveQuestionIdx(Math.max(0, filteredQuestions.length - 1));
    }
  }, [filteredQuestions.length, activeQuestionIdx]);

  const currentQuestion = filteredQuestions[activeQuestionIdx] ?? null;

  // Overall & Filtered Stats
  const stats = useMemo(() => {
    const totalInView = filteredQuestions.length;
    let answeredInView = 0;
    let correctInView = 0;

    for (const q of filteredQuestions) {
      const chosen = answers[q.id];
      if (chosen !== undefined) {
        answeredInView += 1;
        if (chosen === q.correctIndex) {
          correctInView += 1;
        }
      }
    }

    const totalBankAnswered = Object.keys(answers).length;
    const totalBankCorrect = ECONOMICS_QUIZ_BANK.filter(
      (q) => answers[q.id] !== undefined && answers[q.id] === q.correctIndex
    ).length;
    const totalBankMissed = ECONOMICS_QUIZ_BANK.filter(
      (q) => answers[q.id] !== undefined && answers[q.id] !== q.correctIndex
    ).length;

    const accuracyInView =
      answeredInView > 0 ? Math.round((correctInView / answeredInView) * 100) : 0;

    const topicBreakdown = (Object.keys(QUIZ_TOPIC_LABELS) as QuizTopic[]).map((topic) => {
      const items = ECONOMICS_QUIZ_BANK.filter((q) => q.topic === topic);
      const answered = items.filter((q) => answers[q.id] !== undefined).length;
      const correct = items.filter((q) => answers[q.id] === q.correctIndex).length;
      return {
        topic,
        label: QUIZ_TOPIC_LABELS[topic],
        total: items.length,
        answered,
        correct,
        pct: answered > 0 ? Math.round((correct / answered) * 100) : 0,
      };
    });

    return {
      totalInView,
      answeredInView,
      correctInView,
      accuracyInView,
      totalBankAnswered,
      totalBankCorrect,
      totalBankMissed,
      topicBreakdown,
    };
  }, [filteredQuestions, answers]);

  // Update best score when full bank or exam check finishes
  useEffect(() => {
    if (stats.totalBankAnswered === ECONOMICS_QUIZ_BANK.length) {
      const pct = Math.round((stats.totalBankCorrect / ECONOMICS_QUIZ_BANK.length) * 100);
      setBestScorePct((prev) => (prev === null ? pct : Math.max(prev, pct)));
    }
  }, [stats.totalBankAnswered, stats.totalBankCorrect]);

  // Sync Quiz Bank progress to Canvas Assignment Score Sheet only when values actually change
  useEffect(() => {
    const bankAccuracyPct =
      stats.totalBankAnswered > 0
        ? Math.round((stats.totalBankCorrect / stats.totalBankAnswered) * 100)
        : 0;
    const isCompleted =
      stats.totalBankAnswered >= ECONOMICS_QUIZ_BANK.length &&
      (quizMode === 'practice' || examSubmitted);

    const prev = state.quizBank;
    const topicsUnchanged =
      prev.topicBreakdown.length === stats.topicBreakdown.length &&
      prev.topicBreakdown.every((t, i) => {
        const nextT = stats.topicBreakdown[i];
        return (
          t.topic === nextT.topic &&
          t.answered === nextT.answered &&
          t.correct === nextT.correct &&
          t.pct === nextT.pct
        );
      });

    if (
      prev.completed === isCompleted &&
      prev.answeredCount === stats.totalBankAnswered &&
      prev.correctCount === stats.totalBankCorrect &&
      prev.accuracyPct === bankAccuracyPct &&
      topicsUnchanged
    ) {
      return;
    }

    updateQuizBankProgress({
      completed: isCompleted,
      answeredCount: stats.totalBankAnswered,
      totalQuestions: ECONOMICS_QUIZ_BANK.length,
      correctCount: stats.totalBankCorrect,
      accuracyPct: bankAccuracyPct,
      topicBreakdown: stats.topicBreakdown,
      updatedAt: stats.totalBankAnswered > 0 ? new Date().toISOString() : null,
    });
  }, [
    stats.totalBankAnswered,
    stats.totalBankCorrect,
    stats.topicBreakdown,
    quizMode,
    examSubmitted,
    state.quizBank,
    updateQuizBankProgress,
  ]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (quizMode === 'practice' && answers[questionId] !== undefined) {
      return;
    }
    if (quizMode === 'exam' && examSubmitted) {
      return;
    }
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  };

  const handleToggleFlag = (questionId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId]
    );
  };

  const handleShuffle = () => {
    const next = [...questionOrder];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setQuestionOrder(next);
    setActiveQuestionIdx(0);
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setFlaggedIds([]);
    setExamSubmitted(false);
    setMissedOnly(false);
    setActiveQuestionIdx(0);
  };

  const handleSubmitExam = () => {
    setExamSubmitted(true);
    if (stats.totalInView > 0) {
      const examPct = Math.round((stats.correctInView / stats.totalInView) * 100);
      if (topicFilter === 'all' && difficultyFilter === 'all' && !missedOnly) {
        setBestScorePct((prev) => (prev === null ? examPct : Math.max(prev, examPct)));
      }
    }
  };

  const handleModeChange = (mode: QuizMode) => {
    setQuizMode(mode);
    setExamSubmitted(false);
  };

  const optionLetters = ['A', 'B', 'C', 'D'] as const;
  const isFeedbackVisible = (q: QuizQuestion) => {
    if (quizMode === 'practice') return answers[q.id] !== undefined;
    return examSubmitted;
  };

  return (
    <div className="space-y-6">
      {/* Module Header & Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-indigo-700">Economics Quiz Bank</span>
                <span aria-hidden="true">·</span>
                <span>Market Equilibria &amp; Supply Shifters</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{ECONOMICS_QUIZ_BANK.length} Questions</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Multiple-Choice Mastery Bank
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => handleModeChange('practice')}
                className={`rounded-md px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  quizMode === 'practice'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Practice Mode
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('exam')}
                className={`rounded-md px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  quizMode === 'exam'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exam Check
              </button>
            </div>

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Shuffle</span>
            </button>

            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Topic & Difficulty Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setTopicFilter('all');
                setMissedOnly(false);
                setActiveQuestionIdx(0);
              }}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                topicFilter === 'all' && !missedOnly
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Topics ({ECONOMICS_QUIZ_BANK.length})
            </button>

            {(Object.keys(QUIZ_TOPIC_LABELS) as QuizTopic[]).map((topic) => {
              const count = ECONOMICS_QUIZ_BANK.filter((q) => q.topic === topic).length;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setTopicFilter(topic);
                    setMissedOnly(false);
                    setActiveQuestionIdx(0);
                  }}
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    topicFilter === topic && !missedOnly
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {QUIZ_TOPIC_LABELS[topic]} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label htmlFor="quiz-difficulty-filter" className="font-medium text-slate-600">
              Difficulty:
            </label>
            <select
              id="quiz-difficulty-filter"
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value as DifficultyFilter);
                setActiveQuestionIdx(0);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="all">All Levels</option>
              <option value="Foundational">Foundational</option>
              <option value="Applied">Applied</option>
              <option value="Challenge">Challenge</option>
            </select>

            {stats.totalBankMissed > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMissedOnly((prev) => !prev);
                  setActiveQuestionIdx(0);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  missedOnly
                    ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {missedOnly
                  ? 'Showing Missed Only'
                  : `Review Missed (${stats.totalBankMissed})`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Stage: Active Multiple-Choice Card */}
        <div className="lg:col-span-8 space-y-4">
          {currentQuestion ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              {/* Unboxed Question Metadata & Flag Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    Question {activeQuestionIdx + 1} of {filteredQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-indigo-700">
                    {currentQuestion.topicLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.difficulty}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleFlag(currentQuestion.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    flaggedIds.includes(currentQuestion.id)
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>
                    {flaggedIds.includes(currentQuestion.id) ? 'Flagged' : 'Flag for Review'}
                  </span>
                </button>
              </div>

              {/* Prompt & Optional Formula Reference */}
              <div className="space-y-3">
                <h3 className="text-base sm:text-lg font-semibold leading-relaxed text-slate-900">
                  {currentQuestion.prompt}
                </h3>

                {currentQuestion.contextFormula && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-800">
                    {currentQuestion.contextFormula}
                  </div>
                )}
              </div>

              {/* A / B / C / D Answer Options */}
              <div className="space-y-2.5">
                {currentQuestion.options.map((optText, idx) => {
                  const chosenIdx = answers[currentQuestion.id];
                  const isSelected = chosenIdx === idx;
                  const reveal = isFeedbackVisible(currentQuestion);
                  const isCorrectOpt = idx === currentQuestion.correctIndex;

                  let buttonClasses =
                    'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50';
                  let letterClasses = 'border-slate-300 bg-slate-50 text-slate-700';

                  if (reveal) {
                    if (isCorrectOpt) {
                      buttonClasses = 'border-emerald-300 bg-emerald-50/70 text-emerald-950';
                      letterClasses = 'border-emerald-500 bg-emerald-600 text-white';
                    } else if (isSelected) {
                      buttonClasses = 'border-rose-300 bg-rose-50/70 text-rose-950';
                      letterClasses = 'border-rose-500 bg-rose-600 text-white';
                    } else {
                      buttonClasses = 'border-slate-200 bg-slate-50/50 text-slate-500';
                    }
                  } else if (isSelected) {
                    buttonClasses = 'border-indigo-500 bg-indigo-50/60 text-indigo-950';
                    letterClasses = 'border-indigo-600 bg-indigo-600 text-white';
                  }

                  const isLocked =
                    (quizMode === 'practice' && chosenIdx !== undefined) ||
                    (quizMode === 'exam' && examSubmitted);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLocked}
                      onClick={() => handleSelectOption(currentQuestion.id, idx)}
                      className={`w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${buttonClasses} ${
                        isLocked ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${letterClasses}`}
                        >
                          {optionLetters[idx]}
                        </span>
                        <span className="leading-snug font-medium">{optText}</span>
                      </div>

                      {reveal && isCorrectOpt && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Correct</span>
                        </span>
                      )}

                      {reveal && isSelected && !isCorrectOpt && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 whitespace-nowrap shrink-0">
                          <XCircle className="h-4 w-4" />
                          <span>Your Choice</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Economic Rationale Card (Shown when revealed) */}
              {isFeedbackVisible(currentQuestion) && (
                <div
                  className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                    answers[currentQuestion.id] === currentQuestion.correctIndex
                      ? 'border-emerald-200 bg-emerald-50/50 text-slate-800'
                      : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      Economic Explanation &amp; Key Rule
                    </span>
                    <span className="font-mono font-semibold text-indigo-700">
                      {currentQuestion.keyRule}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
                    {currentQuestion.explanation}
                  </p>

                  {onNavigate && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onNavigate(currentQuestion.relatedTab)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                      >
                        <span>{currentQuestion.relatedTabLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Bottom Navigation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={activeQuestionIdx === 0}
                  onClick={() => setActiveQuestionIdx((prev) => Math.max(0, prev - 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-2">
                  {quizMode === 'exam' && !examSubmitted && (
                    <button
                      type="button"
                      onClick={handleSubmitExam}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>
                        Grade Exam ({stats.answeredInView}/{stats.totalInView})
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={activeQuestionIdx >= filteredQuestions.length - 1}
                    onClick={() =>
                      setActiveQuestionIdx((prev) =>
                        Math.min(filteredQuestions.length - 1, prev + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                No Questions Match Current Filters
              </h3>
              <p className="text-xs text-slate-600">
                Adjust the topic, difficulty, or missed-question filter to load matching practice items.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTopicFilter('all');
                  setDifficultyFilter('all');
                  setMissedOnly(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <span>Show All Questions</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Sidebar: Scoreboard, Topic Mastery & Question Navigator */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Performance Metrics */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Quiz Mastery Summary</h3>
              {bestScorePct !== null && (
                <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                  Best Full Score: {bestScorePct}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 block">Answered</span>
                <span className="font-mono text-base font-bold tabular-nums text-slate-900">
                  {stats.answeredInView}/{stats.totalInView}
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 block">Correct</span>
                <span className="font-mono text-base font-bold tabular-nums text-emerald-700">
                  {quizMode === 'exam' && !examSubmitted ? '—' : stats.correctInView}
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-[11px] text-slate-500 block">Accuracy</span>
                <span className="font-mono text-base font-bold tabular-nums text-indigo-700">
                  {quizMode === 'exam' && !examSubmitted ? '—' : `${stats.accuracyInView}%`}
                </span>
              </div>
            </div>

            {/* Topic Breakdown */}
            <div className="space-y-2.5 pt-1">
              <span className="text-xs font-semibold text-slate-700 block">
                Performance by Topic
              </span>
              {stats.topicBreakdown.map((item) => {
                const showNumbers = quizMode === 'practice' || examSubmitted;
                const fillPct = showNumbers ? (item.correct / item.total) * 100 : (item.answered / item.total) * 100;
                return (
                  <div key={item.topic} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium">{item.label}</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {showNumbers
                          ? `${item.correct}/${item.total} (${item.answered > 0 ? `${item.pct}%` : '0%'})`
                          : `${item.answered}/${item.total} done`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <svg
                        viewBox="0 0 100 6"
                        preserveAspectRatio="none"
                        className="block h-full w-full"
                        aria-hidden="true"
                      >
                        <rect
                          x={0}
                          y={0}
                          width={Math.min(100, Math.max(0, fillPct))}
                          height={6}
                          className={showNumbers ? 'fill-emerald-600' : 'fill-indigo-600'}
                        />
                      </svg>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={openScoreSheet}
                className="w-full rounded-lg bg-slate-900 py-2 px-3 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                View Student Score Sheet
              </button>
            </div>
          </div>

          {/* Interactive Question Grid */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Question Navigator</h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {flaggedIds.length} flagged
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {filteredQuestions.map((q, idx) => {
                const chosen = answers[q.id];
                const isAnswered = chosen !== undefined;
                const reveal = isFeedbackVisible(q);
                const isCorrect = isAnswered && chosen === q.correctIndex;
                const isCurrent = idx === activeQuestionIdx;
                const isFlagged = flaggedIds.includes(q.id);

                let tileStyle = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                if (reveal && isAnswered) {
                  tileStyle = isCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-bold'
                    : 'border-rose-300 bg-rose-50 text-rose-900 font-bold';
                } else if (isAnswered) {
                  tileStyle = 'border-indigo-300 bg-indigo-50 text-indigo-900 font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setActiveQuestionIdx(idx)}
                    title={`Question ${idx + 1}: ${q.topicLabel}`}
                    className={`relative h-9 rounded-lg border font-mono text-xs tabular-nums transition-colors cursor-pointer ${tileStyle} ${
                      isCurrent ? 'ring-2 ring-slate-900' : ''
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span
                        aria-label="Flagged"
                        className="absolute top-0.5 right-1 text-[9px] font-bold text-amber-600"
                      >
                        ★
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
              <span>Green: Correct</span>
              <span aria-hidden="true">·</span>
              <span>Red: Missed</span>
              <span aria-hidden="true">·</span>
              <span>★: Flagged</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
