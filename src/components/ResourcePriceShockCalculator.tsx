import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Flame,
  Gauge,
  PowerOff,
  RotateCcw,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { SimulationParams } from '../types/economics';
import {
  DEFAULT_PARAMS,
  calculateCournotBestResponse,
  calculateMarketEquilibrium,
  getAverageVariableCost,
  getLinearCostCoeff,
  getMarginalCost,
  getMinCostThresholds,
  getTotalCost,
} from '../utils/economicMath';

interface ShockPreset {
  id: string;
  label: string;
  summary: string;
  materialPct: number;
  energyPct: number;
  wagePct: number;
  efficiencyPct: number;
}

const SHOCK_PRESETS: ShockPreset[] = [
  {
    id: 'baseline',
    label: 'Baseline (0% Shock)',
    summary: 'Unshocked factor market reference state.',
    materialPct: 0,
    energyPct: 0,
    wagePct: 0,
    efficiencyPct: 0,
  },
  {
    id: 'port_crunch',
    label: 'Port Congestion & Rare Earth Spike',
    summary: 'Severe component bottlenecks (+75% materials, +30% energy, -10% throughput).',
    materialPct: 75,
    energyPct: 30,
    wagePct: 10,
    efficiencyPct: -10,
  },
  {
    id: 'energy_embargo',
    label: 'Geopolitical Energy & Freight Shock',
    summary: 'Sudden power and diesel surge (+160% energy, +25% materials).',
    materialPct: 25,
    energyPct: 160,
    wagePct: 5,
    efficiencyPct: -5,
  },
  {
    id: 'labor_strike',
    label: 'Skilled Labor & Overtime Surge',
    summary: 'Tight manufacturing labor contract (+50% wages, -5% shift efficiency).',
    materialPct: 0,
    energyPct: 5,
    wagePct: 50,
    efficiencyPct: -5,
  },
  {
    id: 'dual_bottleneck',
    label: 'Systemic Supply Chain Crisis',
    summary: 'Simultaneous materials (+100%), energy (+120%), and labor (+30%) shock.',
    materialPct: 100,
    energyPct: 120,
    wagePct: 30,
    efficiencyPct: -15,
  },
  {
    id: 'supply_thaw',
    label: 'Supply Chain Thaw & Commodity Glut',
    summary: 'Logistics normalize and input prices drop (-40% materials, -35% energy, +10% efficiency).',
    materialPct: -40,
    energyPct: -35,
    wagePct: 0,
    efficiencyPct: 10,
  },
];

interface ResourcePriceShockCalculatorProps {
  initialParams?: SimulationParams;
}

