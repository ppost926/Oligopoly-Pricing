import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Zap,
  TrendingUp,
  Award,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { DRILL_QUESTIONS } from '../data/scenariosData';
import { SupplyDeterminant } from '../types/economics';
import { useAssignment } from '../context/AssignmentContext';

export const DrillChallenge: React.FC = () => {
  const { state, updateDrillProgress, openScoreSheet } = useAssignment();

  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    Math.min(state.drill.questionsAnswered, DRILL_QUESTIONS.length)
  );
  const [score, setScore] = useState<number>(() => state.drill.points);
  const [streak, setStreak] = useState<number>(0);
  const [highestStreak, setHighestStreak] = useState<number>(() => state.drill.bestStreak);

  // User's selections for current card:
  const [selectedDeterminant, setSelectedDeterminant] = useState<string | null>(null);
  const [selectedShift, setSelectedShift] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [history, setHistory] = useState<
    {
      questionId: string;
      isCorrect: boolean;
      points: number;
    }[]
  >(() => state.drill.history);

  const currentQ = DRILL_QUESTIONS[currentIndex];
  const isFinished = currentIndex >= DRILL_QUESTIONS.length;

  const determinantsOptions: { id: SupplyDeterminant | 'price_change'; label: string }[] = [
    { id: 'resource_costs', label: '1. Resource Costs (Input Prices)' },
    { id: 'technology', label: '2. Changes in Technology' },
    { id: 'taxes_subsidies', label: '3. Taxes and Subsidies' },
    { id: 'expectations', label: '4. Seller Expectations' },
    { id: 'competitors', label: '5. Number of Competitors' },
    { id: 'price_of_other_goods', label: '6. Prices of Other Goods (Substitutes in Production)' },
    { id: 'price_change', label: 'Product Own-Price (Movement Along)' },
  ];

  const shiftOptions: { id: string; label: string }[] = [
    { id: 'shifts_left', label: 'Supply Shifts LEFT (Decrease)' },
    { id: 'shifts_right', label: 'Supply Shifts RIGHT (Increase)' },
    { id: 'movement_along', label: 'No Shift (Movement Along / Invariant)' },
  ];

  const handleVerify = () => {
    if (isAnswered || !currentQ || !selectedDeterminant || !selectedShift) return;

    const isDetCorrect = selectedDeterminant === currentQ.determinant;
    const isShiftCorrect = selectedShift === currentQ.shiftDirection;
    const allCorrect = isDetCorrect && isShiftCorrect;

    let points = 0;
    let nextStreak = 0;
    let nextBestStreak = highestStreak;
    if (allCorrect) {
      nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > highestStreak) {
        nextBestStreak = nextStreak;
        setHighestStreak(nextBestStreak);
      }
      points = 100 + (nextStreak > 1 ? (nextStreak - 1) * 20 : 0);
    } else {
      setStreak(0);
      if (isDetCorrect || isShiftCorrect) {
        points = 40; // partial credit
      }
    }

    const nextScore = score + points;
    setScore(nextScore);

    const nextHistory = [
      ...history,
      {
        questionId: currentQ.id,
        isCorrect: allCorrect,
        points,
      },
    ];
    setHistory(nextHistory);
    setIsAnswered(true);

    const correctCount = nextHistory.filter((h) => h.isCorrect).length;
    const accuracyPct = Math.round((correctCount / DRILL_QUESTIONS.length) * 100);
    updateDrillProgress({
      completed: nextHistory.length >= DRILL_QUESTIONS.length,
      questionsAnswered: nextHistory.length,
      totalQuestions: DRILL_QUESTIONS.length,
      correctCount,
      points: nextScore,
      bestStreak: nextBestStreak,
      accuracyPct,
      history: nextHistory,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNext = () => {
    setSelectedDeterminant(null);
    setSelectedShift(null);
    setIsAnswered(false);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setHighestStreak(0);
    setSelectedDeterminant(null);
    setSelectedShift(null);
    setIsAnswered(false);
    setHistory([]);
    updateDrillProgress({
      completed: false,
      questionsAnswered: 0,
      totalQuestions: DRILL_QUESTIONS.length,
      correctCount: 0,
      points: 0,
      bestStreak: 0,
      accuracyPct: 0,
      history: [],
      updatedAt: new Date().toISOString(),
    });
  };

  if (isFinished) {
    const totalCorrect = history.filter((h) => h.isCorrect).length;
    const accuracy = Math.round((totalCorrect / DRILL_QUESTIONS.length) * 100);

    return (
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
          <Award className="h-8 w-8" />
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
          Speed Drill Complete
        </span>
        <h2 className="text-2xl font-black text-slate-900">
          Ceteris Paribus Mastery Report
        </h2>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Final Score</span>
            <p className="text-2xl font-black text-indigo-700">{score} pts</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Accuracy</span>
            <p className="text-2xl font-black text-emerald-700">{accuracy}%</p>
            <span className="text-[11px] text-slate-400">
              {totalCorrect}/{DRILL_QUESTIONS.length} Perfect
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Best Streak</span>
            <p className="text-2xl font-black text-amber-600">{highestStreak} in a row</p>
          </div>
        </div>

        <p className="text-xs text-slate-600">
          You have demonstrated solid Principles of Microeconomics comprehension distinguishing between shifts of the supply curve and movements along the curve.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={openScoreSheet}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
          >
            <span>Open Student Score Sheet</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            onClick={handleRestart}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Drill
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Top Drill Status */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Speed Exam Practice · Question {currentIndex + 1} of {DRILL_QUESTIONS.length}
          </span>
          <h3 className="text-lg font-black text-slate-900">
            Ceteris Paribus Supply Shifter Challenge
          </h3>
        </div>

        <div className="flex items-center gap-4">
          {streak > 1 && (
            <div className="flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-700">
              <Zap className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{streak}x Streak!</span>
            </div>
          )}
          <div className="text-right">
            <span className="text-[11px] text-slate-400">Score</span>
            <p className="font-mono text-base font-black text-indigo-700">{score} pts</p>
          </div>
        </div>
      </div>

      {/* Scenario Headline Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 uppercase tracking-wide">
          Industry Headline
        </span>
        <h4 className="text-lg font-bold text-slate-900 leading-snug">
          &ldquo;{currentQ.headline}&rdquo;
        </h4>
        <p className="text-sm text-slate-600 bg-slate-50/60 p-3 rounded-xl border border-slate-100">
          {currentQ.scenario}
        </p>

        {/* Question 1: Which Determinant? */}
        <div className="pt-4 space-y-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-800">
            Step 1: Which economic determinant is responsible for this market event?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {determinantsOptions.map((opt) => {
              const isSelected = selectedDeterminant === opt.id;
              let style = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
              if (isSelected) {
                style = 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-bold';
              }
              if (isAnswered) {
                if (opt.id === currentQ.determinant) {
                  style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                } else if (isSelected && opt.id !== currentQ.determinant) {
                  style = 'border-rose-400 bg-rose-50 text-rose-950 line-through';
                }
              }

              return (
                <button
                  key={opt.id}
                  disabled={isAnswered}
                  onClick={() => setSelectedDeterminant(opt.id)}
                  className={`rounded-xl border p-2.5 text-left text-xs transition-all ${style}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question 2: Curve Shift Direction? */}
        <div className="pt-3 space-y-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-800">
            Step 2: How does the Supply curve shift (or does it move along)?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {shiftOptions.map((opt) => {
              const isSelected = selectedShift === opt.id;
              let style = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
              if (isSelected) {
                style = 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-bold';
              }
              if (isAnswered) {
                if (opt.id === currentQ.shiftDirection) {
                  style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                } else if (isSelected && opt.id !== currentQ.shiftDirection) {
                  style = 'border-rose-400 bg-rose-50 text-rose-950 line-through';
                }
              }

              return (
                <button
                  key={opt.id}
                  disabled={isAnswered}
                  onClick={() => setSelectedShift(opt.id)}
                  className={`rounded-xl border p-2.5 text-left text-xs transition-all ${style}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Verify Action / Feedback */}
        <div className="pt-4">
          {!isAnswered ? (
            <button
              disabled={!selectedDeterminant || !selectedShift}
              onClick={handleVerify}
              className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
            >
              <Sparkles className="h-4 w-4" />
              <span>Verify Economic Prediction</span>
            </button>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2">
                {selectedDeterminant === currentQ.determinant &&
                selectedShift === currentQ.shiftDirection ? (
                  <span className="flex items-center gap-1 text-xs font-black text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Perfect Economic Deduction!
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-black text-rose-600">
                    <XCircle className="h-4 w-4" /> Review the Theoretical Rationale:
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-slate-700">
                {currentQ.explanation}
              </p>

              <button
                onClick={handleNext}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 flex items-center justify-center gap-1.5"
              >
                <span>Next Scenario</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
