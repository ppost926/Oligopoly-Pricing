import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  PowerOff,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import { SimulationParams } from '../types/economics';
import {
  DEFAULT_PARAMS,
  getLinearCostCoeff,
  getMarginalCost,
  getAverageVariableCost,
  getAverageTotalCost,
  getTotalCost,
  getProductionCapacityShare,
} from '../utils/economicMath';

interface ResourceCostCalculatorProps {
  activeParams: SimulationParams;
  activeQuarterLabel: string;
  activeMarketPrice: number;
  activeChosenQ: number;
  isQuarterSubmitted: boolean;
  onApplyQToQuarter?: (q: number) => void;
}

export const ResourceCostCalculator: React.FC<ResourceCostCalculatorProps> = ({
  activeParams,
  activeQuarterLabel,
  activeMarketPrice,
  activeChosenQ,
  isQuarterSubmitted,
  onApplyQToQuarter,
}) => {
  const [calcQ, setCalcQ] = useState<number>(Math.max(1, activeChosenQ || 25));
  const [wageRate, setWageRate] = useState<number>(activeParams.wageRate);
  const [materialCost, setMaterialCost] = useState<number>(activeParams.materialCost);
  const [energyCost, setEnergyCost] = useState<number>(activeParams.energyCost);
  const [fixedCost, setFixedCost] = useState<number>(activeParams.fixedCost);
  const [testPrice, setTestPrice] = useState<number>(Math.round(activeMarketPrice));

  // Student self-check inputs for practicing hand calculations
  const [guessMC, setGuessMC] = useState<string>('');
  const [guessATC, setGuessATC] = useState<string>('');
  const [guessShutdownP, setGuessShutdownP] = useState<string>('');
  const [checkResult, setCheckResult] = useState<{
    mcCorrect: boolean;
    atcCorrect: boolean;
    shutdownCorrect: boolean;
  } | null>(null);

  // Sync automatically when the active quarter advances
  useEffect(() => {
    setWageRate(activeParams.wageRate);
    setMaterialCost(activeParams.materialCost);
    setEnergyCost(activeParams.energyCost);
    setFixedCost(activeParams.fixedCost);
    setTestPrice(Math.round(activeMarketPrice));
    setCheckResult(null);
  }, [activeQuarterLabel, activeParams.wageRate, activeParams.materialCost, activeParams.energyCost, activeParams.fixedCost, activeMarketPrice]);

  const calcParams: SimulationParams = useMemo(
    () => ({
      ...activeParams,
      wageRate,
      materialCost,
      energyCost,
      fixedCost,
    }),
    [activeParams, wageRate, materialCost, energyCost, fixedCost]
  );

  const calculations = useMemo(() => {
    const safeQ = Math.max(1, calcQ);
    const c1 = getLinearCostCoeff(calcParams);
    const capShare = getProductionCapacityShare(calcParams);
    const A = Math.max(0.2, calcParams.techEfficiency) * capShare;
    const c2 = calcParams.quadraticCostCoeff;
    const c3 = calcParams.cubicCostCoeff / A;

    const mcAtQ = getMarginalCost(safeQ, calcParams);
    const avcAtQ = getAverageVariableCost(safeQ, calcParams);
    const atcAtQ = getAverageTotalCost(safeQ, calcParams);
    const tcAtQ = getTotalCost(safeQ, calcParams);
    const afcAtQ = fixedCost / safeQ;

    // Exact analytical Shutdown Point: d(AVC)/dq = -c2 + 2*c3*q = 0 => q = c2 / (2*c3)
    const qShutdown = Math.max(1, c2 / (2 * Math.max(1e-6, c3)));
    const pShutdown = getAverageVariableCost(qShutdown, calcParams);

    // Exact numerical Breakeven Point: minimum of ATC where MC = ATC
    let qBreakeven = 1;
    let pBreakeven = Infinity;
    for (let q = 2; q <= 90; q += 0.25) {
      const atc = getAverageTotalCost(q, calcParams);
      if (atc < pBreakeven) {
        pBreakeven = atc;
        qBreakeven = q;
      }
    }

    // Operating vs Shutdown P&L comparison at testPrice and safeQ
    const profitOperating = testPrice * safeQ - tcAtQ;
    const profitShutdown = -fixedCost;
    const shouldShutDown = testPrice < pShutdown;
    const isLossOperating = testPrice >= pShutdown && testPrice < pBreakeven;

    return {
      safeQ,
      c1,
      c2,
      c3,
      mcAtQ,
      avcAtQ,
      atcAtQ,
      tcAtQ,
      afcAtQ,
      qShutdown,
      pShutdown,
      qBreakeven,
      pBreakeven,
      profitOperating,
      profitShutdown,
      shouldShutDown,
      isLossOperating,
    };
  }, [calcQ, calcParams, fixedCost, testPrice]);

  const handleSyncFromQuarter = () => {
    setWageRate(activeParams.wageRate);
    setMaterialCost(activeParams.materialCost);
    setEnergyCost(activeParams.energyCost);
    setFixedCost(activeParams.fixedCost);
    setCalcQ(Math.max(1, activeChosenQ || Math.round(calculations.qShutdown)));
    setTestPrice(Math.round(activeMarketPrice));
    setCheckResult(null);
  };

  const handleResetInputs = () => {
    setWageRate(DEFAULT_PARAMS.wageRate);
    setMaterialCost(DEFAULT_PARAMS.materialCost);
    setEnergyCost(DEFAULT_PARAMS.energyCost);
    setFixedCost(DEFAULT_PARAMS.fixedCost);
    setCalcQ(25);
    setTestPrice(60);
    setGuessMC('');
    setGuessATC('');
    setGuessShutdownP('');
    setCheckResult(null);
  };

  const handleVerifyGuesses = () => {
    const mcVal = Number(guessMC);
    const atcVal = Number(guessATC);
    const shutVal = Number(guessShutdownP);

    setCheckResult({
      mcCorrect: guessMC.trim() !== '' && Math.abs(mcVal - calculations.mcAtQ) <= 1.0,
      atcCorrect: guessATC.trim() !== '' && Math.abs(atcVal - calculations.atcAtQ) <= 1.0,
      shutdownCorrect:
        guessShutdownP.trim() !== '' && Math.abs(shutVal - calculations.pShutdown) <= 1.0,
    });
  };

  const rulerMax = Math.max(120, Math.ceil(calculations.pBreakeven * 1.4));
  const shutdownPct = Math.min(100, Math.max(0, (calculations.pShutdown / rulerMax) * 100));
  const breakevenPct = Math.min(100, Math.max(0, (calculations.pBreakeven / rulerMax) * 100));
  const testPricePct = Math.min(100, Math.max(0, (testPrice / rulerMax) * 100));

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
      {/* Calculator Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              Interactive Cost &amp; Shutdown Workbench
            </span>
            <h3 className="text-base font-black text-slate-900">
              MC, ATC &amp; Optimal Shutdown Point Calculator
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncFromQuarter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync {activeQuarterLabel} Costs</span>
          </button>

          {onApplyQToQuarter && !isQuarterSubmitted && (
            <button
              type="button"
              onClick={() => onApplyQToQuarter(calculations.safeQ)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <span>Apply q = {calculations.safeQ} to Quarter</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleResetInputs}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                1. Firm Cost &amp; Output Inputs
              </span>
              <span className="font-mono text-[11px] font-semibold text-indigo-700">
                c₁ = ${calculations.c1.toFixed(2)}
              </span>
            </div>

            {/* Output Quantity q */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="calc-q-input" className="font-semibold text-slate-700">
                  Evaluate at Output (q):
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="calc-q-input"
                    type="number"
                    min={1}
                    max={80}
                    value={calcQ}
                    onChange={(e) =>
                      setCalcQ(Math.max(1, Math.min(80, Number(e.target.value) || 1)))
                    }
                    className="w-16 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-right font-mono text-xs font-bold text-slate-900"
                  />
                  <span className="text-[11px] text-slate-500">units</span>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={80}
                step={1}
                value={calcQ}
                onChange={(e) => setCalcQ(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
            </div>

            {/* Resource Costs Grid */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600">Wage (w):</span>
                  <span className="font-mono font-bold text-slate-900">${wageRate}/hr</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={55}
                  step={1}
                  value={wageRate}
                  onChange={(e) => setWageRate(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600">Materials (m):</span>
                  <span className="font-mono font-bold text-slate-900">${materialCost}/u</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={45}
                  step={1}
                  value={materialCost}
                  onChange={(e) => setMaterialCost(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600">Energy (e):</span>
                  <span className="font-mono font-bold text-slate-900">${energyCost}/u</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={25}
                  step={1}
                  value={energyCost}
                  onChange={(e) => setEnergyCost(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600">Fixed Cost (FC):</span>
                  <span className="font-mono font-bold text-slate-900">${fixedCost}</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={900}
                  step={25}
                  value={fixedCost}
                  onChange={(e) => setFixedCost(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-700"
                />
              </div>
            </div>

            {/* Test Market Price Slider */}
            <div className="border-t border-slate-200/80 pt-3 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Test Market Price (P):</span>
                <span className="font-mono text-sm font-black text-blue-700">${testPrice}/u</span>
              </div>
              <input
                type="range"
                min={5}
                max={140}
                step={1}
                value={testPrice}
                onChange={(e) => setTestPrice(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>$5 (Deep Slump)</span>
                <button
                  type="button"
                  onClick={() => setTestPrice(Math.max(5, Math.floor(calculations.pShutdown) - 2))}
                  className="text-rose-600 font-semibold hover:underline cursor-pointer"
                >
                  Test Below Shutdown
                </button>
                <span>$140 (Boom)</span>
              </div>
            </div>
          </div>

          {/* Student Self-Check Practice Box */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-950">
                Practice Check: Compute Before Peeking
              </span>
              <span className="text-[10px] font-semibold text-indigo-700">±$1.00 tolerance</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                  MC({calculations.safeQ})
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="$..."
                  value={guessMC}
                  onChange={(e) => setGuessMC(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs"
                />
                {checkResult && (
                  <span
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-bold ${
                      checkResult.mcCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {checkResult.mcCorrect ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Exact
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3" /> ${calculations.mcAtQ.toFixed(2)}
                      </>
                    )}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                  ATC({calculations.safeQ})
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="$..."
                  value={guessATC}
                  onChange={(e) => setGuessATC(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs"
                />
                {checkResult && (
                  <span
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-bold ${
                      checkResult.atcCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {checkResult.atcCorrect ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Exact
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3" /> ${calculations.atcAtQ.toFixed(2)}
                      </>
                    )}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                  Shutdown P
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="$..."
                  value={guessShutdownP}
                  onChange={(e) => setGuessShutdownP(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs"
                />
                {checkResult && (
                  <span
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-bold ${
                      checkResult.shutdownCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {checkResult.shutdownCorrect ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Exact
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3" /> ${calculations.pShutdown.toFixed(2)}
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleVerifyGuesses}
              className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Check My Calculations
            </button>
          </div>
        </div>

        {/* Right: Calculated Outputs, Formula Derivation & Shutdown Decision */}
        <div className="lg:col-span-7 space-y-4">
          {/* Primary Readout Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <span className="text-[11px] font-semibold text-emerald-900 block">
                Marginal Cost MC({calculations.safeQ})
              </span>
              <span className="font-mono text-lg font-black text-emerald-700">
                ${calculations.mcAtQ.toFixed(2)}
              </span>
              <span className="block text-[10px] text-emerald-800/80 mt-0.5">
                dTC/dq at q = {calculations.safeQ}
              </span>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
              <span className="text-[11px] font-semibold text-indigo-900 block">
                Average Total ATC({calculations.safeQ})
              </span>
              <span className="font-mono text-lg font-black text-indigo-700">
                ${calculations.atcAtQ.toFixed(2)}
              </span>
              <span className="block text-[10px] text-indigo-800/80 mt-0.5">
                AFC ${calculations.afcAtQ.toFixed(1)} + AVC ${calculations.avcAtQ.toFixed(1)}
              </span>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
              <span className="text-[11px] font-semibold text-rose-900 block">
                Shutdown Price min(AVC)
              </span>
              <span className="font-mono text-lg font-black text-rose-700">
                ${calculations.pShutdown.toFixed(2)}
              </span>
              <span className="block text-[10px] text-rose-800/80 mt-0.5">
                Occurs at q = {calculations.qShutdown.toFixed(1)}u
              </span>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
              <span className="text-[11px] font-semibold text-amber-900 block">
                Breakeven Price min(ATC)
              </span>
              <span className="font-mono text-lg font-black text-amber-700">
                ${calculations.pBreakeven.toFixed(2)}
              </span>
              <span className="block text-[10px] text-amber-800/80 mt-0.5">
                Occurs at q = {calculations.qBreakeven.toFixed(1)}u
              </span>
            </div>
          </div>

          {/* Step-by-Step Formula Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">
                Step-by-Step Calculus &amp; Shutdown Derivation
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                TC({calculations.safeQ}) = ${calculations.tcAtQ.toFixed(1)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-[11px]">
              <div className="rounded-lg bg-white p-2.5 border border-slate-200 space-y-1">
                <div className="font-sans font-bold text-slate-800 text-xs">
                  Cost Curves at q = {calculations.safeQ}
                </div>
                <div className="text-slate-600">
                  c₁ = (w·0.4)/A + m/A + e = <strong className="text-slate-900">${calculations.c1.toFixed(2)}</strong>
                </div>
                <div className="text-emerald-800">
                  MC(q) = {calculations.c1.toFixed(1)} - {(2 * calculations.c2).toFixed(2)}({calculations.safeQ}) +{' '}
                  {(3 * calculations.c3).toFixed(3)}({calculations.safeQ}²) ={' '}
                  <strong>${calculations.mcAtQ.toFixed(2)}</strong>
                </div>
                <div className="text-indigo-800">
                  ATC(q) = {fixedCost}/{calculations.safeQ} + AVC({calculations.safeQ}) ={' '}
                  <strong>${calculations.atcAtQ.toFixed(2)}</strong>
                </div>
              </div>

              <div className="rounded-lg bg-white p-2.5 border border-slate-200 space-y-1">
                <div className="font-sans font-bold text-slate-800 text-xs">
                  Optimal Shutdown Point (dAVC/dq = 0)
                </div>
                <div className="text-slate-600">
                  q<sub>shut</sub> = c₂ / (2·c₃) = {calculations.c2.toFixed(2)} /{' '}
                  {(2 * calculations.c3).toFixed(4)} ={' '}
                  <strong className="text-slate-900">{calculations.qShutdown.toFixed(1)}u</strong>
                </div>
                <div className="text-rose-700">
                  P<sub>shut</sub> = min(AVC) = AVC({calculations.qShutdown.toFixed(1)}) ={' '}
                  <strong>${calculations.pShutdown.toFixed(2)}</strong>
                </div>
                <div className="text-amber-700">
                  P<sub>break</sub> = min(ATC) = ATC({calculations.qBreakeven.toFixed(1)}) ={' '}
                  <strong>${calculations.pBreakeven.toFixed(2)}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Price Regime Visual Bar & Operating vs Shutdown Decision */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                Short-Run Shutdown Decision at P = ${testPrice}/unit
              </span>

              {calculations.shouldShutDown ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2.5 py-1 text-xs font-black text-rose-800">
                  <PowerOff className="h-3.5 w-3.5" />
                  SHUT DOWN (P &lt; min AVC)
                </span>
              ) : calculations.isLossOperating ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  OPERATE AT LOSS (min AVC ≤ P &lt; min ATC)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  <TrendingUp className="h-3.5 w-3.5" />
                  OPERATE AT PROFIT (P ≥ min ATC)
                </span>
              )}
            </div>

            {/* Visual Price Ruler */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full overflow-hidden rounded-full bg-slate-100">
                <svg
                  viewBox="0 0 400 16"
                  preserveAspectRatio="none"
                  className="block h-4 w-full"
                  role="img"
                  aria-label="Short-run price regimes comparing shutdown, loss minimization, and profit zones"
                >
                  <rect
                    x={0}
                    y={0}
                    width={(shutdownPct / 100) * 400}
                    height={16}
                    className="fill-rose-400/80"
                  >
                    <title>{`Shutdown Zone: $0 – $${calculations.pShutdown.toFixed(2)}`}</title>
                  </rect>
                  <rect
                    x={(shutdownPct / 100) * 400}
                    y={0}
                    width={Math.max(0, ((breakevenPct - shutdownPct) / 100) * 400)}
                    height={16}
                    className="fill-amber-400/80"
                  >
                    <title>{`Operate at Loss Zone: $${calculations.pShutdown.toFixed(2)} – $${calculations.pBreakeven.toFixed(2)}`}</title>
                  </rect>
                  <rect
                    x={(breakevenPct / 100) * 400}
                    y={0}
                    width={Math.max(0, 400 - (breakevenPct / 100) * 400)}
                    height={16}
                    className="fill-emerald-500/80"
                  >
                    <title>{`Economic Profit Zone: ≥ $${calculations.pBreakeven.toFixed(2)}`}</title>
                  </rect>
                  <rect
                    x={Math.min(396, Math.max(0, (testPricePct / 100) * 400 - 2))}
                    y={0}
                    width={4}
                    height={16}
                    className="fill-slate-900"
                  />
                </svg>
              </div>

              <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span className="text-rose-700">
                  Shutdown: &lt; ${calculations.pShutdown.toFixed(2)}
                </span>
                <span className="text-amber-700">
                  Loss Minimization: ${calculations.pShutdown.toFixed(2)} – $
                  {calculations.pBreakeven.toFixed(2)}
                </span>
                <span className="text-emerald-700">
                  Profit: ≥ ${calculations.pBreakeven.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Compare Operate vs Shutdown Financial Outcome */}
            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <span className="text-slate-500 block text-[11px]">
                  If Firm Produces q = {calculations.safeQ}u:
                </span>
                <span
                  className={`font-mono text-sm font-black ${
                    calculations.profitOperating >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {calculations.profitOperating >= 0 ? '+' : '-'}$
                  {Math.abs(calculations.profitOperating).toFixed(0)}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <span className="text-slate-500 block text-[11px]">
                  If Firm Shuts Down (q = 0):
                </span>
                <span className="font-mono text-sm font-black text-rose-700">
                  -${Math.abs(calculations.profitShutdown).toFixed(0)} (Fixed Cost)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
