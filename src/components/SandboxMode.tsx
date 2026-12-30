import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  Sparkles,
  Zap,
  Calculator,
  Layers,
  TrendingUp,
  Hammer,
  Cpu,
  Receipt,
  Users,
} from 'lucide-react';
import { SimulationParams } from '../types/economics';
import {
  DEFAULT_PARAMS,
  calculateFirmMetrics,
  calculateMarketEquilibrium,
} from '../utils/economicMath';
import { FirmGraph } from './FirmGraph';
import { MarketGraph } from './MarketGraph';
import { D3McMrChart } from './D3McMrChart';
import { MathExplainerModal } from './MathExplainerModal';
import { PesCalculator } from './PesCalculator';

export const SandboxMode: React.FC = () => {
  const [params, setParams] = useState<SimulationParams>({ ...DEFAULT_PARAMS });
  const [baselineParams, setBaselineParams] = useState<SimulationParams>({ ...DEFAULT_PARAMS });
  const [chosenQ, setChosenQ] = useState<number>(36);
  const [activeTab, setActiveTab] = useState<'d3' | 'both' | 'firm' | 'market'>('d3');
  const [showBaseline, setShowBaseline] = useState<boolean>(true);
  const [isMathModalOpen, setIsMathModalOpen] = useState<boolean>(false);

  // Calculate market equilibrium & firm metrics
  const marketMetrics = useMemo(() => calculateMarketEquilibrium(params), [params]);
  const firmMetrics = useMemo(
    () => calculateFirmMetrics(chosenQ, params),
    [chosenQ, params]
  );

  // Handle Preset Scenarios
  const applyPreset = (presetName: string) => {
    setBaselineParams({ ...params });
    switch (presetName) {
      case 'resource_spike':
        setParams((prev) => ({
          ...prev,
          wageRate: 34,
          materialCost: 28,
          energyCost: 10,
        }));
        break;
      case 'tech_leap':
        setParams((prev) => ({
          ...prev,
          techEfficiency: 1.8,
        }));
        break;
      case 'tax_hike':
        setParams((prev) => ({
          ...prev,
          perUnitTax: 12,
          perUnitSubsidy: 0,
        }));
        break;
      case 'subsidy_boost':
        setParams((prev) => ({
          ...prev,
          perUnitTax: 0,
          perUnitSubsidy: 15,
        }));
        break;
      case 'lump_sum_test':
        setParams((prev) => ({
          ...prev,
          lumpSumTax: 300,
        }));
        break;
      case 'competitor_rush':
        setParams((prev) => ({
          ...prev,
          numCompetitors: 32,
        }));
        break;
      case 'speculative_inventory':
        setParams((prev) => ({
          ...prev,
          expectedFuturePriceDelta: 45,
          inventoryHoldProp: 0.35,
        }));
        break;
      case 'alt_good_boom':
        setParams((prev) => ({
          ...prev,
          otherGoodPrice: 155,
        }));
        break;
      case 'alt_good_slump':
        setParams((prev) => ({
          ...prev,
          otherGoodPrice: 60,
        }));
        break;
      case 'reset':
      default:
        setParams({ ...DEFAULT_PARAMS });
        setBaselineParams({ ...DEFAULT_PARAMS });
        setChosenQ(36);
        break;
    }
  };

  const handleSnapToOptimal = () => {
    setChosenQ(firmMetrics.qOptimal);
  };

  const handleSaveCurrentAsBaseline = () => {
    setBaselineParams({ ...params });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
            Principles of Microeconomics · Interactive Laboratory
          </span>
          <h2 className="text-xl font-black text-slate-900">
            The Six Determinants of Supply &amp; Output Simulator
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Adjust the six supply shifters to observe real-time impacts on Marginal Cost, Market Price, and Optimal Production.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsMathModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
          >
            <Calculator className="h-3.5 w-3.5" />
            Show Calculus &amp; Math Derivation
          </button>

          <button
            onClick={handleSaveCurrentAsBaseline}
            title="Pin current state as reference baseline to visually trace curve shifts"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Layers className="h-3.5 w-3.5 text-slate-500" />
            Set as Baseline (S₁)
          </button>

          <button
            onClick={() => applyPreset('reset')}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Preset Buttons for Quick Testing */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs">
        <span className="flex items-center gap-1 text-xs font-bold text-slate-500 uppercase tracking-wide">
          <Zap className="h-3.5 w-3.5 text-amber-500" />
          Quick Shocks:
        </span>
        <button
          onClick={() => applyPreset('resource_spike')}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          1. Input Price Surge (Wages &amp; Materials)
        </button>
        <button
          onClick={() => applyPreset('tech_leap')}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          2. Tech Upgrade (A = 1.80)
        </button>
        <button
          onClick={() => applyPreset('tax_hike')}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          3a. Per-Unit Tax (+$12/u)
        </button>
        <button
          onClick={() => applyPreset('subsidy_boost')}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          3b. Clean Subsidy (-$15/u)
        </button>
        <button
          onClick={() => applyPreset('lump_sum_test')}
          className="rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          title="See why lump-sum taxes shift ATC but do not shift MC or optimal output q*!"
        >
          3c. Lump-Sum Tax (Fixed $300)
        </button>
        <button
          onClick={() => applyPreset('speculative_inventory')}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          4. Future Price Spike (Withhold 35%)
        </button>
        <button
          onClick={() => applyPreset('competitor_rush')}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          5. Competitor Surge (N = 32)
        </button>
        <button
          onClick={() => applyPreset('alt_good_boom')}
          className="rounded-md bg-cyan-50 border border-cyan-200 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
          title="Alternative good price rises to $155; factory diverts lines to Vans, shifting Supply of this good LEFT!"
        >
          6a. Alt Good Boom ($155)
        </button>
        <button
          onClick={() => applyPreset('alt_good_slump')}
          className="rounded-md bg-cyan-50 border border-cyan-200 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
          title="Alternative good price crashes to $60; factory shifts capacity back, shifting Supply of this good RIGHT!"
        >
          6b. Alt Good Slump ($60)
        </button>
      </div>

      {/* Main Grid: Graphs & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Graphs */}
        <div className="lg:col-span-7 space-y-4">
          {/* View Toggles & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold flex-wrap">
              <button
                onClick={() => setActiveTab('d3')}
                className={`rounded-md px-3 py-1.5 transition-all flex items-center gap-1.5 ${
                  activeTab === 'd3' ? 'bg-white text-emerald-900 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                <Sparkles className="h-3 w-3 text-emerald-600" />
                <span>d3.js MC = MR Intersection</span>
              </button>
              <button
                onClick={() => setActiveTab('firm')}
                className={`rounded-md px-3 py-1.5 transition-all ${
                  activeTab === 'firm' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Firm Cost Curves (q*)
              </button>
              <button
                onClick={() => setActiveTab('market')}
                className={`rounded-md px-3 py-1.5 transition-all ${
                  activeTab === 'market' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Market Demand (P*, Q*)
              </button>
              <button
                onClick={() => setActiveTab('both')}
                className={`rounded-md px-3 py-1.5 transition-all ${
                  activeTab === 'both' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Split View (All)
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showBaseline}
                onChange={(e) => setShowBaseline(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Show Shift Baseline (S₁ &amp; MC₁)
            </label>
          </div>

          {/* Graph Display */}
          {(activeTab === 'd3' || activeTab === 'both') && (
            <D3McMrChart
              params={params}
              metrics={firmMetrics}
              chosenQ={chosenQ}
              onSelectQ={setChosenQ}
            />
          )}

          {(activeTab === 'firm' || activeTab === 'both') && (
            <FirmGraph
              params={params}
              metrics={firmMetrics}
              baselineParams={baselineParams}
              chosenQ={chosenQ}
              onSelectQ={setChosenQ}
              showBaseline={showBaseline}
            />
          )}

          {(activeTab === 'market' || activeTab === 'both') && (
            <MarketGraph
              params={params}
              marketMetrics={marketMetrics}
              baselineParams={baselineParams}
              showBaseline={showBaseline}
            />
          )}

          {/* Output Decision Console */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Managerial Output Decision
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Set Your Firm&apos;s Production Quantity (q)
                </h3>
              </div>

              <button
                onClick={handleSnapToOptimal}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Snap to Profit-Max Output (q* = {firmMetrics.qOptimal})
              </button>
            </div>

            <div className="mt-3 flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="90"
                step="1"
                value={chosenQ}
                onChange={(e) => setChosenQ(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-900"
              />
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-mono text-sm font-bold text-slate-900">
                <span>{chosenQ}</span>
                <span className="text-xs font-normal text-slate-400">units</span>
              </div>
            </div>

            {/* Live Financial & Economic P&L Readout */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500">Market Price (P = MR):</span>
                <p className="font-mono text-base font-black text-blue-700">
                  ${firmMetrics.marketPrice.toFixed(2)}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500">Marginal Cost at q:</span>
                <p className="font-mono text-base font-black text-emerald-700">
                  ${firmMetrics.marginalCost.toFixed(2)}
                </p>
                <span className="text-[10px] text-slate-400">
                  {firmMetrics.marginalCost < firmMetrics.marketPrice
                    ? 'MR > MC (Produce more!)'
                    : firmMetrics.marginalCost > firmMetrics.marketPrice
                    ? 'MC > MR (Produce less!)'
                    : 'MR = MC (Optimal)'}
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <span className="text-slate-500">Average Total Cost:</span>
                <p className="font-mono text-base font-bold text-indigo-700">
                  {Number.isFinite(firmMetrics.averageTotalCost)
                    ? `$${firmMetrics.averageTotalCost.toFixed(2)}`
                    : 'N/A'}
                </p>
              </div>

              <div
                className={`rounded-lg p-2.5 border ${
                  firmMetrics.profit >= 0
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50/60 border-rose-200 text-rose-950'
                }`}
              >
                <span className="font-medium text-slate-600">Economic Profit (Π):</span>
                <p
                  className={`font-mono text-base font-black ${
                    firmMetrics.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {firmMetrics.profit >= 0 ? '+' : ''}${firmMetrics.profit.toFixed(0)}
                </p>
                <span className="text-[10px]">
                  Opt. Max: ${firmMetrics.optimalProfit.toFixed(0)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: The 6 Determinants Control Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-5">
            <div className="border-b border-slate-100 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Supply Function Parameters
              </span>
              <h3 className="text-base font-black text-slate-900">
                The 6 Determinants of Supply
              </h3>
            </div>

            {/* 1. Resource Costs */}
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-amber-800">
                    <Hammer className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    1. Resource Costs (Input Prices)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Shifts MC directly</span>
              </div>

              {/* Wage Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Hourly Wage Rate (w):</span>
                  <span className="font-mono font-bold text-slate-900">${params.wageRate}/hr</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="50"
                  step="1"
                  value={params.wageRate}
                  onChange={(e) => setParams({ ...params, wageRate: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
              </div>

              {/* Raw Materials Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Raw Materials Cost (m):</span>
                  <span className="font-mono font-bold text-slate-900">
                    ${params.materialCost}/unit
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="40"
                  step="1"
                  value={params.materialCost}
                  onChange={(e) => setParams({ ...params, materialCost: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
              </div>

              {/* Energy Cost Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Energy &amp; Utilities (e):</span>
                  <span className="font-mono font-bold text-slate-900">${params.energyCost}/unit</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="20"
                  step="1"
                  value={params.energyCost}
                  onChange={(e) => setParams({ ...params, energyCost: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
              </div>
            </div>

            {/* 2. Changes in Technology */}
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-800">
                    <Cpu className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    2. Changes in Technology (A)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Flattens &amp; shifts MC</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Total Factor Productivity Multiplier:</span>
                  <span className="font-mono font-bold text-blue-700">
                    {params.techEfficiency.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2.2"
                  step="0.05"
                  value={params.techEfficiency}
                  onChange={(e) => setParams({ ...params, techEfficiency: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>0.5x (Obsolete)</span>
                  <span>1.0x (Standard)</span>
                  <span>2.2x (Automated Cobots)</span>
                </div>
              </div>
            </div>

            {/* 3. Taxes & Subsidies */}
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-100 text-rose-800">
                    <Receipt className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    3. Taxes and Subsidies
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Per-unit vs. Lump-sum</span>
              </div>

              {/* Per-Unit Tax */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Per-Unit Excise Tax (t):</span>
                  <span className="font-mono font-bold text-rose-700">
                    +${params.perUnitTax}/unit
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="25"
                  step="1"
                  value={params.perUnitTax}
                  onChange={(e) => setParams({ ...params, perUnitTax: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-rose-600"
                />
              </div>

              {/* Per-Unit Subsidy */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Per-Unit Production Subsidy (s):</span>
                  <span className="font-mono font-bold text-emerald-700">
                    -${params.perUnitSubsidy}/unit
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="25"
                  step="1"
                  value={params.perUnitSubsidy}
                  onChange={(e) => setParams({ ...params, perUnitSubsidy: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
                />
              </div>

              {/* Fixed Lump-Sum Tax (Pedagogical test!) */}
              <div className="rounded-lg bg-white p-2 border border-slate-200/80 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 font-medium">Lump-Sum Fixed License Fee (T):</span>
                  <span className="font-mono font-bold text-slate-900">${params.lumpSumTax}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="500"
                  step="25"
                  value={params.lumpSumTax}
                  onChange={(e) => setParams({ ...params, lumpSumTax: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-700"
                />
                <p className="text-[10px] text-slate-500 italic">
                  Note: Shifts ATC upward, but leaves MC and q* completely unchanged in the short-run!
                </p>
              </div>
            </div>

            {/* 4. Expectations */}
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-100 text-purple-800">
                    <TrendingUp className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    4. Seller Expectations
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Forward-looking behavior</span>
              </div>

              {/* Forward-Looking Market Intelligence Hint Box */}
              <div className="rounded-lg border border-purple-200 bg-purple-50/60 p-2 text-[11px] text-purple-950 space-y-0.5">
                <span className="font-bold block text-purple-900">
                  Forward Intelligence &amp; Market Hints:
                </span>
                <p>
                  {params.expectedFuturePriceDelta > 15
                    ? '• Traders forecast sharp price surges next quarter. Rational firms withhold current spot inventory for higher future returns, shifting CURRENT supply LEFT.'
                    : params.expectedFuturePriceDelta < -15
                    ? '• Warning: Industry analysts predict a market price collapse next quarter. Rational firms discount and rush current inventories to market today, shifting CURRENT supply RIGHT.'
                    : '• Stable price expectations: Firms sell current output at prevailing spot prices without speculative holding.'}
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Expected Future Price Shift (ΔPe):</span>
                  <span className="font-mono font-bold text-purple-700">
                    {params.expectedFuturePriceDelta > 0 ? '+' : ''}
                    {params.expectedFuturePriceDelta}%
                  </span>
                </div>
                <input
                  type="range"
                  min="-40"
                  max="50"
                  step="5"
                  value={params.expectedFuturePriceDelta}
                  onChange={(e) => {
                    const delta = Number(e.target.value);
                    const holdProp = delta > 0 ? Math.min(0.4, (delta / 100) * 0.8) : 0;
                    setParams({
                      ...params,
                      expectedFuturePriceDelta: delta,
                      inventoryHoldProp: Number(holdProp.toFixed(2)),
                    });
                  }}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-purple-600"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Withheld from current sales:</span>
                  <span className="font-mono font-bold">
                    {(params.inventoryHoldProp * 100).toFixed(0)}% of output
                  </span>
                </div>
              </div>
            </div>

            {/* 5. Number of Competitors */}
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800">
                    <Users className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    5. Number of Competitors (N)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Market supply multiplier</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Active Industry Firms:</span>
                  <span className="font-mono font-bold text-teal-700">
                    {params.numCompetitors} firms
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="45"
                  step="1"
                  value={params.numCompetitors}
                  onChange={(e) => setParams({ ...params, numCompetitors: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-teal-600"
                />
                <p className="text-[10px] text-slate-500">
                  Aggregate Supply: Q<sub>S</sub>(P) = Σ q<sub>i</sub> = {params.numCompetitors} · q(P). More competitors drive market price P* down!
                </p>
              </div>
            </div>

            {/* 6. Price of Other Goods (Substitutes in Production) */}
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-100 text-cyan-800">
                    <Layers className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    6. Price of Other Goods (Substitutes in Production)
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500">Capacity reallocation</span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Market Price of Alternate Good (Vans):</span>
                  <span className="font-mono font-bold text-cyan-700">
                    ${params.otherGoodPrice ?? 100} / unit
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="170"
                  step="5"
                  value={params.otherGoodPrice ?? 100}
                  onChange={(e) =>
                    setParams({
                      ...params,
                      otherGoodPrice: Number(e.target.value),
                    })
                  }
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-cyan-600"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>$50 (Slump: Revert to Good A)</span>
                  <span>$100 (Neutral Base)</span>
                  <span>$170 (Boom: Shift to Vans)</span>
                </div>
                <p className="text-[10px] text-slate-500 italic mt-1">
                  {(params.otherGoodPrice ?? 100) > 100
                    ? `Alternate good is lucrative ($${params.otherGoodPrice}). Factory reallocates lines to Vans, raising opportunity cost and shifting Supply of this good LEFT!`
                    : (params.otherGoodPrice ?? 100) < 100
                    ? `Alternate good is depressed ($${params.otherGoodPrice}). Factory redirects equipment back to this good, shifting Supply RIGHT!`
                    : 'Factory allocation is balanced across production lines.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Price Elasticity of Supply (PES) Calculator */}
      <PesCalculator params={params} currentMarketPrice={marketMetrics.equilibriumPrice} />

      <MathExplainerModal
        isOpen={isMathModalOpen}
        onClose={() => setIsMathModalOpen(false)}
        params={params}
        metrics={firmMetrics}
      />
    </div>
  );
};
