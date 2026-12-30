import React, { useState, useMemo } from 'react';
import {
  Receipt,
  Scale,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Calculator,
  Shield,
  Coins,
} from 'lucide-react';
import { PolicyScenario, SimulationParams } from '../types/economics';
import { DEFAULT_PARAMS, calculateFirmMetrics, calculateMarketEquilibrium } from '../utils/economicMath';
import { FirmGraph } from './FirmGraph';

const POLICY_SCENARIOS: PolicyScenario[] = [
  {
    id: 'per_unit_tax',
    title: 'Policy A: Per-Unit Carbon Excise Tax',
    policyType: 'per_unit_tax',
    headline: 'Congress Enacts a $12 Per-Unit Emissions Tax',
    description:
      'To curb environmental impact, regulators impose a mandatory tax of $12 on every individual unit manufactured (t = $12).',
    economicIntuition:
      'Because the tax is levied on every single unit, it adds directly to Variable Cost and Marginal Cost: MC_new = MC + t. This shifts the MC, AVC, and ATC curves upward, reducing the profit-maximizing output q*.',
    perUnitTax: 12,
    perUnitSubsidy: 0,
    lumpSumTax: 0,
  },
  {
    id: 'lump_sum_tax',
    title: 'Policy B: Lump-Sum Corporate License Fee',
    policyType: 'lump_sum_tax',
    headline: 'City Mandates a Fixed $350 Annual Operating License',
    description:
      'Municipal regulators require all manufacturing facilities to pay a flat $350 annual licensing fee, regardless of how many units are produced.',
    economicIntuition:
      'CRITICAL PRINCIPLES OF MICROECONOMICS TRAP: A lump-sum tax increases Fixed Cost (FC) and shifts Average Total Cost (ATC) upward, but does NOT affect Marginal Cost (dFC/dq = 0). Therefore, your optimal short-run output q* remains 100% UNCHANGED!',
    perUnitTax: 0,
    perUnitSubsidy: 0,
    lumpSumTax: 350,
  },
  {
    id: 'production_subsidy',
    title: 'Policy C: Clean Manufacturing Production Subsidy',
    policyType: 'subsidy',
    headline: 'Department of Energy Awards a $14 Per-Unit Subsidy',
    description:
      'To stimulate domestic green production, the state provides a direct financial credit of $14 for every unit manufactured and sold (s = $14).',
    economicIntuition:
      'A per-unit production subsidy reduces incremental marginal cost: MC_new = MC - s. This shifts the MC and AVC curves downward, enabling the firm to profitably produce a higher quantity at prevailing prices.',
    perUnitTax: 0,
    perUnitSubsidy: 14,
    lumpSumTax: 0,
  },
  {
    id: 'mixed_policy',
    title: 'Policy D: Mixed Environmental Regulatory Package',
    policyType: 'mixed',
    headline: '$8/unit Carbon Tax + $18/unit Clean Energy Subsidy + $200 Compliance Audit',
    description:
      'A comprehensive fiscal reform: your firm faces an $8 per-unit emissions surcharge, receives an $18 per-unit green incentive credit, and pays a fixed $200 administrative audit fee.',
    economicIntuition:
      'Net marginal cost changes by ($8 - $18) = -$10 per unit, shifting MC downward! Meanwhile, the $200 fixed audit fee raises Fixed Cost and ATC without altering the marginal incentive.',
    perUnitTax: 8,
    perUnitSubsidy: 18,
    lumpSumTax: 200,
  },
];

