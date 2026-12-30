import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  RefreshCw,
  SlidersHorizontal,
  TrendingUp,
  Info,
} from 'lucide-react';
import { SimulationParams } from '../types/economics';
import {
  calculatePriceElasticityOfSupply,
  getMinCostThresholds,
  getSpotSupplyMultiplier,
  getSupplyQuantityAtPrice,
} from '../utils/economicMath';

interface PesCalculatorProps {
  params: SimulationParams;
  currentMarketPrice: number;
}

export const PesCalculator: React.FC<PesCalculatorProps> = ({
  params,
  currentMarketPrice,
}) => {
  const [sourceMode, setSourceMode] = useState<'live' | 'custom'>('live');
  const [supplyScope, setSupplyScope] = useState<'firm' | 'market'>('firm');

  // Price sliders for live Sandbox supply curve
  const [p1, setP1] = useState<number>(() => Math.max(25, Math.round(currentMarketPrice * 0.85)));
  const [p2, setP2] = useState<number>(() => Math.max(35, Math.round(currentMarketPrice * 1.15)));

  // Custom manual worksheet inputs
  const [customP1, setCustomP1] = useState<number>(60);
  const [customQ1, setCustomQ1] = useState<number>(28);
  const [customP2, setCustomP2] = useState<number>(78);
  const [customQ2, setCustomQ2] = useState<number>(40);

  // Keep live prices reasonable when user clicks Reset in Sandbox
  useEffect(() => {
    setP1((prev) => (prev < 15 || prev > 180 ? Math.max(25, Math.round(currentMarketPrice * 0.85)) : prev));
    setP2((prev) => (prev < 15 || prev > 180 ? Math.max(35, Math.round(currentMarketPrice * 1.15)) : prev));
  }, [currentMarketPrice]);

  const shutdownPrice = useMemo(() => {
    const spotMult = getSpotSupplyMultiplier(params);
    const { minAVC } = getMinCostThresholds(params);
    return Number((minAVC / spotMult).toFixed(2));
  }, [params]);

  const liveQuantities = useMemo(() => {
    const q1 = getSupplyQuantityAtPrice(p1, params, supplyScope);
    const q2 = getSupplyQuantityAtPrice(p2, params, supplyScope);

    // Point elasticity at P1 via central finite difference
    const eps = 0.5;
    const qLow = getSupplyQuantityAtPrice(Math.max(1, p1 - eps), params, supplyScope);
    const qHigh = getSupplyQuantityAtPrice(p1 + eps, params, supplyScope);
    const dQdP = (qHigh - qLow) / (2 * eps);
    const pointPes = q1 > 0 ? Number(((dQdP * p1) / q1).toFixed(2)) : null;

    return { q1, q2, pointPes };
  }, [p1, p2, params, supplyScope]);

  const activePoints =
    sourceMode === 'live'
      ? { p1, q1: liveQuantities.q1, p2, q2: liveQuantities.q2 }
      : { p1: customP1, q1: customQ1, p2: customP2, q2: customQ2 };

  const pesResult = useMemo(
    () =>
      calculatePriceElasticityOfSupply(
        activePoints.p1,
        activePoints.q1,
        activePoints.p2,
        activePoints.q2
      ),
    [activePoints]
  );

  // Build SVG curve & coordinates
  const svgData = useMemo(() => {
    const W = 420;
    const H = 220;
    const padL = 44;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxP = Math.max(140, activePoints.p1 * 1.25, activePoints.p2 * 1.25);

    const curvePoints: { q: number; p: number }[] = [];
    let maxCurveQ = Math.max(10, activePoints.q1 * 1.25, activePoints.q2 * 1.25);

    if (sourceMode === 'live') {
      const stepP = Math.max(4, Math.round(maxP / 28));
      for (let price = Math.max(5, Math.floor(shutdownPrice)); price <= maxP; price += stepP) {
        const qVal = getSupplyQuantityAtPrice(price, params, supplyScope);
        curvePoints.push({ q: qVal, p: price });
        if (qVal > maxCurveQ) maxCurveQ = qVal;
      }
    }

    const maxQ = Math.max(15, Math.ceil(maxCurveQ * 1.1));

    const toX = (q: number) => padL + (Math.min(maxQ, Math.max(0, q)) / maxQ) * plotW;
    const toY = (p: number) => padT + plotH - (Math.min(maxP, Math.max(0, p)) / maxP) * plotH;

    const pathD =
      curvePoints.length > 1
        ? curvePoints
            .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.q).toFixed(1)} ${toY(pt.p).toFixed(1)}`)
            .join(' ')
        : `M ${toX(activePoints.q1).toFixed(1)} ${toY(activePoints.p1).toFixed(1)} L ${toX(activePoints.q2).toFixed(1)} ${toY(activePoints.p2).toFixed(1)}`;

    return {
      W,
      H,
      padL,
      padT,
      plotW,
      plotH,
      maxP,
      maxQ,
      pathD,
      x1: toX(activePoints.q1),
      y1: toY(activePoints.p1),
      x2: toX(activePoints.q2),
      y2: toY(activePoints.p2),
      shutdownY: toY(shutdownPrice),
    };
  }, [activePoints, sourceMode, params, supplyScope, shutdownPrice]);

  const badgeTone = useMemo(() => {
    switch (pesResult.classification) {
      case 'Elastic':
      case 'Perfectly Elastic':
        return 'bg-emerald-100 text-emerald-900 border-emerald-200';
      case 'Unit Elastic':
        return 'bg-indigo-100 text-indigo-900 border-indigo-200';
      case 'Inelastic':
      case 'Perfectly Inelastic':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      default:
        return 'bg-rose-100 text-rose-900 border-rose-200';
    }
  }, [pesResult.classification]);

  const handleSyncPriceAndShock = (pct: number) => {
    const baseP = Math.max(20, Math.round(currentMarketPrice));
    const nextP = Math.max(15, Math.min(180, Math.round(baseP * (1 + pct))));
    setP1(baseP);
    setP2(nextP);
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              Supply Responsiveness Lab
            </span>
            <h3 className="text-base font-black text-slate-900">
              Interactive Price Elasticity of Supply (PES) Calculator
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Source Mode Switch */}
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSourceMode('live')}
              className={`rounded-md px-3 py-1.5 transition-all cursor-pointer ${
                sourceMode === 'live'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Sandbox Curve
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('custom')}
              className={`rounded-md px-3 py-1.5 transition-all cursor-pointer ${
                sourceMode === 'custom'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom P &amp; Q Inputs
            </button>
          </div>

          {sourceMode === 'live' && (
            <div className="flex rounded-lg bg-teal-50/80 border border-teal-200 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSupplyScope('firm')}
                className={`rounded-md px-2.5 py-1 transition-all cursor-pointer ${
                  supplyScope === 'firm'
                    ? 'bg-teal-700 text-white shadow-2xs font-bold'
                    : 'text-teal-800 hover:text-teal-950'
                }`}
              >
                Firm (q)
              </button>
              <button
                type="button"
                onClick={() => setSupplyScope('market')}
                className={`rounded-md px-2.5 py-1 transition-all cursor-pointer ${
                  supplyScope === 'market'
                    ? 'bg-teal-700 text-white shadow-2xs font-bold'
                    : 'text-teal-800 hover:text-teal-950'
                }`}
              >
                Market ({params.numCompetitors} firms)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Controls & Midpoint Calculation */}
        <div className="lg:col-span-6 space-y-4">
          {sourceMode === 'live' ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600" />
                  Test Price Change (P₁ &rarr; P₂)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSyncPriceAndShock(0.15)}
                    className="rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-bold text-teal-800 hover:bg-teal-100 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3 inline mr-1" />
                    Sync P* (+15%)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSyncPriceAndShock(-0.15)}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Sync P* (-15%)
                  </button>
                </div>
              </div>

              {/* Price P1 */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Initial Price (P₁):</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-slate-900">${p1}</span>
                    <span className="text-slate-400">&rarr;</span>
                    <span className="font-bold text-teal-700">
                      Q₁ = {liveQuantities.q1.toFixed(1)} u
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={1}
                  value={p1}
                  onChange={(e) => setP1(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-800"
                />
              </div>

              {/* Price P2 */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">New Price (P₂):</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-slate-900">${p2}</span>
                    <span className="text-slate-400">&rarr;</span>
                    <span className="font-bold text-indigo-700">
                      Q₂ = {liveQuantities.q2.toFixed(1)} u
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={1}
                  value={p2}
                  onChange={(e) => setP2(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-600">
                <span>
                  Shutdown floor min(AVC):{' '}
                  <strong className="font-mono text-rose-700">${shutdownPrice.toFixed(2)}</strong>
                </span>
                <span>
                  Tech A = <strong className="font-mono">{params.techEfficiency.toFixed(2)}x</strong> ·
                  Firms N = <strong className="font-mono">{params.numCompetitors}</strong>
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700 block">
                Enter Custom Price &amp; Quantity Coordinates
              </span>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <span className="font-bold text-teal-800 block">Point 1 (Baseline)</span>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Price P₁ ($)</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={customP1}
                      onChange={(e) => setCustomP1(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Quantity Supplied Q₁</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={customQ1}
                      onChange={(e) => setCustomQ1(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs font-bold"
                    />
                  </label>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <span className="font-bold text-indigo-800 block">Point 2 (New Price)</span>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Price P₂ ($)</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={customP2}
                      onChange={(e) => setCustomP2(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Quantity Supplied Q₂</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={customQ2}
                      onChange={(e) => setCustomQ2(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs font-bold"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Readout Cards */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3">
              <span className="text-[11px] font-semibold text-teal-900 block">
                Midpoint PES (Eₛ)
              </span>
              <span className="font-mono text-2xl font-black text-teal-800">
                {pesResult.isInfinite
                  ? '∞'
                  : pesResult.pes !== null
                  ? pesResult.pes.toFixed(2)
                  : 'N/A'}
              </span>
              <span className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${badgeTone}`}>
                {pesResult.classification}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-600 block">%Δ Quantity (Midpoint)</span>
              <span className="font-mono text-lg font-black text-slate-900">
                {pesResult.pctChangeQ !== null
                  ? `${pesResult.pctChangeQ >= 0 ? '+' : ''}${pesResult.pctChangeQ.toFixed(1)}%`
                  : '—'}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                ΔQ = {pesResult.deltaQ >= 0 ? '+' : ''}{pesResult.deltaQ.toFixed(1)} u
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-600 block">%Δ Price (Midpoint)</span>
              <span className="font-mono text-lg font-black text-slate-900">
                {pesResult.pctChangeP !== null
                  ? `${pesResult.pctChangeP >= 0 ? '+' : ''}${pesResult.pctChangeP.toFixed(1)}%`
                  : '—'}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                ΔP = {pesResult.deltaP >= 0 ? '+$' : '-$'}{Math.abs(pesResult.deltaP).toFixed(1)}
              </span>
            </div>
          </div>

          {/* Step-by-Step Midpoint Formula Derivation */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Midpoint Arc Elasticity Derivation</span>
              {sourceMode === 'live' && liveQuantities.pointPes !== null && (
                <span className="font-mono text-[11px] font-semibold text-indigo-700">
                  Point PES at P₁ = {liveQuantities.pointPes.toFixed(2)}
                </span>
              )}
            </div>
            <div className="font-mono text-[11px] text-slate-700 space-y-1 bg-white rounded-lg border border-slate-200 p-2.5">
              <div>
                %ΔQ = ({activePoints.q2.toFixed(1)} − {activePoints.q1.toFixed(1)}) /{' '}
                {pesResult.avgQ.toFixed(1)} ={' '}
                <strong>
                  {pesResult.pctChangeQ !== null ? `${pesResult.pctChangeQ.toFixed(2)}%` : 'N/A'}
                </strong>
              </div>
              <div>
                %ΔP = (${activePoints.p2.toFixed(1)} − ${activePoints.p1.toFixed(1)}) / $
                {pesResult.avgP.toFixed(1)} ={' '}
                <strong>
                  {pesResult.pctChangeP !== null ? `${pesResult.pctChangeP.toFixed(2)}%` : 'N/A'}
                </strong>
              </div>
              <div className="text-teal-800 pt-0.5 border-t border-slate-100">
                PES = %ΔQ / %ΔP ={' '}
                <strong>
                  {pesResult.isInfinite
                    ? '∞'
                    : pesResult.pes !== null
                    ? pesResult.pes.toFixed(2)
                    : 'Undefined (Set P₁ ≠ P₂ and ensure P ≥ min AVC)'}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Visual Responsiveness Chart & Determinants Insight */}
        <div className="lg:col-span-6 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-teal-600" />
                <span>
                  {sourceMode === 'live'
                    ? supplyScope === 'market'
                      ? 'Market Supply Curve Responsiveness'
                      : 'Firm Supply Curve (MC ≥ min AVC) Responsiveness'
                    : 'Price-Quantity Segment Slope'}
                </span>
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                Flatter curve = higher PES
              </span>
            </div>

            <svg
              viewBox={`0 0 ${svgData.W} ${svgData.H}`}
              className="w-full h-auto"
              role="img"
              aria-label="Supply responsiveness diagram showing price change and quantity supplied response"
            >
              {/* Grid lines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = svgData.padT + svgData.plotH * (1 - frac);
                const x = svgData.padL + svgData.plotW * frac;
                return (
                  <g key={frac}>
                    <line
                      x1={svgData.padL}
                      y1={y}
                      x2={svgData.padL + svgData.plotW}
                      y2={y}
                      stroke="#f1f5f9"
                      strokeWidth="1"
                    />
                    <line
                      x1={x}
                      y1={svgData.padT}
                      x2={x}
                      y2={svgData.padT + svgData.plotH}
                      stroke="#f1f5f9"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              {/* Axes */}
              <line
                x1={svgData.padL}
                y1={svgData.padT}
                x2={svgData.padL}
                y2={svgData.padT + svgData.plotH}
                stroke="#64748b"
                strokeWidth="1.5"
              />
              <line
                x1={svgData.padL}
                y1={svgData.padT + svgData.plotH}
                x2={svgData.padL + svgData.plotW}
                y2={svgData.padT + svgData.plotH}
                stroke="#64748b"
                strokeWidth="1.5"
              />

              {/* Shutdown threshold line in live mode */}
              {sourceMode === 'live' && (
                <line
                  x1={svgData.padL}
                  y1={svgData.shutdownY}
                  x2={svgData.padL + svgData.plotW}
                  y2={svgData.shutdownY}
                  stroke="#f43f5e"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />
              )}

              {/* Delta highlight box between Point 1 and Point 2 */}
              <rect
                x={Math.min(svgData.x1, svgData.x2)}
                y={Math.min(svgData.y1, svgData.y2)}
                width={Math.max(2, Math.abs(svgData.x2 - svgData.x1))}
                height={Math.max(2, Math.abs(svgData.y2 - svgData.y1))}
                fill="#14b8a6"
                fillOpacity="0.12"
              />

              {/* Supply Curve */}
              <path
                d={svgData.pathD}
                fill="none"
                stroke="#0f766e"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Dashed projection lines */}
              <line
                x1={svgData.padL}
                y1={svgData.y1}
                x2={svgData.x1}
                y2={svgData.y1}
                stroke="#0d9488"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1={svgData.x1}
                y1={svgData.y1}
                x2={svgData.x1}
                y2={svgData.padT + svgData.plotH}
                stroke="#0d9488"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1={svgData.padL}
                y1={svgData.y2}
                x2={svgData.x2}
                y2={svgData.y2}
                stroke="#4f46e5"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1={svgData.x2}
                y1={svgData.y2}
                x2={svgData.x2}
                y2={svgData.padT + svgData.plotH}
                stroke="#4f46e5"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              {/* Points 1 and 2 */}
              <circle cx={svgData.x1} cy={svgData.y1} r="5" fill="#0f766e" stroke="#fff" strokeWidth="1.5" />
              <circle cx={svgData.x2} cy={svgData.y2} r="5" fill="#4f46e5" stroke="#fff" strokeWidth="1.5" />

              {/* Point labels */}
              <text
                x={Math.min(svgData.W - 115, svgData.x1 + 8)}
                y={Math.max(svgData.padT + 12, svgData.y1 - 6)}
                fontSize="10"
                fontWeight="700"
                fill="#0f766e"
              >
                P₁=${activePoints.p1}, Q₁={activePoints.q1.toFixed(1)}
              </text>
              <text
                x={Math.min(svgData.W - 115, svgData.x2 + 8)}
                y={Math.max(svgData.padT + 12, svgData.y2 - 6)}
                fontSize="10"
                fontWeight="700"
                fill="#4f46e5"
              >
                P₂=${activePoints.p2}, Q₂={activePoints.q2.toFixed(1)}
              </text>

              {/* Axis Labels */}
              <text x={svgData.padL - 36} y={svgData.padT + 8} fontSize="10" fontWeight="700" fill="#475569">
                P ($)
              </text>
              <text
                x={svgData.padL + svgData.plotW - 42}
                y={svgData.padT + svgData.plotH + 22}
                fontSize="10"
                fontWeight="700"
                fill="#475569"
              >
                Quantity
              </text>
              <text x={svgData.padL} y={svgData.padT + svgData.plotH + 14} fontSize="9" fill="#94a3b8">
                0
              </text>
              <text
                x={svgData.padL + svgData.plotW - 18}
                y={svgData.padT + svgData.plotH + 14}
                fontSize="9"
                fill="#94a3b8"
              >
                {Math.round(svgData.maxQ)}
              </text>
              <text x={svgData.padL - 28} y={svgData.padT + 20} fontSize="9" fill="#94a3b8">
                ${Math.round(svgData.maxP)}
              </text>
            </svg>
          </div>

          <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3.5 text-xs text-slate-700 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-teal-950">
              <Info className="h-3.5 w-3.5 text-teal-700" />
              <span>Economic Interpretation:</span>
            </div>
            <p className="leading-relaxed text-[11px]">
              {pesResult.classification === 'Elastic' || pesResult.classification === 'Perfectly Elastic'
                ? 'Supply is ELASTIC (PES > 1): Producers can expand output proportionally more than the price increase. Higher technology efficiency (A) or abundant spare capacity flattens marginal cost and boosts elasticity.'
                : pesResult.classification === 'Inelastic' ||
                  pesResult.classification === 'Perfectly Inelastic'
                ? 'Supply is INELASTIC (PES < 1): Output responds sluggishly to price changes because rising marginal costs and capacity bottlenecks steepen the supply curve.'
                : pesResult.classification === 'Unit Elastic'
                ? 'Supply is UNIT ELASTIC (PES ≈ 1): Quantity supplied changes in nearly exact proportion to the percentage change in market price.'
                : 'Select distinct prices above the shutdown threshold (min AVC) — or enter positive custom coordinates — to measure supply elasticity.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
