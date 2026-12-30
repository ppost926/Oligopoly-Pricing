import React, { useMemo } from 'react';
import { SimulationParams, MarketMetrics } from '../types/economics';
import { generateMarketCurvePoints, calculateGameTheoryEquilibria } from '../utils/economicMath';

interface MarketGraphProps {
  params: SimulationParams;
  marketMetrics: MarketMetrics;
  baselineParams?: SimulationParams;
  showBaseline?: boolean;
}

export const MarketGraph: React.FC<MarketGraphProps> = ({
  params,
  marketMetrics,
  baselineParams,
  showBaseline = true,
}) => {
  const width = 580;
  const height = 360;
  const margin = { top: 28, right: 32, bottom: 44, left: 54 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const equilibria = useMemo(() => calculateGameTheoryEquilibria(params), [params]);

  const maxQ = Math.max(
    140,
    Math.ceil(
      Math.max(marketMetrics.equilibriumMarketQuantity, equilibria.bertrand.marketQuantity, 120) / 20
    ) * 20
  );
  const maxP = Math.max(180, params.marketDemandIntercept * 1.05);

  const scaleX = (q: number) => margin.left + (Math.min(maxQ, Math.max(0, q)) / maxQ) * innerWidth;
  const scaleYRaw = (p: number) =>
    margin.top + innerHeight - (Math.max(-20, p) / maxP) * innerHeight;
  const scaleY = (p: number) => margin.top + innerHeight - (Math.min(maxP, Math.max(0, p)) / maxP) * innerHeight;
  const clampLabelX = (x: number, pad = 38) =>
    Math.min(width - margin.right - pad, Math.max(margin.left + pad, x));
  const clampLabelY = (y: number) =>
    Math.min(margin.top + innerHeight - 8, Math.max(margin.top + 12, y));

  const curvePoints = useMemo(() => {
    return generateMarketCurvePoints(params, baselineParams, maxQ, 3);
  }, [params, baselineParams, maxQ]);

  // Market Demand Path
  const demandPath = useMemo(() => {
    return curvePoints.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.demand);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints, maxQ, maxP]);

  // Industry Supply / Aggregate MC Proxy
  const supplyPath = useMemo(() => {
    const validPts = curvePoints.filter((pt) => Number.isFinite(pt.supply) && pt.supply <= maxP * 1.4);
    return validPts.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.supply);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints, maxQ, maxP]);

  // Baseline Supply Path (when comparing shifts)
  const baselineSupplyPath = useMemo(() => {
    if (!showBaseline || !baselineParams) return '';
    const validPts = curvePoints.filter(
      (pt) => pt.baselineSupply !== undefined && Number.isFinite(pt.baselineSupply) && pt.baselineSupply <= maxP * 1.4
    );
    return validPts.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.baselineSupply as number);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints, showBaseline, baselineParams, maxQ, maxP]);

  const eqX = scaleX(marketMetrics.equilibriumMarketQuantity);
  const eqY = scaleY(marketMetrics.equilibriumPrice);

  const xTicks = [0, Math.round(maxQ * 0.25), Math.round(maxQ * 0.5), Math.round(maxQ * 0.75), maxQ];
  const yTicks = [0, 45, 90, 135, 180];

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Oligopoly Market Structure
          </span>
          <h4 className="text-sm font-bold text-slate-800">
            Market Demand &amp; Strategic Equilibria
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1 font-medium text-rose-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600" />
            Market Demand D
          </span>
          <span className="flex items-center gap-1 font-medium text-teal-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-teal-600" />
            Industry MC
          </span>
          <span className="flex items-center gap-1 font-medium text-purple-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-purple-600" />
            Cournot
          </span>
          <span className="flex items-center gap-1 font-medium text-amber-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
            Stackelberg
          </span>
          {showBaseline && baselineParams && (
            <span className="flex items-center gap-1 font-medium text-slate-400">
              <span className="inline-block h-2.5 w-2.5 border border-dashed border-slate-400" />
              S₁ (Baseline)
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full select-none">
        <defs>
          <clipPath id="market-graph-clip">
            <rect x={margin.left} y={margin.top} width={innerWidth} height={innerHeight} />
          </clipPath>
        </defs>
        {/* Grid lines */}
        {xTicks.map((tick) => (
          <g key={`mkt-x-${tick}`}>
            <line
              x1={scaleX(tick)}
              y1={margin.top}
              x2={scaleX(tick)}
              y2={margin.top + innerHeight}
              stroke="#f1f5f9"
              strokeWidth="1"
            />
            <text
              x={scaleX(tick)}
              y={margin.top + innerHeight + 16}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {tick}
            </text>
          </g>
        ))}

        {yTicks.map((tick) => (
          <g key={`mkt-y-${tick}`}>
            <line
              x1={margin.left}
              y1={scaleY(tick)}
              x2={margin.left + innerWidth}
              y2={scaleY(tick)}
              stroke="#f1f5f9"
              strokeWidth="1"
            />
            <text
              x={margin.left - 8}
              y={scaleY(tick) + 3}
              textAnchor="end"
              className="fill-slate-400 text-[10px]"
            >
              ${tick}
            </text>
          </g>
        ))}

        {/* Axes */}
        <line
          x1={margin.left}
          y1={margin.top + innerHeight}
          x2={margin.left + innerWidth}
          y2={margin.top + innerHeight}
          stroke="#94a3b8"
          strokeWidth="1.5"
        />
        <line
          x1={margin.left}
          y1={margin.top}
          x2={margin.left}
          y2={margin.top + innerHeight}
          stroke="#94a3b8"
          strokeWidth="1.5"
        />

        {/* Axis Labels */}
        <text
          x={margin.left + innerWidth / 2}
          y={height - 8}
          textAnchor="middle"
          className="fill-slate-600 text-xs font-semibold"
        >
          Total Industry Market Output (Q = Σ qᵢ)
        </text>
        <text
          x={14}
          y={margin.top + innerHeight / 2}
          textAnchor="middle"
          transform={`rotate(-90, 14, ${margin.top + innerHeight / 2})`}
          className="fill-slate-600 text-xs font-semibold"
        >
          Market Price ($/unit)
        </text>

        <g clipPath="url(#market-graph-clip)">
          {/* Baseline Supply Curve (Ghost) */}
          {baselineSupplyPath && (
            <path
              d={baselineSupplyPath}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="4 4"
              opacity={0.7}
            />
          )}

          {/* Demand Curve */}
          <path d={demandPath} fill="none" stroke="#e11d48" strokeWidth="2.8" />

          {/* Industry MC Supply Curve */}
          <path d={supplyPath} fill="none" stroke="#0d9488" strokeWidth="2.4" />
        </g>

        {/* Cartel Equilibrium Marker */}
        <circle
          cx={scaleX(equilibria.cartel.marketQuantity)}
          cy={scaleY(equilibria.cartel.marketPrice)}
          r="5"
          fill="#10b981"
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <text
          x={clampLabelX(scaleX(equilibria.cartel.marketQuantity))}
          y={clampLabelY(scaleY(equilibria.cartel.marketPrice) - 8)}
          textAnchor="middle"
          className="fill-emerald-800 text-[9px] font-bold"
        >
          Cartel (${equilibria.cartel.marketPrice.toFixed(0)})
        </text>

        {/* Cournot Equilibrium Marker */}
        <circle
          cx={scaleX(equilibria.cournot.marketQuantity)}
          cy={scaleY(equilibria.cournot.marketPrice)}
          r="5.5"
          fill="#7c3aed"
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <text
          x={clampLabelX(scaleX(equilibria.cournot.marketQuantity), 42)}
          y={clampLabelY(scaleY(equilibria.cournot.marketPrice) - 8)}
          textAnchor="middle"
          className="fill-purple-900 text-[10px] font-black"
        >
          Cournot (${equilibria.cournot.marketPrice.toFixed(0)})
        </text>

        {/* Stackelberg Marker */}
        <circle
          cx={scaleX(equilibria.stackelberg.marketQuantity)}
          cy={scaleY(equilibria.stackelberg.marketPrice)}
          r="5.5"
          fill="#f59e0b"
          stroke="#ffffff"
          strokeWidth="1.5"
        />
        <text
          x={clampLabelX(scaleX(equilibria.stackelberg.marketQuantity), 46)}
          y={clampLabelY(scaleY(equilibria.stackelberg.marketPrice) + 16)}
          textAnchor="middle"
          className="fill-amber-900 text-[10px] font-bold"
        >
          Stackelberg (${equilibria.stackelberg.marketPrice.toFixed(0)})
        </text>

        {/* Projections for Active Equilibrium */}
        <line
          x1={margin.left}
          y1={eqY}
          x2={eqX}
          y2={eqY}
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <line
          x1={eqX}
          y1={eqY}
          x2={eqX}
          y2={margin.top + innerHeight}
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <circle cx={eqX} cy={eqY} r="6.5" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
      </svg>

      {/* Market Indicators */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>Active Market Equilibrium Price:</span>
          <span className="font-mono font-bold text-slate-900">
            ${marketMetrics.equilibriumPrice.toFixed(2)}
          </span>
          <span className="text-slate-300">|</span>
          <span>Market Output Q:</span>
          <span className="font-mono font-bold text-slate-900">
            {marketMetrics.equilibriumMarketQuantity} units
          </span>
        </div>
        <div>
          <span>Consumer Surplus:</span>{' '}
          <span className="font-semibold text-blue-700">
            ${marketMetrics.consumerSurplus.toFixed(0)}
          </span>
        </div>
      </div>
    </div>
  );
};
