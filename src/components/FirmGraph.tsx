import React, { useMemo } from 'react';
import { SimulationParams, FirmMetrics } from '../types/economics';
import {
  generateFirmCurvePoints,
  getEffectiveRivalOutput,
  getMarginalCost,
  getSpotSupplyMultiplier,
} from '../utils/economicMath';

interface FirmGraphProps {
  params: SimulationParams;
  metrics: FirmMetrics;
  baselineParams?: SimulationParams;
  chosenQ: number;
  onSelectQ?: (q: number) => void;
  showBaseline?: boolean;
}

export const FirmGraph: React.FC<FirmGraphProps> = ({
  params,
  metrics,
  baselineParams,
  chosenQ,
  onSelectQ,
  showBaseline = true,
}) => {
  // SVG dimensions & scales
  const width = 580;
  const height = 360;
  const margin = { top: 28, right: 32, bottom: 44, left: 54 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const maxQ = 90;
  const maxP = 180;

  const scaleX = (q: number) => margin.left + (Math.min(maxQ, Math.max(0, q)) / maxQ) * innerWidth;
  const scaleYRaw = (p: number) =>
    margin.top + innerHeight - (Math.max(-20, p) / maxP) * innerHeight;
  const scaleY = (p: number) => margin.top + innerHeight - (Math.min(maxP, Math.max(0, p)) / maxP) * innerHeight;

  // Generate data points for current U-shaped curves & Oligopoly residual demand
  const curvePoints = useMemo(() => {
    return generateFirmCurvePoints(params, metrics.marketPrice, maxQ, 1.5);
  }, [params, metrics.marketPrice]);

  // Generate data points for baseline curves if comparison enabled
  const baselinePoints = useMemo(() => {
    if (!baselineParams || !showBaseline) return null;
    return generateFirmCurvePoints(baselineParams, metrics.marketPrice, maxQ, 1.5);
  }, [baselineParams, metrics.marketPrice, showBaseline]);

  // Build SVG path strings
  const mcPath = useMemo(() => {
    const valid = curvePoints.filter((pt) => Number.isFinite(pt.mc) && pt.mc <= maxP * 1.4);
    return valid.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.mc);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints]);

  const atcPath = useMemo(() => {
    const validPts = curvePoints.filter((pt) => Number.isFinite(pt.atc) && pt.atc <= maxP * 1.4 && pt.atc > 0);
    return validPts.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.atc);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints]);

  const avcPath = useMemo(() => {
    const validPts = curvePoints.filter((pt) => Number.isFinite(pt.avc) && pt.avc <= maxP * 1.4);
    return validPts.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.avc);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints]);

  // Oligopoly Residual Marginal Revenue Path (sloping downward with twice slope)
  const mrPath = useMemo(() => {
    const validPts = curvePoints.filter((pt) => pt.mr >= 0 && pt.mr <= maxP * 1.4);
    return validPts.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.mr);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [curvePoints]);

  // Oligopoly Residual Demand Path P(q | effectiveRivalQ)
  const residualDemandPath = useMemo(() => {
    const Pmax = params.marketDemandIntercept;
    const b = params.marketDemandSlope;
    const rivalQ = getEffectiveRivalOutput(params);
    const pts: string[] = [];
    for (let q = 1; q <= maxQ; q += 2) {
      const p = Math.max(0, Pmax - b * rivalQ - b * q);
      if (p <= maxP * 1.4) {
        pts.push(`${pts.length === 0 ? 'M' : 'L'} ${scaleX(q)} ${scaleYRaw(p)}`);
      }
    }
    return pts.join(' ');
  }, [params]);

  const baselineMcPath = useMemo(() => {
    if (!baselinePoints) return '';
    const valid = baselinePoints.filter((pt) => Number.isFinite(pt.mc) && pt.mc <= maxP * 1.4);
    return valid.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.mc);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [baselinePoints]);

  // Coordinates for chosen Q & optimal Q
  const spotMult = getSpotSupplyMultiplier(params);
  const mcAtOptimal = getMarginalCost(metrics.qOptimal / spotMult, params) / spotMult;
  const chosenX = scaleX(chosenQ);
  const chosenMCY = scaleY(metrics.marginalCost);
  const chosenATCY = Number.isFinite(metrics.averageTotalCost)
    ? scaleY(metrics.averageTotalCost)
    : NaN;
  const priceY = scaleY(metrics.marketPrice);

  // Profit/Loss rectangle coords
  const rectY = Number.isFinite(chosenATCY) ? Math.min(priceY, chosenATCY) : priceY;
  const rectH = Number.isFinite(chosenATCY) ? Math.abs(priceY - chosenATCY) : 0;
  const isProfit = metrics.profit >= 0;

  // Grid tick marks
  const xTicks = [0, 15, 30, 45, 60, 75, 90];
  const yTicks = [0, 30, 60, 90, 120, 150, 180];

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
            Oligopoly Firm Cost &amp; Price Dynamics (U-Shaped Curves)
          </span>
          <h4 className="text-sm font-bold text-slate-800">
            Individual Firm Profit Maximization (MR = MC)
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1 font-medium text-emerald-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            U-shaped MC
          </span>
          <span className="flex items-center gap-1 font-medium text-indigo-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-500" />
            U-shaped ATC
          </span>
          <span className="flex items-center gap-1 font-medium text-amber-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
            U-shaped AVC
          </span>
          <span className="flex items-center gap-1 font-medium text-blue-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" />
            Residual Demand
          </span>
          <span className="flex items-center gap-1 font-medium text-blue-600">
            <span className="inline-block h-2.5 w-2.5 border-b-2 border-dashed border-blue-500" />
            MR
          </span>
          {baselinePoints && (
            <span className="flex items-center gap-1 font-medium text-slate-400">
              <span className="inline-block h-2.5 w-2.5 border border-dashed border-slate-400" />
              MC₁ (Shift)
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full select-none cursor-pointer"
        onClick={(e) => {
          if (!onSelectQ) return;
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0) return;
          const clickX = e.clientX - rect.left;
          const normalizedX = (clickX / rect.width) * width;
          const newQ = Math.max(0, Math.min(maxQ, ((normalizedX - margin.left) / innerWidth) * maxQ));
          onSelectQ(Math.round(newQ));
        }}
      >
        <defs>
          <clipPath id="firm-graph-clip">
            <rect x={margin.left} y={margin.top} width={innerWidth} height={innerHeight} />
          </clipPath>
        </defs>
        {/* Grid lines */}
        {xTicks.map((tick) => (
          <g key={`xtick-${tick}`}>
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
          <g key={`ytick-${tick}`}>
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
          Firm Output Quantity (q)
        </text>
        <text
          x={14}
          y={margin.top + innerHeight / 2}
          textAnchor="middle"
          transform={`rotate(-90, 14, ${margin.top + innerHeight / 2})`}
          className="fill-slate-600 text-xs font-semibold"
        >
          Cost &amp; Price ($/unit)
        </text>

        {/* Profit / Loss Rectangle */}
        {chosenQ > 0 && Number.isFinite(chosenATCY) && (
          <rect
            x={margin.left}
            y={rectY}
            width={Math.max(0, chosenX - margin.left)}
            height={rectH}
            fill={isProfit ? '#10b981' : '#f43f5e'}
            fillOpacity={0.18}
            stroke={isProfit ? '#10b981' : '#f43f5e'}
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        <g clipPath="url(#firm-graph-clip)">
          {/* Baseline MC curve (Ghost) */}
          {baselineMcPath && (
            <path
              d={baselineMcPath}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="4 4"
              opacity={0.6}
            />
          )}

          {/* Downward Sloping Residual Demand */}
          <path d={residualDemandPath} fill="none" stroke="#3b82f6" strokeWidth="2" />

          {/* Downward Sloping Marginal Revenue (MR) */}
          <path d={mrPath} fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="4 3" />

          {/* Active U-shaped Curves */}
          {/* AVC */}
          <path d={avcPath} fill="none" stroke="#f59e0b" strokeWidth="2.2" />

          {/* ATC */}
          <path d={atcPath} fill="none" stroke="#6366f1" strokeWidth="2.4" />

          {/* MC */}
          <path d={mcPath} fill="none" stroke="#10b981" strokeWidth="2.8" />
        </g>

        {/* Optimal Output Marker where MR = MC */}
        {metrics.qOptimal > 0 && (
          <g>
            <line
              x1={scaleX(metrics.qOptimal)}
              y1={margin.top}
              x2={scaleX(metrics.qOptimal)}
              y2={margin.top + innerHeight}
              stroke="#10b981"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              opacity={0.7}
            />
            <circle
              cx={scaleX(metrics.qOptimal)}
              cy={scaleY(mcAtOptimal)}
              r="5"
              fill="#10b981"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={Math.min(width - 65, Math.max(margin.left + 45, scaleX(metrics.qOptimal)))}
              y={margin.top - 8}
              textAnchor="middle"
              className="fill-emerald-700 text-[11px] font-bold"
            >
              q* = {metrics.qOptimal} (MR=MC)
            </text>
          </g>
        )}

        {/* Chosen Output vertical indicator */}
        <line
          x1={chosenX}
          y1={margin.top}
          x2={chosenX}
          y2={margin.top + innerHeight}
          stroke="#0f172a"
          strokeWidth="2"
        />
        <circle cx={chosenX} cy={margin.top + innerHeight} r="4.5" fill="#0f172a" />
        <text
          x={Math.min(width - margin.right - 18, Math.max(margin.left + 18, chosenX))}
          y={margin.top + innerHeight + 28}
          textAnchor="middle"
          className="fill-slate-900 text-xs font-black"
        >
          q = {chosenQ}
        </text>

        {/* Chosen Output intersection on Price (Demand) */}
        <circle cx={chosenX} cy={priceY} r="4.5" fill="#2563eb" stroke="#ffffff" strokeWidth="1.5" />
        <line
          x1={margin.left}
          y1={priceY}
          x2={chosenX}
          y2={priceY}
          stroke="#2563eb"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <text
          x={margin.left + 6}
          y={Math.max(margin.top + 12, priceY - 4)}
          className="fill-blue-700 text-[10px] font-bold"
        >
          P(${chosenQ}) = ${metrics.marketPrice.toFixed(0)}
        </text>

        {/* Intersection on MC */}
        <circle cx={chosenX} cy={chosenMCY} r="4" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />

        {/* Intersection on ATC */}
        {Number.isFinite(chosenATCY) && (
          <circle cx={chosenX} cy={chosenATCY} r="4" fill="#6366f1" stroke="#ffffff" strokeWidth="1.5" />
        )}

        {/* Profit / Loss Label */}
        {chosenQ > 10 && Number.isFinite(chosenATCY) && rectH > 15 && (
          <text
            x={margin.left + (chosenX - margin.left) / 2}
            y={rectY + rectH / 2 + 4}
            textAnchor="middle"
            className={`text-xs font-bold ${isProfit ? 'fill-emerald-800' : 'fill-rose-800'}`}
          >
            {isProfit ? `Profit: +$${metrics.profit.toFixed(0)}` : `Loss: -$${Math.abs(metrics.profit).toFixed(0)}`}
          </text>
        )}
      </svg>

      {/* Legend & Status Badges */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>Oligopoly Pricing:</span>
          <span className="font-mono font-bold text-slate-900">MR(q) = MC(q)</span>
          <span className="text-slate-300">|</span>
          <span>Best Response q*:</span>
          <span className="font-mono font-bold text-emerald-600">{metrics.qOptimal} units</span>
        </div>

        <div className="flex items-center gap-2">
          {metrics.isShutDownRecommended ? (
            <span className="rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
              SHUT DOWN: P &lt; min(AVC)
            </span>
          ) : metrics.isOperatingAtLoss ? (
            <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
              Operate at Loss: min(AVC) &le; P &lt; min(ATC)
            </span>
          ) : (
            <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
              Economic Profit: P &gt; min(ATC)
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
