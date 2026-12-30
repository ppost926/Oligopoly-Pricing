import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Hammer,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ArrowRight,
  DollarSign,
  ChevronRight,
  Calendar,
  Layers,
  LineChart,
  ShieldAlert,
} from 'lucide-react';
import { ResourcePeriod, SimulationParams } from '../types/economics';
import { DEFAULT_PARAMS, calculateFirmMetrics, calculateMarketEquilibrium } from '../utils/economicMath';
import { FirmGraph } from './FirmGraph';
import { ResourceCostCalculator } from './ResourceCostCalculator';
import { ResourcePriceShockCalculator } from './ResourcePriceShockCalculator';

const RESOURCE_TIMELINE: ResourcePeriod[] = [
  {
    quarter: 'Year 1 · Q1',
    title: 'Union Wage Renegotiation',
    description:
      'A new 3-year collective bargaining contract raises plant manufacturing wages from $22/hr to $34/hr. Material and energy costs remain steady.',
    eventHint:
      'Next quarter hint: Global mining reports warn of upcoming export curbs on critical raw materials.',
    wageRate: 34,
    materialCost: 14,
    energyCost: 4,
  },
  {
    quarter: 'Year 1 · Q2',
    title: 'Lithium & Silicon Scarcity Spike',
    description:
      'Refining bottlenecks trigger a severe shortage. Raw material spot prices surge from $14 to $32/unit while wages hold at $34/hr.',
    eventHint:
      'Next quarter hint: A new regional hydroelectric grid is coming online, expected to slash industrial power tariffs.',
    wageRate: 34,
    materialCost: 32,
    energyCost: 5,
  },
  {
    quarter: 'Year 1 · Q3',
    title: 'Renewable Power Tariff Relief',
    description:
      'Abundant clean hydropower drops industrial electricity rates to $2/unit, partially offsetting ongoing elevated material prices ($30/unit).',
    eventHint:
      'Next quarter hint: Two massive offshore lithium brine fields are opening ahead of schedule.',
    wageRate: 34,
    materialCost: 30,
    energyCost: 2,
  },
  {
    quarter: 'Year 1 · Q4',
    title: 'Material Supply Chain Thaw',
    description:
      'Global supply chain congestion clears. Raw material costs plunge back down from $30 to $16/unit, restoring favorable production margins.',
    eventHint:
      'Next quarter hint: Regional manufacturing labor markets are tightening; headhunters report rising bonus demands.',
    wageRate: 34,
    materialCost: 16,
    energyCost: 3,
  },
  {
    quarter: 'Year 2 · Q1',
    title: 'Specialized Technician Shortage',
    description:
      'A regional talent war drives hourly wages to an all-time high of $42/hr, while component costs remain balanced at $18/unit.',
    eventHint:
      'Next quarter hint: Macroeconomic forecasts predict sudden geopolitical sanctions may spike industrial gas and power rates.',
    wageRate: 42,
    materialCost: 18,
    energyCost: 4,
  },
  {
    quarter: 'Year 2 · Q2',
    title: 'Geopolitical Energy Crisis',
    description:
      'Fuel import embargoes send industrial electricity and heating costs spiking to $12/unit. High energy combined with $40/hr wages squeezes the variable cost floor.',
    eventHint:
      'Next quarter hint: Commodity traders anticipate an inventory flood of generic materials next quarter.',
    wageRate: 40,
    materialCost: 22,
    energyCost: 12,
  },
  {
    quarter: 'Year 2 · Q3',
    title: 'Raw Material Deflation Glut',
    description:
      'A surge in global mining output crashes material prices to a bargain $10/unit, while energy normalizes to $5/unit. Production cost structures drop significantly.',
    eventHint:
      'Next quarter hint: Long-term equilibrium expected as labor and materials stabilize.',
    wageRate: 38,
    materialCost: 10,
    energyCost: 5,
  },
  {
    quarter: 'Year 2 · Q4',
    title: 'Factor Price Stabilization & Long-Run Balance',
    description:
      'Factor markets settle: wages balance at $32/hr, materials at $15/unit, and energy at $4/unit. Your firm evaluates long-run capacity decisions.',
    eventHint:
      'Simulation cycle concluded. Review your cumulative managerial performance across volatile resource cycles!',
    wageRate: 32,
    materialCost: 15,
    energyCost: 4,
  },
];

interface ResourceTimelineModuleProps {
  initialView?: 'timeline' | 'shock_calculator';
}