export const PolicyModule: React.FC = () => {
  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState<number>(0);
  const [studentQ, setStudentQ] = useState<number>(35);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  const activePolicy = POLICY_SCENARIOS[selectedScenarioIdx];

  // Baseline params (zero taxes or subsidies)
  const baselineParams: SimulationParams = useMemo(() => {
    return {
      ...DEFAULT_PARAMS,
      perUnitTax: 0,
      perUnitSubsidy: 0,
      lumpSumTax: 0,
    };
  }, []);

  // Policy params
  const policyParams: SimulationParams = useMemo(() => {
    return {
      ...DEFAULT_PARAMS,
      perUnitTax: activePolicy.perUnitTax,
      perUnitSubsidy: activePolicy.perUnitSubsidy,
      lumpSumTax: activePolicy.lumpSumTax,
    };
  }, [activePolicy]);

  const baseMarket = useMemo(() => calculateMarketEquilibrium(baselineParams), [baselineParams]);
  const baseFirm = useMemo(
    () => calculateFirmMetrics(35, baselineParams),
    [baselineParams]
  );

  const policyMarket = useMemo(() => calculateMarketEquilibrium(policyParams), [policyParams]);
  const policyFirm = useMemo(
    () => calculateFirmMetrics(studentQ, policyParams),
    [studentQ, policyParams]
  );

  // Initialize student's guess near baseline to encourage active recalibration
  React.useEffect(() => {
    setStudentQ(baseFirm.qOptimal);
    setIsCalculated(false);
  }, [selectedScenarioIdx, baseFirm.qOptimal]);

  const handleVerify = () => {
    setIsCalculated(true);
  };

  const handleAutoAlign = () => {
    setStudentQ(policyFirm.qOptimal);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Government Policy &amp; Fiscal Simulator
            </span>
            <h2 className="text-lg font-black text-slate-900">
              Taxes, Subsidies &amp; Cost Curve Disruption
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            Per-Unit vs. Lump-Sum Analysis
          </span>
        </div>
      </div>

      {/* Scenario Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {POLICY_SCENARIOS.map((scenario, idx) => {
          const isSelected = selectedScenarioIdx === idx;
          return (
            <button
              key={scenario.id}
              onClick={() => setSelectedScenarioIdx(idx)}
              className={`rounded-xl border p-3 text-left transition-all ${
                isSelected
                  ? 'border-rose-600 bg-rose-50/70 text-rose-950 font-bold shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-mono text-slate-400">0{idx + 1}</span>
                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] uppercase font-bold ${
                    scenario.policyType === 'per_unit_tax'
                      ? 'bg-rose-100 text-rose-800'
                      : scenario.policyType === 'lump_sum_tax'
                      ? 'bg-amber-100 text-amber-800'
                      : scenario.policyType === 'subsidy'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}
                >
                  {scenario.policyType.replace('_', ' ')}
                </span>
              </div>
              <h4 className="text-xs font-bold leading-tight">{scenario.title}</h4>
            </button>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Policy Briefing & Student Output Recalculation */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Regulatory Briefing
              </span>
              <h3 className="text-base font-black text-slate-900 mt-0.5">
                {activePolicy.headline}
              </h3>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">{activePolicy.description}</p>

            {/* Policy Parameters Spec Box */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-500 block text-[10px]">Per-Unit Tax (t)</span>
                <span className="font-mono font-bold text-rose-700">
                  {activePolicy.perUnitTax > 0 ? `+$${activePolicy.perUnitTax}/u` : '$0'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-500 block text-[10px]">Per-Unit Subsidy (s)</span>
                <span className="font-mono font-bold text-emerald-700">
                  {activePolicy.perUnitSubsidy > 0 ? `-$${activePolicy.perUnitSubsidy}/u` : '$0'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-500 block text-[10px]">Lump-Sum Fixed (T)</span>
                <span className="font-mono font-bold text-amber-700">
                  {activePolicy.lumpSumTax > 0 ? `$${activePolicy.lumpSumTax}` : '$0'}
                </span>
              </div>
            </div>

            {/* Intuition Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
              <strong className="block font-bold text-slate-800">
                Theoretical Intuition:
              </strong>
              <p className="text-slate-600 leading-relaxed">{activePolicy.economicIntuition}</p>
            </div>
          </div>

          {/* Student Recalculation Console */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Student Assignment
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Recalculate Optimal Output (q*)
                </h3>
              </div>
              <button
                onClick={handleAutoAlign}
                className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Auto-Calculate (MR = MC)
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Your Output Target:</span>
                <span className="font-mono text-base font-black text-indigo-700">
                  {studentQ} units
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="90"
                step="1"
                value={studentQ}
                onChange={(e) => setStudentQ(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0 (Shutdown)</span>
                <span>Baseline q* was {baseFirm.qOptimal} units</span>
                <span>90 units</span>
              </div>
            </div>

            {/* Live Financial Metrics */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500 block">Marginal Cost at {studentQ}u:</span>
                <span className="font-mono font-bold text-slate-900">
                  ${policyFirm.marginalCost.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Market Price = ${policyFirm.marketPrice.toFixed(2)}
                </span>
              </div>

              <div
                className={`rounded-lg p-2.5 border ${
                  policyFirm.profit >= 0
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50/70 border-rose-200 text-rose-950'
                }`}
              >
                <span className="block font-medium">Post-Policy Profit:</span>
                <span className="font-mono font-black text-sm">
                  {policyFirm.profit >= 0 ? '+' : ''}${policyFirm.profit.toFixed(0)}
                </span>
                <span className="text-[10px] block opacity-75">
                  Max Opt: ${policyFirm.optimalProfit.toFixed(0)}
                </span>
              </div>
            </div>

            {/* Evaluation Button */}
            {!isCalculated ? (
              <button
                onClick={handleVerify}
                className="w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition-all flex items-center justify-center gap-1.5"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>Verify Output Recalculation</span>
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between font-bold">
                  {Math.abs(studentQ - policyFirm.qOptimal) <= 1 ? (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Perfect Economic Alignment!
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-amber-700">
                      <AlertTriangle className="h-4 w-4" /> Sub-Optimal Output Target
                    </span>
                  )}
                  <span className="font-mono text-slate-700">
                    True Optimal q* = {policyFirm.qOptimal} units
                  </span>
                </div>

                <div className="text-[11px] text-slate-600 space-y-1">
                  {activePolicy.policyType === 'lump_sum_tax' ? (
                    <p className="font-medium text-amber-900">
                      💡 <strong>Did you notice?</strong> The optimal output q* under the $350 lump-sum tax is <strong>identical to baseline ({baseFirm.qOptimal} units)</strong>! Because lump-sum taxes affect only Fixed Cost, d(FC)/dq = 0, leaving MC and q* completely unchanged in the short run!
                    </p>
                  ) : activePolicy.policyType === 'per_unit_tax' ? (
                    <p>
                      The $12/unit tax lifted your Marginal Cost by exactly $12 at every quantity. To re-satisfy MR = MC, the firm must curtail output from {baseFirm.qOptimal} units down to {policyFirm.qOptimal} units.
                    </p>
                  ) : activePolicy.policyType === 'subsidy' ? (
                    <p>
                      The $14/unit subsidy lowered Marginal Cost, making additional units profitable and prompting output expansion from {baseFirm.qOptimal} to {policyFirm.qOptimal} units.
                    </p>
                  ) : (
                    <p>
                      Net marginal relief of $10 ($18 subsidy - $8 tax) lowered MC and expanded optimal output, while the $200 audit fee reduced overall profit without distorting marginal decisions.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Comparative Firm Cost Graph (Baseline vs Policy) */}
        <div className="lg:col-span-7 space-y-3">
          <FirmGraph
            params={policyParams}
            metrics={policyFirm}
            baselineParams={baselineParams}
            chosenQ={studentQ}
            onSelectQ={setStudentQ}
            showBaseline={true}
          />

          {/* Comparative Summary Metrics Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-3">
            <h4 className="font-bold text-slate-900">
              Comparative Impact Breakdown (Baseline vs. Post-Policy):
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Optimal Output (q*)</span>
                <span className="font-mono font-bold text-slate-800">
                  {baseFirm.qOptimal}u → {policyFirm.qOptimal}u
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Market Price (P*)</span>
                <span className="font-mono font-bold text-blue-700">
                  ${baseMarket.equilibriumPrice} → ${policyMarket.equilibriumPrice}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Fixed Costs (FC)</span>
                <span className="font-mono font-bold text-slate-800">
                  ${baseFirm.fixedCostTotal} → ${policyFirm.fixedCostTotal}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Max Firm Profit (Π*)</span>
                <span
                  className={`font-mono font-bold ${
                    policyFirm.optimalProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  ${baseFirm.optimalProfit.toFixed(0)} → ${policyFirm.optimalProfit.toFixed(0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
