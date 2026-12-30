import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Award,
  RotateCcw,
  Sparkles,
  ChevronRight,
  HelpCircle,
  BarChart3,
  Building2,
} from 'lucide-react';
import { SCENARIOS } from '../data/scenariosData';
import { calculateFirmMetrics, calculateMarketEquilibrium } from '../utils/economicMath';
import { FirmGraph } from './FirmGraph';
import { MarketGraph } from './MarketGraph';
import { useAssignment } from '../context/AssignmentContext';

export const CampaignMode: React.FC = () => {
  const { state, updateCampaignProgress, openScoreSheet } = useAssignment();

  const [currentScenarioIndex, setCurrentScenarioIndex] = useState<number>(() =>
    Math.min(state.campaign.quartersCompleted, SCENARIOS.length)
  );
  const [selectedQ, setSelectedQ] = useState<number>(30);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<number | null>(null);
  const [isRoundSubmitted, setIsRoundSubmitted] = useState<boolean>(false);
  const [campaignScore, setCampaignScore] = useState<number>(() => state.campaign.score);
  const [campaignHistory, setCampaignHistory] = useState<
    {
      quarter: string;
      profitEarned: number;
      optimalProfit: number;
      efficiency: number;
      quizCorrect: boolean;
      points: number;
    }[]
  >(() => state.campaign.history);
  const [viewMode, setViewMode] = useState<'firm' | 'market'>('firm');

  const currentScenario = SCENARIOS[currentScenarioIndex];
  const isFinished = currentScenarioIndex >= SCENARIOS.length;
  const activeScenario = currentScenario ?? SCENARIOS[0];

  // Active scenario calculations
  const marketMetrics = useMemo(
    () => calculateMarketEquilibrium(activeScenario.targetParams),
    [activeScenario]
  );

  const firmMetrics = useMemo(
    () => calculateFirmMetrics(selectedQ, activeScenario.targetParams),
    [selectedQ, activeScenario]
  );

  // Initialize selectedQ close to baseline when switching rounds
  React.useEffect(() => {
    if (currentScenario) {
      const baseFirm = calculateFirmMetrics(35, currentScenario.initialParams);
      setSelectedQ(Math.max(5, Math.round(baseFirm.qOptimal * 0.9)));
      setSelectedQuizAnswer(null);
      setIsRoundSubmitted(false);
    }
  }, [currentScenarioIndex, currentScenario]);

  const handleSubmitRound = () => {
    if (isRoundSubmitted || !currentScenario || selectedQuizAnswer === null) {
      return;
    }
    const isQuizCorrect =
      currentScenario.challengeQuestion.options[selectedQuizAnswer]?.correct || false;

    // Output efficiency score: up to 70 pts based on closeness to optimal profit
    const actualProfit = firmMetrics.profit;
    const optProfit = firmMetrics.optimalProfit;
    const profitRatio =
      optProfit > 0
        ? Math.max(0, Math.min(1, actualProfit / optProfit))
        : Math.max(
            0,
            1 - Math.abs(actualProfit - optProfit) / Math.max(100, firmMetrics.fixedCostTotal)
          );
    const outputScore = Math.round(profitRatio * 70); // up to 70 pts
    const quizScore = isQuizCorrect ? 30 : 0; // 30 pts
    const roundTotal = outputScore + quizScore;

    const nextScore = campaignScore + roundTotal;
    const nextHistory = [
      ...campaignHistory,
      {
        quarter: currentScenario.quarter,
        profitEarned: actualProfit,
        optimalProfit: firmMetrics.optimalProfit,
        efficiency: Math.round(profitRatio * 100),
        quizCorrect: isQuizCorrect,
        points: roundTotal,
      },
    ];

    setCampaignScore(nextScore);
    setCampaignHistory(nextHistory);
    setIsRoundSubmitted(true);

    const maxScore = SCENARIOS.length * 100;
    updateCampaignProgress({
      completed: nextHistory.length >= SCENARIOS.length,
      quartersCompleted: nextHistory.length,
      totalQuarters: SCENARIOS.length,
      score: nextScore,
      maxScore,
      efficiencyPct: Math.round((nextScore / maxScore) * 100),
      history: nextHistory,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNextQuarter = () => {
    setCurrentScenarioIndex((prev) => prev + 1);
  };

  const handleRestartCampaign = () => {
    setCurrentScenarioIndex(0);
    setCampaignScore(0);
    setCampaignHistory([]);
    setSelectedQuizAnswer(null);
    setIsRoundSubmitted(false);
    updateCampaignProgress({
      completed: false,
      quartersCompleted: 0,
      totalQuarters: SCENARIOS.length,
      score: 0,
      maxScore: SCENARIOS.length * 100,
      efficiencyPct: 0,
      history: [],
      updatedAt: new Date().toISOString(),
    });
  };

  if (isFinished) {
    const totalPossible = SCENARIOS.length * 100;
    const scorePct = Math.round((campaignScore / totalPossible) * 100);

    let rankTitle = 'Apprentice Production Planner';
    if (scorePct >= 90) rankTitle = 'Chief Economist & VP of Global Operations';
    else if (scorePct >= 75) rankTitle = 'Senior Production Strategist';
    else if (scorePct >= 60) rankTitle = 'Supply Chain Manager';

    return (
      <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-center space-y-2">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Award className="h-8 w-8" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
            Output Setting Simulation Complete
          </span>
          <h2 className="text-2xl font-black text-slate-900">
            Output Setting Performance Debrief
          </h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            You successfully steered the firm&apos;s output decisions through all 6 non-price determinants of supply!
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Total Score</span>
            <p className="text-3xl font-black text-indigo-700">
              {campaignScore} / {totalPossible}
            </p>
            <span className="text-xs text-slate-500 font-medium">({scorePct}% Efficiency)</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Awarded Title</span>
            <p className="text-base font-bold text-slate-900 mt-1">{rankTitle}</p>
            <span className="text-xs text-emerald-600 font-semibold">Principles of Microeconomics Mastery</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Shocks Mastered</span>
            <p className="text-3xl font-black text-slate-900">{SCENARIOS.length} / {SCENARIOS.length}</p>
            <span className="text-xs text-slate-500">All 6 Determinants Tested</span>
          </div>
        </div>

        {/* History breakdown table */}
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 uppercase font-semibold">
              <tr>
                <th className="p-3">Quarter &amp; Shock</th>
                <th className="p-3">Profit Achieved</th>
                <th className="p-3">Max Possible</th>
                <th className="p-3">Concept Check</th>
                <th className="p-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaignHistory.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="p-3 font-semibold text-slate-800">{item.quarter}</td>
                  <td className="p-3 font-mono font-bold text-slate-900">
                    ${item.profitEarned.toFixed(0)}
                  </td>
                  <td className="p-3 font-mono text-slate-500">
                    ${item.optimalProfit.toFixed(0)}
                  </td>
                  <td className="p-3">
                    {item.quizCorrect ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Correct (+30)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-500">
                        <AlertTriangle className="h-3.5 w-3.5" /> Missed
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right font-mono font-bold text-indigo-700">
                    +{item.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={openScoreSheet}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
          >
            <span>Open Student Score Sheet</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            onClick={handleRestartCampaign}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Output Setting Simulation
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Campaign Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wide">
                Quarter {currentScenarioIndex + 1} of {SCENARIOS.length}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-xs font-medium text-slate-500">{currentScenario.quarter}</span>
            </div>
            <h2 className="text-lg font-black text-slate-900">{currentScenario.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xs text-slate-400">Executive Score</span>
            <p className="font-mono text-lg font-black text-indigo-700">{campaignScore} pts</p>
          </div>
        </div>
      </div>

      {/* Main Narrative & Economic Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Briefing & Decision Desk */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Quarterly Scenario Briefing
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                {currentScenario.subtitle}
              </h3>
            </div>

            <p className="text-sm leading-relaxed text-slate-700">{currentScenario.narrative}</p>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs text-indigo-950 space-y-1">
              <strong className="block font-bold text-indigo-900">
                Economic Theory &amp; Market Dynamics:
              </strong>
              <p>{currentScenario.economicBrief}</p>
            </div>

            <div className="rounded-lg bg-slate-50 p-2.5 text-xs border border-slate-100">
              <strong className="text-slate-700">Macro Shock Parameter Shift:</strong>
              <p className="text-slate-600 mt-0.5">{currentScenario.changeDescription}</p>
            </div>
          </div>

          {/* Decision Controller: Output Quantity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Managerial Decision
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Determine Company Output (q)
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-600">
                Prevailing Market Price P = ${marketMetrics.equilibriumPrice.toFixed(2)}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Selected Production:</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {selectedQ} units
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                step="1"
                disabled={isRoundSubmitted}
                value={selectedQ}
                onChange={(e) => setSelectedQ(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 disabled:opacity-50"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0 (Shutdown)</span>
                <span>45 units</span>
                <span>90 units (Max Capacity)</span>
              </div>
            </div>

            {/* Projected Financial Metrics */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-500">Marginal Cost:</span>
                <p className="font-mono font-bold text-slate-800">
                  ${firmMetrics.marginalCost.toFixed(2)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-500">Average Total Cost:</span>
                <p className="font-mono font-bold text-slate-800">
                  ${Number.isFinite(firmMetrics.averageTotalCost) ? firmMetrics.averageTotalCost.toFixed(2) : '0'}
                </p>
              </div>
              <div
                className={`rounded-lg p-2 border ${
                  firmMetrics.profit >= 0
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-900'
                }`}
              >
                <span className="font-medium">Projected Profit:</span>
                <p className="font-mono font-black">
                  {firmMetrics.profit >= 0 ? '+' : ''}${firmMetrics.profit.toFixed(0)}
                </p>
              </div>
            </div>

            {/* Conceptual Quiz Question */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <HelpCircle className="h-4 w-4 text-indigo-600" />
                <span>Concept Check (+30 Bonus Points):</span>
              </div>
              <p className="text-xs font-medium text-slate-700">
                {currentScenario.challengeQuestion.question}
              </p>

              <div className="space-y-2">
                {currentScenario.challengeQuestion.options.map((opt, optIdx) => {
                  const isSelected = selectedQuizAnswer === optIdx;
                  let btnStyle = 'border-slate-200 hover:bg-slate-50 text-slate-700';
                  if (isSelected) {
                    btnStyle = 'border-indigo-600 bg-indigo-50/70 text-indigo-950 font-medium';
                  }
                  if (isRoundSubmitted) {
                    if (opt.correct) {
                      btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                    } else if (isSelected && !opt.correct) {
                      btnStyle = 'border-rose-400 bg-rose-50 text-rose-950 line-through';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      disabled={isRoundSubmitted}
                      onClick={() => setSelectedQuizAnswer(optIdx)}
                      className={`w-full rounded-xl border p-2.5 text-left text-xs transition-all ${btnStyle}`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px]">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{opt.text}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submission Action */}
            {!isRoundSubmitted ? (
              <button
                disabled={selectedQuizAnswer === null}
                onClick={handleSubmitRound}
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
              >
                <span>Submit Quarterly Output Decision</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Quarterly Evaluation</span>
                  <span className="font-mono text-xs font-bold text-indigo-700">
                    Optimal q* = {firmMetrics.qOptimal} units (Max Profit: ${firmMetrics.optimalProfit.toFixed(0)})
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  {selectedQuizAnswer !== null &&
                    currentScenario.challengeQuestion.options[selectedQuizAnswer]?.explanation}
                </p>

                <div className="pt-2">
                  <button
                    onClick={handleNextQuarter}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 flex items-center justify-center gap-1.5"
                  >
                    <span>Proceed to Next Quarter</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Dynamic Economic Curve Visualization */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Interactive Economic Curves
            </span>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                onClick={() => setViewMode('firm')}
                className={`rounded-md px-3 py-1 transition-all ${
                  viewMode === 'firm' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Firm Cost View (MC, ATC, P)
              </button>
              <button
                onClick={() => setViewMode('market')}
                className={`rounded-md px-3 py-1 transition-all ${
                  viewMode === 'market' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Market Equilibrium (S, D)
              </button>
            </div>
          </div>

          {viewMode === 'firm' ? (
            <FirmGraph
              params={currentScenario.targetParams}
              metrics={firmMetrics}
              baselineParams={currentScenario.initialParams}
              chosenQ={selectedQ}
              onSelectQ={!isRoundSubmitted ? setSelectedQ : undefined}
              showBaseline={true}
            />
          ) : (
            <MarketGraph
              params={currentScenario.targetParams}
              marketMetrics={marketMetrics}
              baselineParams={currentScenario.initialParams}
              showBaseline={true}
            />
          )}

          {/* Key Learning Takeaways Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
            <strong className="block font-bold text-slate-900">
              Core Economic Takeaways for {currentScenario.quarter}:
            </strong>
            <ul className="space-y-1 text-slate-600">
              {currentScenario.learningOutcomes.map((outcome, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-indigo-600 font-bold">•</span>
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