export const ResourceTimelineModule: React.FC<ResourceTimelineModuleProps> = ({
  initialView = 'timeline',
}) => {
  const [activeView, setActiveView] = useState<'timeline' | 'shock_calculator'>(initialView);
  const [currentPeriodIdx, setCurrentPeriodIdx] = useState<number>(0);
  const [chosenQ, setChosenQ] = useState<number>(32);
  const [quarterlyHistory, setQuarterlyHistory] = useState<
    {
      quarter: string;
      title: string;
      wageRate: number;
      materialCost: number;
      energyCost: number;
      chosenQ: number;
      optimalQ: number;
      profit: number;
      optimalProfit: number;
      marketPrice: number;
      atc: number;
      mc: number;
      accuracy: number;
    }[]
  >([]);
  const [isDecisionSubmitted, setIsDecisionSubmitted] = useState<boolean>(false);

  const activePeriod = RESOURCE_TIMELINE[currentPeriodIdx];
  const isCompleted = currentPeriodIdx >= RESOURCE_TIMELINE.length;

  // Build current parameters for this period
  const currentParams: SimulationParams = useMemo(() => {
    if (!activePeriod) return DEFAULT_PARAMS;
    return {
      ...DEFAULT_PARAMS,
      wageRate: activePeriod.wageRate,
      materialCost: activePeriod.materialCost,
      energyCost: activePeriod.energyCost,
    };
  }, [activePeriod]);

  // Baseline parameters from the previous period (to show shift)
  const baselineParams: SimulationParams = useMemo(() => {
    if (currentPeriodIdx === 0) {
      return DEFAULT_PARAMS;
    }
    const prev = RESOURCE_TIMELINE[currentPeriodIdx - 1];
    return {
      ...DEFAULT_PARAMS,
      wageRate: prev.wageRate,
      materialCost: prev.materialCost,
      energyCost: prev.energyCost,
    };
  }, [currentPeriodIdx]);

  const marketMetrics = useMemo(() => calculateMarketEquilibrium(currentParams), [currentParams]);
  const firmMetrics = useMemo(
    () => calculateFirmMetrics(chosenQ, currentParams),
    [chosenQ, currentParams]
  );

  // Set default output to previous quarter's baseline so student must re-optimize for new costs
  React.useEffect(() => {
    if (activePeriod) {
      const prevFirm = calculateFirmMetrics(35, baselineParams);
      const startingQ =
        currentPeriodIdx === 0
          ? Math.max(5, Math.round(prevFirm.qOptimal * 0.85))
          : Math.round(prevFirm.qOptimal);
      setChosenQ(startingQ);
      setIsDecisionSubmitted(false);
    }
  }, [currentPeriodIdx, activePeriod, baselineParams]);

  const handleLockInQuarter = () => {
    if (isDecisionSubmitted || !activePeriod) return;
    const optProfit = firmMetrics.optimalProfit;
    const profitRatio =
      optProfit > 0
        ? Math.max(0, Math.min(1, firmMetrics.profit / optProfit))
        : Math.max(
            0,
            1 - Math.abs(firmMetrics.profit - optProfit) / Math.max(100, firmMetrics.fixedCostTotal)
          );
    const accuracy = Math.round(profitRatio * 100);

    setQuarterlyHistory((prev) => [
      ...prev,
      {
        quarter: activePeriod.quarter,
        title: activePeriod.title,
        wageRate: activePeriod.wageRate,
        materialCost: activePeriod.materialCost,
        energyCost: activePeriod.energyCost,
        chosenQ,
        optimalQ: firmMetrics.qOptimal,
        profit: firmMetrics.profit,
        optimalProfit: firmMetrics.optimalProfit,
        marketPrice: marketMetrics.equilibriumPrice,
        atc: firmMetrics.averageTotalCost,
        mc: firmMetrics.marginalCost,
        accuracy,
      },
    ]);
    setIsDecisionSubmitted(true);
  };

  const handleNextQuarter = () => {
    setCurrentPeriodIdx((prev) => prev + 1);
  };

  const handleRestart = () => {
    setCurrentPeriodIdx(0);
    setQuarterlyHistory([]);
    setIsDecisionSubmitted(false);
  };

  if (isCompleted) {
    const totalProfit = quarterlyHistory.reduce((acc, q) => acc + q.profit, 0);
    const avgAccuracy =
      quarterlyHistory.length > 0
        ? Math.round(
            quarterlyHistory.reduce((acc, q) => acc + q.accuracy, 0) / quarterlyHistory.length
          )
        : 0;
    const totalMaxProfit = quarterlyHistory.reduce((acc, q) => acc + q.optimalProfit, 0);

    return (
      <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-center space-y-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <LineChart className="h-7 w-7" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Resource Cost Volatility Simulation Complete
          </span>
          <h2 className="text-2xl font-black text-slate-900">
            Managerial Cost Adaptation Debrief
          </h2>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            You navigated 8 quarters of real-world labor, raw material, and energy fluctuations, continuously updating your firm&apos;s output to maximize profits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Cumulative Operating Profit</span>
            <p className="text-2xl font-black text-emerald-700">
              ${totalProfit.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
            <span className="text-xs text-slate-400">
              Max Possible: ${totalMaxProfit.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Profit Maximization Accuracy</span>
            <p className="text-2xl font-black text-indigo-700">{avgAccuracy}%</p>
            <span className="text-xs text-emerald-600 font-semibold">MR = MC Consistency</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs text-slate-500">Quarters Mastered</span>
            <p className="text-2xl font-black text-slate-900">{quarterlyHistory.length} / 8</p>
            <span className="text-xs text-slate-500">All Shocks Optimized</span>
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 uppercase font-semibold">
              <tr>
                <th className="p-3">Period</th>
                <th className="p-3">Wage / Material / Energy</th>
                <th className="p-3">Your Output (q)</th>
                <th className="p-3">Optimal (q*)</th>
                <th className="p-3">Profit Achieved</th>
                <th className="p-3 text-right">Efficiency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quarterlyHistory.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="p-3 font-semibold text-slate-800">
                    <div>{row.quarter}</div>
                    <span className="text-[10px] text-slate-400 font-normal">{row.title}</span>
                  </td>
                  <td className="p-3 font-mono text-slate-600">
                    ${row.wageRate}/hr · ${row.materialCost}/u · ${row.energyCost}/u
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-900">{row.chosenQ} u</td>
                  <td className="p-3 font-mono text-emerald-700 font-bold">{row.optimalQ} u</td>
                  <td className="p-3 font-mono font-bold text-slate-900">
                    ${row.profit.toFixed(0)}
                  </td>
                  <td className="p-3 text-right font-mono font-bold text-indigo-700">
                    {row.accuracy}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-center pt-2">
          <button
            onClick={handleRestart}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Resource Cost Timeline
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Hammer className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Resource Costs &amp; Supply Chain Shocks
              </span>
              {activeView === 'timeline' && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs font-medium text-slate-500">
                    Quarter {currentPeriodIdx + 1} of {RESOURCE_TIMELINE.length}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg font-black text-slate-900">
              {activeView === 'shock_calculator'
                ? 'Supply Chain Resource Price Shock Simulator'
                : `${activePeriod.quarter}: ${activePeriod.title}`}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sub-module switcher */}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold gap-0.5">
            <button
              type="button"
              onClick={() => setActiveView('timeline')}
              className={`rounded-lg px-3 py-1.5 transition-all whitespace-nowrap cursor-pointer ${
                activeView === 'timeline'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              8-Quarter Cost Timeline
            </button>
            <button
              type="button"
              onClick={() => setActiveView('shock_calculator')}
              className={`rounded-lg px-3 py-1.5 transition-all whitespace-nowrap cursor-pointer ${
                activeView === 'shock_calculator'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Supply Chain Shock Calculator
            </button>
          </div>

          {/* Timeline Step Indicators */}
          {activeView === 'timeline' && (
            <div className="hidden sm:flex items-center gap-1">
              {RESOURCE_TIMELINE.map((step, idx) => (
                <div
                  key={idx}
                  className={`h-2 rounded-full transition-all ${
                    idx === currentPeriodIdx
                      ? 'w-6 bg-amber-600'
                      : idx < currentPeriodIdx
                      ? 'w-2 bg-emerald-500'
                      : 'w-2 bg-slate-200'
                  }`}
                  title={step.quarter}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {activeView === 'shock_calculator' ? (
        <ResourcePriceShockCalculator initialParams={currentParams} />
      ) : (
        <>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Cost Fluctuation Event & Output Decision */}
        <div className="lg:col-span-5 space-y-4">
          {/* Factor Price Dashboard */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Current Factor Price Influx
              </span>
              <span className="text-xs font-bold text-indigo-700">
                Shifting MC, AVC, and ATC
              </span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{activePeriod.description}</p>

            {/* Current Resource Cards */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500 block text-[11px]">Labor Wages (w)</span>
                <span className="font-mono text-base font-black text-slate-900">
                  ${activePeriod.wageRate}/hr
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  prev: ${baselineParams.wageRate}/hr
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500 block text-[11px]">Raw Materials (m)</span>
                <span className="font-mono text-base font-black text-slate-900">
                  ${activePeriod.materialCost}/u
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  prev: ${baselineParams.materialCost}/u
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500 block text-[11px]">Energy / Power (e)</span>
                <span className="font-mono text-base font-black text-slate-900">
                  ${activePeriod.energyCost}/u
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  prev: ${baselineParams.energyCost}/u
                </span>
              </div>
            </div>

            {/* Forward-Looking Intelligence Hint */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-950 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <Calendar className="h-3.5 w-3.5" />
                <span>Market Intelligence Hint:</span>
              </div>
              <p className="text-[11px] leading-relaxed">{activePeriod.eventHint}</p>
            </div>
          </div>

          {/* Decision Controller: Output Quantity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quarterly Production Decision
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Set Your Output (q) Under Updated Costs
                </h3>
              </div>
              <button
                disabled={isDecisionSubmitted}
                onClick={() => setChosenQ(firmMetrics.qOptimal)}
                className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Auto-Align MR = MC
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Selected Output:</span>
                <span className="font-mono text-base font-black text-indigo-700">
                  {chosenQ} units
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                step="1"
                disabled={isDecisionSubmitted}
                value={chosenQ}
                onChange={(e) => setChosenQ(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 disabled:opacity-50"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0 (Shutdown)</span>
                <span>Optimal q* = {firmMetrics.qOptimal} units</span>
                <span>90 units</span>
              </div>
            </div>

            {/* P&L Readout */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500 block">Marginal Cost at q:</span>
                <span className="font-mono text-sm font-bold text-slate-900">
                  ${firmMetrics.marginalCost.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Market P = ${firmMetrics.marketPrice.toFixed(2)}
                </span>
              </div>

              <div
                className={`rounded-lg p-2.5 border ${
                  firmMetrics.profit >= 0
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50/70 border-rose-200 text-rose-950'
                }`}
              >
                <span className="block font-medium">Quarterly Operating Profit:</span>
                <span className="font-mono text-sm font-black">
                  {firmMetrics.profit >= 0 ? '+' : ''}${firmMetrics.profit.toFixed(0)}
                </span>
                <span className="text-[10px] block opacity-75">
                  Max Opt: ${firmMetrics.optimalProfit.toFixed(0)}
                </span>
              </div>
            </div>

            {/* Submit / Proceed */}
            {!isDecisionSubmitted ? (
              <button
                onClick={handleLockInQuarter}
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5"
              >
                <span>Lock In Quarterly Output ({chosenQ} units)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span>Quarter Results Recorded!</span>
                  <span className="text-indigo-700">
                    Optimal: {firmMetrics.qOptimal} units
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {Math.abs(chosenQ - firmMetrics.qOptimal) <= 2
                    ? 'Outstanding! You set output almost exactly where MR = MC, capturing maximum possible profit under the new resource cost structure.'
                    : chosenQ < firmMetrics.qOptimal
                    ? 'Underproduction: MR exceeded MC for additional units. Producing more would have added to total profit.'
                    : 'Overproduction: MC exceeded MR on the last units produced, subtracting from your net earnings.'}
                </p>
                <button
                  onClick={handleNextQuarter}
                  className="w-full rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700 flex items-center justify-center gap-1.5"
                >
                  <span>Advance to Next Quarter</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Dynamic SVG Cost Curve Shifting Diagram */}
        <div className="lg:col-span-7 space-y-3">
          <FirmGraph
            params={currentParams}
            metrics={firmMetrics}
            baselineParams={baselineParams}
            chosenQ={chosenQ}
            onSelectQ={!isDecisionSubmitted ? setChosenQ : undefined}
            showBaseline={true}
          />

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
            <strong className="block font-bold text-slate-900">
              Economic Mechanics of Changing Input Costs:
            </strong>
            <p className="text-slate-600 leading-relaxed">
              When resource costs (wages, raw materials, energy) fluctuate, they enter the firm&apos;s variable cost function <code>VC(q)</code> directly. Notice how:
            </p>
            <ul className="space-y-1 text-slate-600">
              <li className="flex items-start gap-1.5">
                <span className="text-amber-600 font-bold">•</span>
                <span>
                  <strong>Cost Upward Shift:</strong> When input prices rise, MC, AVC, and ATC shift upward and to the left. The firm must reduce production (q* ↓) to re-equate MR = MC.
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-amber-600 font-bold">•</span>
                <span>
                  <strong>Cost Downward Shift:</strong> When input prices soften or materials become abundant, MC shifts downward, expanding the profitable output frontier (q* ↑).
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-rose-600 font-bold">•</span>
                <span>
                  <strong>Shutdown Watch:</strong> If factor costs drive min(AVC) above the prevailing market price (P &lt; min(AVC)), operating yields worse losses than shutting down immediately!
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Interactive Marginal Cost, Average Total Cost & Shutdown Point Calculator */}
      <ResourceCostCalculator
        activeParams={currentParams}
        activeQuarterLabel={activePeriod.quarter}
        activeMarketPrice={marketMetrics.equilibriumPrice}
        activeChosenQ={chosenQ}
        isQuarterSubmitted={isDecisionSubmitted}
        onApplyQToQuarter={setChosenQ}
      />
        </>
      )}
    </div>
  );
};