export const ResourcePriceShockCalculator: React.FC<ResourcePriceShockCalculatorProps> = ({
  initialParams,
}) => {
  const seed = initialParams ?? DEFAULT_PARAMS;

  // Baseline Factor Prices
  const [baseWage, setBaseWage] = useState<number>(seed.wageRate);
  const [baseMaterial, setBaseMaterial] = useState<number>(seed.materialCost);
  const [baseEnergy, setBaseEnergy] = useState<number>(seed.energyCost);
  const [baseTech, setBaseTech] = useState<number>(seed.techEfficiency);

  // Sudden Supply Chain Shock Percentages
  const [materialShockPct, setMaterialShockPct] = useState<number>(75);
  const [energyShockPct, setEnergyShockPct] = useState<number>(30);
  const [wageShockPct, setWageShockPct] = useState<number>(10);
  const [efficiencyShockPct, setEfficiencyShockPct] = useState<number>(-10);
  const [activePresetId, setActivePresetId] = useState<string>('port_crunch');

  // Evaluation & Market Regime Controls
  const [inspectQ, setInspectQ] = useState<number>(35);
  const [priceRegime, setPriceRegime] = useState<'fixed_price' | 'market_clearing'>('fixed_price');
  const [fixedPrice, setFixedPrice] = useState<number>(72);
  const [showAvcCurves, setShowAvcCurves] = useState<boolean>(true);

  const baselineParams: SimulationParams = useMemo(
    () => ({
      ...DEFAULT_PARAMS,
      wageRate: baseWage,
      materialCost: baseMaterial,
      energyCost: baseEnergy,
      techEfficiency: baseTech,
    }),
    [baseWage, baseMaterial, baseEnergy, baseTech]
  );

  const shockedParams: SimulationParams = useMemo(() => {
    const shockedWage = Math.max(5, Number((baseWage * (1 + wageShockPct / 100)).toFixed(2)));
    const shockedMaterial = Math.max(
      2,
      Number((baseMaterial * (1 + materialShockPct / 100)).toFixed(2))
    );
    const shockedEnergy = Math.max(
      0.5,
      Number((baseEnergy * (1 + energyShockPct / 100)).toFixed(2))
    );
    const shockedTech = Math.max(
      0.35,
      Math.min(2.5, Number((baseTech * (1 + efficiencyShockPct / 100)).toFixed(2)))
    );

    return {
      ...baselineParams,
      wageRate: shockedWage,
      materialCost: shockedMaterial,
      energyCost: shockedEnergy,
      techEfficiency: shockedTech,
    };
  }, [
    baselineParams,
    baseWage,
    baseMaterial,
    baseEnergy,
    baseTech,
    wageShockPct,
    materialShockPct,
    energyShockPct,
    efficiencyShockPct,
  ]);

  const analysis = useMemo(() => {
    const safeQ = Math.max(1, Math.min(75, inspectQ));

    const c1Base = getLinearCostCoeff(baselineParams);
    const c1Shock = getLinearCostCoeff(shockedParams);
    const deltaC1 = c1Shock - c1Base;

    const mcBaseAtQ = getMarginalCost(safeQ, baselineParams);
    const mcShockAtQ = getMarginalCost(safeQ, shockedParams);
    const deltaMcAtQ = mcShockAtQ - mcBaseAtQ;
    const pctMcChange = mcBaseAtQ > 0 ? (deltaMcAtQ / mcBaseAtQ) * 100 : 0;

    const avcBaseAtQ = getAverageVariableCost(safeQ, baselineParams);
    const avcShockAtQ = getAverageVariableCost(safeQ, shockedParams);

    const minBase = getMinCostThresholds(baselineParams);
    const minShock = getMinCostThresholds(shockedParams);

    // Optimal output calculation under selected regime
    let priceBase = fixedPrice;
    let priceShock = fixedPrice;
    let qOptBase = 0;
    let qOptShock = 0;

    if (priceRegime === 'fixed_price') {
      // Price-taking immediate reaction: maximize P*q - TC(q), subject to P >= min(AVC)
      const findBestTakingQ = (p: number, prms: SimulationParams, minAvc: number) => {
        if (p < minAvc) return 0;
        let bestQ = 0;
        let bestProfit = -prms.fixedCost;
        for (let q = 1; q <= 75; q += 0.5) {
          const prof = p * q - getTotalCost(q, prms);
          if (prof > bestProfit) {
            bestProfit = prof;
            bestQ = q;
          }
        }
        return Number(bestQ.toFixed(1));
      };

      qOptBase = findBestTakingQ(fixedPrice, baselineParams, minBase.minAVC);
      qOptShock = findBestTakingQ(fixedPrice, shockedParams, minShock.minAVC);
    } else {
      const mktBase = calculateMarketEquilibrium(baselineParams);
      const mktShock = calculateMarketEquilibrium(shockedParams);
      priceBase = mktBase.equilibriumPrice;
      priceShock = mktShock.equilibriumPrice;
      const rivalBase = Math.max(0, mktBase.equilibriumMarketQuantity - mktBase.firmEquilibriumQuantity);
      const rivalShock = Math.max(0, mktShock.equilibriumMarketQuantity - mktShock.firmEquilibriumQuantity);
      qOptBase = calculateCournotBestResponse(rivalBase, baselineParams);
      qOptShock = calculateCournotBestResponse(rivalShock, shockedParams);
    }

    const deltaQOpt = qOptShock - qOptBase;
    const profitBaseOpt =
      qOptBase > 0
        ? priceBase * qOptBase - getTotalCost(qOptBase, baselineParams)
        : -baselineParams.fixedCost;
    const profitShockOpt =
      qOptShock > 0
        ? priceShock * qOptShock - getTotalCost(qOptShock, shockedParams)
        : -shockedParams.fixedCost;
    const deltaProfit = profitShockOpt - profitBaseOpt;

    // Decompose c1 change into input channels
    const baseLaborTerm = (baselineParams.wageRate * 0.4) / Math.max(0.2, baselineParams.techEfficiency);
    const shockLaborPure = (shockedParams.wageRate * 0.4) / Math.max(0.2, baselineParams.techEfficiency);
    const laborDirectDelta = shockLaborPure - baseLaborTerm;

    const baseMatTerm = baselineParams.materialCost / Math.max(0.2, baselineParams.techEfficiency);
    const shockMatPure = shockedParams.materialCost / Math.max(0.2, baselineParams.techEfficiency);
    const matDirectDelta = shockMatPure - baseMatTerm;

    const energyDirectDelta = shockedParams.energyCost - baselineParams.energyCost;
    const techFrictionDelta = deltaC1 - (laborDirectDelta + matDirectDelta + energyDirectDelta);

    const shutdownTriggered = priceShock < minShock.minAVC;

    return {
      safeQ,
      c1Base,
      c1Shock,
      deltaC1,
      mcBaseAtQ,
      mcShockAtQ,
      deltaMcAtQ,
      pctMcChange,
      avcBaseAtQ,
      avcShockAtQ,
      minAvcBase: minBase.minAVC,
      minAvcShock: minShock.minAVC,
      minAtcBase: minBase.minATC,
      minAtcShock: minShock.minATC,
      priceBase,
      priceShock,
      qOptBase,
      qOptShock,
      deltaQOpt,
      profitBaseOpt,
      profitShockOpt,
      deltaProfit,
      laborDirectDelta,
      matDirectDelta,
      energyDirectDelta,
      techFrictionDelta,
      shutdownTriggered,
    };
  }, [baselineParams, shockedParams, inspectQ, priceRegime, fixedPrice]);

  // Generate SVG curve coordinates
  const chartGeometry = useMemo(() => {
    const width = 620;
    const height = 370;
    const pad = { top: 24, right: 32, bottom: 48, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxQ = 70;
    const qSamples: number[] = [];
    for (let q = 2; q <= maxQ; q += 2) {
      qSamples.push(q);
    }

    const baseMcPts = qSamples.map((q) => ({ q, y: getMarginalCost(q, baselineParams) }));
    const shockMcPts = qSamples.map((q) => ({ q, y: getMarginalCost(q, shockedParams) }));
    const baseAvcPts = qSamples.map((q) => ({ q, y: getAverageVariableCost(q, baselineParams) }));
    const shockAvcPts = qSamples.map((q) => ({ q, y: getAverageVariableCost(q, shockedParams) }));

    const allY = [
      ...baseMcPts.map((p) => p.y),
      ...shockMcPts.map((p) => p.y),
      analysis.priceBase,
      analysis.priceShock,
      100,
    ];
    const maxY = Math.min(240, Math.max(110, Math.ceil(Math.max(...allY) / 10) * 10 + 10));

    const xScale = (q: number) => pad.left + (q / maxQ) * plotW;
    const yScale = (val: number) => pad.top + plotH - (Math.min(maxY, Math.max(0, val)) / maxY) * plotH;

    const toPath = (pts: { q: number; y: number }[]) =>
      pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(p.q).toFixed(1)} ${yScale(p.y).toFixed(1)}`)
        .join(' ');

    const yTicks: number[] = [];
    const stepY = maxY <= 140 ? 20 : maxY <= 200 ? 30 : 40;
    for (let y = 0; y <= maxY; y += stepY) {
      yTicks.push(y);
    }

    const xTicks = [0, 10, 20, 30, 40, 50, 60, 70];

    return {
      width,
      height,
      pad,
      plotW,
      plotH,
      maxQ,
      maxY,
      xScale,
      yScale,
      yTicks,
      xTicks,
      baseMcPath: toPath(baseMcPts),
      shockMcPath: toPath(shockMcPts),
      baseAvcPath: toPath(baseAvcPts),
      shockAvcPath: toPath(shockAvcPts),
    };
  }, [baselineParams, shockedParams, analysis.priceBase, analysis.priceShock]);

  const applyPreset = (preset: ShockPreset) => {
    setActivePresetId(preset.id);
    setMaterialShockPct(preset.materialPct);
    setEnergyShockPct(preset.energyPct);
    setWageShockPct(preset.wagePct);
    setEfficiencyShockPct(preset.efficiencyPct);
  };

  const handleResetAll = () => {
    setBaseWage(DEFAULT_PARAMS.wageRate);
    setBaseMaterial(DEFAULT_PARAMS.materialCost);
    setBaseEnergy(DEFAULT_PARAMS.energyCost);
    setBaseTech(DEFAULT_PARAMS.techEfficiency);
    setMaterialShockPct(0);
    setEnergyShockPct(0);
    setWageShockPct(0);
    setEfficiencyShockPct(0);
    setActivePresetId('baseline');
    setInspectQ(35);
    setFixedPrice(72);
  };

  const handleChartClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * chartGeometry.width;
    const rawQ =
      ((clickX - chartGeometry.pad.left) / chartGeometry.plotW) * chartGeometry.maxQ;
    const clampedQ = Math.max(2, Math.min(70, Math.round(rawQ)));
    setInspectQ(clampedQ);
  };

  const isCostIncrease = analysis.deltaMcAtQ > 0.05;
  const isCostDecrease = analysis.deltaMcAtQ < -0.05;
  const shockColorStroke = isCostIncrease
    ? '#dc2626'
    : isCostDecrease
    ? '#059669'
    : '#4f46e5';

  const attributionChannels = [
    {
      label: 'Raw Materials (m / A)',
      delta: analysis.matDirectDelta,
      colorClass: 'bg-amber-600',
    },
    {
      label: 'Energy & Freight (e)',
      delta: analysis.energyDirectDelta,
      colorClass: 'bg-rose-600',
    },
    {
      label: 'Labor Wages (0.4w / A)',
      delta: analysis.laborDirectDelta,
      colorClass: 'bg-indigo-600',
    },
    {
      label: 'Logistics Friction (A)',
      delta: analysis.techFrictionDelta,
      colorClass: 'bg-slate-600',
    },
  ];

  const maxAbsChannel = Math.max(
    1,
    ...attributionChannels.map((c) => Math.abs(c.delta))
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
      {/* Header & Regime Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-rose-700">Supply Chain Shock Lab</span>
              <span aria-hidden="true">·</span>
              <span>Immediate Marginal Cost Shift Simulator</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Resource Price Shock &amp; Marginal Cost Curve Calculator
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setPriceRegime('fixed_price')}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                priceRegime === 'fixed_price'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Immediate (Fixed Price)
            </button>
            <button
              type="button"
              onClick={() => setPriceRegime('market_clearing')}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                priceRegime === 'market_clearing'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Market-Adjusted (Oligopoly)
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Preset Shock Scenario Buttons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">
            Sudden Supply Chain Shock Presets:
          </span>
          <span className="text-slate-500">
            {SHOCK_PRESETS.find((p) => p.id === activePresetId)?.summary ??
              'Custom supply chain shock parameters active.'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SHOCK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activePresetId === preset.id
                  ? 'border-slate-900 bg-slate-900 text-white font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Educational Sandbox Layout: Left/Top Interactive Chart (60%), Right/Bottom Controls (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Dual Marginal Cost Curve Stage */}
        <div className="lg:col-span-7 space-y-4">
          {/* 4 Immediate Impact Readouts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] text-slate-500 block">
                Immediate ΔMC at q={analysis.safeQ}
              </span>
              <span
                className={`font-mono tabular-nums text-lg font-bold flex items-center gap-1 ${
                  isCostIncrease
                    ? 'text-rose-700'
                    : isCostDecrease
                    ? 'text-emerald-700'
                    : 'text-slate-900'
                }`}
              >
                {isCostIncrease ? (
                  <TrendingUp className="h-4 w-4 shrink-0" />
                ) : isCostDecrease ? (
                  <TrendingDown className="h-4 w-4 shrink-0" />
                ) : null}
                <span>
                  {analysis.deltaMcAtQ >= 0 ? '+' : '-'}$
                  {Math.abs(analysis.deltaMcAtQ).toFixed(2)}
                </span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                ${analysis.mcBaseAtQ.toFixed(1)} → ${analysis.mcShockAtQ.toFixed(1)} (
                {analysis.pctMcChange >= 0 ? '+' : ''}
                {analysis.pctMcChange.toFixed(1)}%)
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] text-slate-500 block">
                Base Variable Floor (c₁)
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-slate-900 block">
                {analysis.deltaC1 >= 0 ? '+' : '-'}${Math.abs(analysis.deltaC1).toFixed(2)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                ${analysis.c1Base.toFixed(1)} → ${analysis.c1Shock.toFixed(1)}/u
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] text-slate-500 block">
                Optimal Output Shift (q*)
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-indigo-700 block">
                {analysis.deltaQOpt >= 0 ? '+' : ''}
                {analysis.deltaQOpt.toFixed(1)} u
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                {analysis.qOptBase} u → {analysis.qOptShock} u
              </span>
            </div>

            <div
              className={`rounded-xl border p-3 ${
                analysis.shutdownTriggered
                  ? 'border-rose-300 bg-rose-50'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span className="text-[11px] text-slate-600 block">
                Shutdown Floor min(AVC)
              </span>
              <span
                className={`font-mono tabular-nums text-lg font-bold flex items-center gap-1 ${
                  analysis.shutdownTriggered ? 'text-rose-700' : 'text-slate-900'
                }`}
              >
                {analysis.shutdownTriggered && <PowerOff className="h-4 w-4 shrink-0" />}
                <span>${analysis.minAvcShock.toFixed(2)}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                {analysis.shutdownTriggered
                  ? `SHUTDOWN (P=$${analysis.priceShock.toFixed(0)} < AVC)`
                  : `Pre-shock: $${analysis.minAvcBase.toFixed(2)}`}
              </span>
            </div>
          </div>

          {/* Interactive SVG Coordinate Curve Plot */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-500" />
                  <span>Baseline MC₀(q)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <span
                    className="inline-block h-0.5 w-4"
                    style={{ backgroundColor: shockColorStroke }}
                  />
                  <span>Shocked MC₁(q)</span>
                </span>
                {showAvcCurves && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 border-t-2 border-dotted border-amber-600" />
                    <span>AVC₁(q)</span>
                  </span>
                )}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAvcCurves}
                  onChange={(e) => setShowAvcCurves(e.target.checked)}
                  className="rounded border-slate-300 accent-amber-600"
                />
                <span>Show AVC</span>
              </label>
            </div>

            <svg
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              onClick={handleChartClick}
              className="w-full h-auto cursor-crosshair select-none"
              role="img"
              aria-label="Interactive chart comparing baseline and post-shock Marginal Cost curves"
            >
              {/* Grid lines */}
              {chartGeometry.yTicks.map((yt) => (
                <g key={`y-${yt}`}>
                  <line
                    x1={chartGeometry.pad.left}
                    y1={chartGeometry.yScale(yt)}
                    x2={chartGeometry.width - chartGeometry.pad.right}
                    y2={chartGeometry.yScale(yt)}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={chartGeometry.pad.left - 8}
                    y={chartGeometry.yScale(yt) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="ui-monospace, monospace"
                  >
                    ${yt}
                  </text>
                </g>
              ))}

              {chartGeometry.xTicks.map((xt) => (
                <g key={`x-${xt}`}>
                  <line
                    x1={chartGeometry.xScale(xt)}
                    y1={chartGeometry.pad.top}
                    x2={chartGeometry.xScale(xt)}
                    y2={chartGeometry.height - chartGeometry.pad.bottom}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                  <text
                    x={chartGeometry.xScale(xt)}
                    y={chartGeometry.height - chartGeometry.pad.bottom + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="ui-monospace, monospace"
                  >
                    {xt}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line
                x1={chartGeometry.pad.left}
                y1={chartGeometry.pad.top}
                x2={chartGeometry.pad.left}
                y2={chartGeometry.height - chartGeometry.pad.bottom}
                stroke="#475569"
                strokeWidth="1.5"
              />
              <line
                x1={chartGeometry.pad.left}
                y1={chartGeometry.height - chartGeometry.pad.bottom}
                x2={chartGeometry.width - chartGeometry.pad.right}
                y2={chartGeometry.height - chartGeometry.pad.bottom}
                stroke="#475569"
                strokeWidth="1.5"
              />

              {/* Axis Labels */}
              <text
                x={16}
                y={chartGeometry.pad.top + chartGeometry.plotH / 2}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#334155"
                transform={`rotate(-90 16 ${chartGeometry.pad.top + chartGeometry.plotH / 2})`}
              >
                Cost &amp; Price ($ / unit)
              </text>
              <text
                x={chartGeometry.pad.left + chartGeometry.plotW / 2}
                y={chartGeometry.height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#334155"
              >
                Firm Output Quantity (q, units) — click curve to inspect q
              </text>

              {/* Price reference line */}
              <line
                x1={chartGeometry.pad.left}
                y1={chartGeometry.yScale(analysis.priceShock)}
                x2={chartGeometry.width - chartGeometry.pad.right}
                y2={chartGeometry.yScale(analysis.priceShock)}
                stroke="#2563eb"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={chartGeometry.width - chartGeometry.pad.right - 4}
                y={chartGeometry.yScale(analysis.priceShock) - 6}
                textAnchor="end"
                fontSize="10"
                fontWeight="700"
                fill="#1d4ed8"
              >
                P = ${analysis.priceShock.toFixed(0)}/u
              </text>

              {/* Baseline & Shocked AVC Curves */}
              {showAvcCurves && (
                <>
                  <path
                    d={chartGeometry.baseAvcPath}
                    fill="none"
                    stroke="#d97706"
                    strokeOpacity="0.4"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  <path
                    d={chartGeometry.shockAvcPath}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="2"
                    strokeDasharray="2 3"
                  />
                </>
              )}

              {/* Baseline MC0 */}
              <path
                d={chartGeometry.baseMcPath}
                fill="none"
                stroke="#64748b"
                strokeWidth="2.2"
                strokeDasharray="6 4"
              />
              <text
                x={chartGeometry.xScale(66)}
                y={Math.max(chartGeometry.pad.top + 12, chartGeometry.yScale(getMarginalCost(66, baselineParams)) + 14)}
                fontSize="11"
                fontWeight="700"
                fill="#475569"
              >
                MC₀
              </text>

              {/* Post-Shock MC1 */}
              <path
                d={chartGeometry.shockMcPath}
                fill="none"
                stroke={shockColorStroke}
                strokeWidth="3"
              />
              <text
                x={chartGeometry.xScale(64)}
                y={Math.max(chartGeometry.pad.top + 12, chartGeometry.yScale(getMarginalCost(64, shockedParams)) - 8)}
                fontSize="11"
                fontWeight="800"
                fill={shockColorStroke}
              >
                MC₁
              </text>

              {/* Vertical Shift Indicator at Inspected Output q */}
              <line
                x1={chartGeometry.xScale(analysis.safeQ)}
                y1={chartGeometry.pad.top}
                x2={chartGeometry.xScale(analysis.safeQ)}
                y2={chartGeometry.height - chartGeometry.pad.bottom}
                stroke="#cbd5e1"
                strokeWidth="1"
              />
              <line
                x1={chartGeometry.xScale(analysis.safeQ)}
                y1={chartGeometry.yScale(analysis.mcBaseAtQ)}
                x2={chartGeometry.xScale(analysis.safeQ)}
                y2={chartGeometry.yScale(analysis.mcShockAtQ)}
                stroke={shockColorStroke}
                strokeWidth="3"
              />
              <circle
                cx={chartGeometry.xScale(analysis.safeQ)}
                cy={chartGeometry.yScale(analysis.mcBaseAtQ)}
                r="4.5"
                fill="#ffffff"
                stroke="#475569"
                strokeWidth="2"
              />
              <circle
                cx={chartGeometry.xScale(analysis.safeQ)}
                cy={chartGeometry.yScale(analysis.mcShockAtQ)}
                r="5"
                fill={shockColorStroke}
                stroke="#ffffff"
                strokeWidth="1.5"
              />

              {/* Callout badge near inspected q */}
              {Math.abs(analysis.deltaMcAtQ) >= 0.5 && (
                <g>
                  <rect
                    x={Math.min(
                      chartGeometry.width - chartGeometry.pad.right - 108,
                      chartGeometry.xScale(analysis.safeQ) + 10
                    )}
                    y={
                      (chartGeometry.yScale(analysis.mcBaseAtQ) +
                        chartGeometry.yScale(analysis.mcShockAtQ)) /
                        2 -
                      12
                    }
                    width="102"
                    height="22"
                    rx="5"
                    fill="#0f172a"
                  />
                  <text
                    x={
                      Math.min(
                        chartGeometry.width - chartGeometry.pad.right - 108,
                        chartGeometry.xScale(analysis.safeQ) + 10
                      ) + 51
                    }
                    y={
                      (chartGeometry.yScale(analysis.mcBaseAtQ) +
                        chartGeometry.yScale(analysis.mcShockAtQ)) /
                        2 +
                      3
                    }
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#ffffff"
                    fontFamily="ui-monospace, monospace"
                  >
                    ΔMC {analysis.deltaMcAtQ >= 0 ? '+' : '-'}$
                    {Math.abs(analysis.deltaMcAtQ).toFixed(1)}
                  </text>
                </g>
              )}

              {/* Optimal q* markers on baseline vs shocked */}
              {analysis.qOptBase > 0 && (
                <g>
                  <line
                    x1={chartGeometry.xScale(analysis.qOptBase)}
                    y1={chartGeometry.yScale(analysis.priceBase)}
                    x2={chartGeometry.xScale(analysis.qOptBase)}
                    y2={chartGeometry.height - chartGeometry.pad.bottom}
                    stroke="#64748b"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chartGeometry.xScale(analysis.qOptBase)}
                    y={chartGeometry.height - chartGeometry.pad.bottom - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#475569"
                  >
                    q*₀={analysis.qOptBase}
                  </text>
                </g>
              )}

              {analysis.qOptShock > 0 && analysis.qOptShock !== analysis.qOptBase && (
                <g>
                  <line
                    x1={chartGeometry.xScale(analysis.qOptShock)}
                    y1={chartGeometry.yScale(analysis.priceShock)}
                    x2={chartGeometry.xScale(analysis.qOptShock)}
                    y2={chartGeometry.height - chartGeometry.pad.bottom}
                    stroke={shockColorStroke}
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chartGeometry.xScale(analysis.qOptShock)}
                    y={chartGeometry.height - chartGeometry.pad.bottom - 18}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill={shockColorStroke}
                  >
                    q*₁={analysis.qOptShock}
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Shock Attribution Breakdown & Live Calculus */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  Cost-Shift Channel Attribution (Δc₁)
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-800">
                  Total: {analysis.deltaC1 >= 0 ? '+' : '-'}${Math.abs(analysis.deltaC1).toFixed(2)}/u
                </span>
              </div>

              <div className="space-y-2">
                {attributionChannels.map((ch) => {
                  const pctBar = Math.min(100, (Math.abs(ch.delta) / maxAbsChannel) * 100);
                  return (
                    <div key={ch.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-700 font-medium">{ch.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {ch.delta >= 0 ? '+' : '-'}${Math.abs(ch.delta).toFixed(2)}
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 100 5"
                        preserveAspectRatio="none"
                        className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden"
                        aria-hidden="true"
                      >
                        <rect
                          x={0}
                          y={0}
                          width={pctBar}
                          height={5}
                          className={
                            ch.delta > 0.05
                              ? 'fill-rose-600'
                              : ch.delta < -0.05
                              ? 'fill-emerald-600'
                              : 'fill-slate-400'
                          }
                        />
                      </svg>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <span className="font-bold text-slate-900 block">
                Marginal Cost Calculus Derivation
              </span>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5 font-mono tabular-nums text-[11px] space-y-1">
                <div className="text-slate-600">
                  MC₀({analysis.safeQ}) = {analysis.c1Base.toFixed(1)} −{' '}
                  {(2 * baselineParams.quadraticCostCoeff).toFixed(2)}q +{' '}
                  {((3 * baselineParams.cubicCostCoeff) / Math.max(0.2, baselineParams.techEfficiency)).toFixed(4)}q² ={' '}
                  <strong className="text-slate-900">${analysis.mcBaseAtQ.toFixed(2)}</strong>
                </div>
                <div className="text-slate-800">
                  MC₁({analysis.safeQ}) = {analysis.c1Shock.toFixed(1)} −{' '}
                  {(2 * shockedParams.quadraticCostCoeff).toFixed(2)}q +{' '}
                  {((3 * shockedParams.cubicCostCoeff) / Math.max(0.2, shockedParams.techEfficiency)).toFixed(4)}q² ={' '}
                  <strong style={{ color: shockColorStroke }}>
                    ${analysis.mcShockAtQ.toFixed(2)}
                  </strong>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {analysis.shutdownTriggered
                  ? `Critical Alert: The shock pushed minimum AVC ($${analysis.minAvcShock.toFixed(
                      2
                    )}) above price ($${analysis.priceShock.toFixed(
                      2
                    )}), forcing immediate short-run shutdown (q* = 0).`
                  : isCostIncrease
                  ? `Rising resource costs lift c₁ by $${analysis.deltaC1.toFixed(
                      2
                    )}/u and shift MC upward. Operating profit at q* changes by ${
                      analysis.deltaProfit >= 0 ? '+' : '-'
                    }$${Math.abs(analysis.deltaProfit).toFixed(0)}.`
                  : isCostDecrease
                  ? `Falling input prices lower MC by $${Math.abs(analysis.deltaMcAtQ).toFixed(
                      2
                    )}/u at q=${analysis.safeQ}, expanding profitable capacity.`
                  : 'Adjust any supply chain shock slider to simulate immediate marginal cost displacement.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Control Deck (40%) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Shock Percentage Sliders */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-rose-700" />
                <span className="text-sm font-bold text-slate-900">
                  1. Supply Chain Shock Magnitude
                </span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                % Δ from Baseline
              </span>
            </div>

            {/* Materials Shock */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="shock-material" className="font-semibold text-slate-800">
                  Raw Materials &amp; Components (m)
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {materialShockPct >= 0 ? '+' : ''}
                  {materialShockPct}% (${baseMaterial} → ${shockedParams.materialCost.toFixed(1)}/u)
                </span>
              </div>
              <input
                id="shock-material"
                type="range"
                min={-60}
                max={150}
                step={5}
                value={materialShockPct}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setMaterialShockPct(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-rose-600"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>-60% Glut</span>
                <span>0%</span>
                <span>+150% Scarcity</span>
              </div>
            </div>

            {/* Energy & Freight Shock */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="shock-energy" className="font-semibold text-slate-800">
                  Industrial Energy &amp; Freight (e)
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {energyShockPct >= 0 ? '+' : ''}
                  {energyShockPct}% (${baseEnergy} → ${shockedParams.energyCost.toFixed(1)}/u)
                </span>
              </div>
              <input
                id="shock-energy"
                type="range"
                min={-60}
                max={200}
                step={5}
                value={energyShockPct}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setEnergyShockPct(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>-60% Relief</span>
                <span>0%</span>
                <span>+200% Embargo</span>
              </div>
            </div>

            {/* Wage Shock */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="shock-wage" className="font-semibold text-slate-800">
                  Manufacturing Labor Wage (w)
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {wageShockPct >= 0 ? '+' : ''}
                  {wageShockPct}% (${baseWage} → ${shockedParams.wageRate.toFixed(1)}/hr)
                </span>
              </div>
              <input
                id="shock-wage"
                type="range"
                min={-30}
                max={100}
                step={5}
                value={wageShockPct}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setWageShockPct(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>-30%</span>
                <span>0%</span>
                <span>+100% Strike/Overtime</span>
              </div>
            </div>

            {/* Supply Chain Throughput Friction */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="shock-eff" className="font-semibold text-slate-800">
                  Logistics Throughput / Productivity (A)
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {efficiencyShockPct >= 0 ? '+' : ''}
                  {efficiencyShockPct}% (A: {baseTech.toFixed(2)} → {shockedParams.techEfficiency.toFixed(2)})
                </span>
              </div>
              <input
                id="shock-eff"
                type="range"
                min={-35}
                max={35}
                step={5}
                value={efficiencyShockPct}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setEfficiencyShockPct(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-700"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>-35% Bottleneck</span>
                <span>0%</span>
                <span>+35% Expedited</span>
              </div>
            </div>
          </div>

          {/* Output Inspection & Baseline Calibration */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Gauge className="h-4 w-4 text-indigo-700" />
              <span className="text-sm font-bold text-slate-900">
                2. Inspect Output &amp; Baseline Costs
              </span>
            </div>

            {/* Inspect Output q */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="inspect-q" className="font-semibold text-slate-700">
                  Inspected Output Quantity (q)
                </label>
                <span className="font-mono tabular-nums font-bold text-indigo-700">
                  {analysis.safeQ} units
                </span>
              </div>
              <input
                id="inspect-q"
                type="range"
                min={2}
                max={70}
                step={1}
                value={analysis.safeQ}
                onChange={(e) => setInspectQ(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
            </div>

            {/* Fixed Price Slider when in Immediate Fixed-Price Regime */}
            {priceRegime === 'fixed_price' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="fixed-price" className="font-semibold text-slate-700">
                    Prevailing Short-Run Market Price (P)
                  </label>
                  <span className="font-mono tabular-nums font-bold text-blue-700">
                    ${fixedPrice}/unit
                  </span>
                </div>
                <input
                  id="fixed-price"
                  type="range"
                  min={25}
                  max={135}
                  step={1}
                  value={fixedPrice}
                  onChange={(e) => setFixedPrice(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
                />
              </div>
            )}

            {/* Editable Pre-Shock Baseline Inputs */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 block">Base Material ($)</span>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={baseMaterial}
                  onChange={(e) => setBaseMaterial(Math.max(2, Math.min(60, Number(e.target.value) || 2)))}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono tabular-nums text-xs text-slate-900"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 block">Base Energy ($)</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={baseEnergy}
                  onChange={(e) => setBaseEnergy(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono tabular-nums text-xs text-slate-900"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-500 block">Base Wage ($/hr)</span>
                <input
                  type="number"
                  min={8}
                  max={70}
                  value={baseWage}
                  onChange={(e) => setBaseWage(Math.max(8, Math.min(70, Number(e.target.value) || 8)))}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono tabular-nums text-xs text-slate-900"
                />
              </label>
            </div>

            {/* Shutdown Warning Banner */}
            {analysis.shutdownTriggered && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">Immediate Shutdown Threshold Breached</strong>
                  <span>
                    Post-shock min(AVC) = ${analysis.minAvcShock.toFixed(2)} exceeds price $
                    {analysis.priceShock.toFixed(2)}. Firm minimizes losses by halting production (q* = 0).
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
