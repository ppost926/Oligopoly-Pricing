import React, { useMemo } from 'react';
import { SimulationParams } from '../types/economics';
import {
  getMarginalCost,
  getAverageTotalCost,
  getAverageVariableCost,
} from '../utils/economicMath';
import { ShiftDirection, SupplyCurveShift } from '../data/assessmentScenarios';

interface AssessmentCurveGraphProps {
  baselineParams: SimulationParams;
  shockedParams: SimulationParams;
  showRevealedCurves: boolean;
  userMcAnswer?: ShiftDirection | null;
  userAvcAnswer?: ShiftDirection | null;
  userAtcAnswer?: ShiftDirection | null;
  userSupplyAnswer?: SupplyCurveShift | null;
}

export const AssessmentCurveGraph: React.FC<AssessmentCurveGraphProps> = ({
  baselineParams,
  shockedParams,
  showRevealedCurves,
}) => {
  const width = 560;
  const height = 340;
  const padding = { top: 30, right: 30, bottom: 45, left: 55 };

  const maxQ = 60;
  const maxP = 150;

  // Generate factory cost curve points directly (physical MC, AVC, ATC without spot withholding distortion)
  const baselineData = useMemo(() => {
    const pts: { q: number; mc: number; atc: number; avc: number }[] = [];
    for (let q = 2; q <= maxQ; q += 2) {
      pts.push({
        q,
        mc: getMarginalCost(q, baselineParams),
        atc: getAverageTotalCost(q, baselineParams),
        avc: getAverageVariableCost(q, baselineParams),
      });
    }
    return pts;
  }, [baselineParams]);

  // Generate shocked factory cost curve points directly
  const shockedData = useMemo(() => {
    const pts: { q: number; mc: number; atc: number; avc: number }[] = [];
    for (let q = 2; q <= maxQ; q += 2) {
      pts.push({
        q,
        mc: getMarginalCost(q, shockedParams),
        atc: getAverageTotalCost(q, shockedParams),
        avc: getAverageVariableCost(q, shockedParams),
      });
    }
    return pts;
  }, [shockedParams]);

  // Coordinate scales
  const scaleX = (q: number) => padding.left + (q / maxQ) * (width - padding.left - padding.right);
  const scaleYRaw = (p: number) =>
    height - padding.bottom - (Math.max(-20, p) / maxP) * (height - padding.top - padding.bottom);
  const scaleY = (p: number) => {
    const clamped = Math.max(0, Math.min(maxP, p));
    return height - padding.bottom - (clamped / maxP) * (height - padding.top - padding.bottom);
  };
  const clampLabelY = (y: number) =>
    Math.max(padding.top + 12, Math.min(height - padding.bottom - 8, y));

  // SVG Paths Generator
  const generatePath = (pts: { q: number; val: number }[]) => {
    const valid = pts.filter((p) => Number.isFinite(p.val) && p.val > 0 && p.val <= maxP * 1.4);
    if (valid.length === 0) return '';
    return valid.reduce((acc, pt, idx) => {
      const x = scaleX(pt.q);
      const y = scaleYRaw(pt.val);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  };

  // Baseline paths
  const baseMcPath = generatePath(baselineData.map((d) => ({ q: d.q, val: d.mc })));
  const baseAtcPath = generatePath(baselineData.map((d) => ({ q: d.q, val: d.atc })));
  const baseAvcPath = generatePath(baselineData.map((d) => ({ q: d.q, val: d.avc })));

  // Shocked paths
  const shockedMcPath = generatePath(shockedData.map((d) => ({ q: d.q, val: d.mc })));
  const shockedAtcPath = generatePath(shockedData.map((d) => ({ q: d.q, val: d.atc })));
  const shockedAvcPath = generatePath(shockedData.map((d) => ({ q: d.q, val: d.avc })));

  // Sample values at q = 35 for shift comparison
  const sampleQ = 35;
  const baseMcSample = getMarginalCost(sampleQ, baselineParams);
  const shockMcSample = getMarginalCost(sampleQ, shockedParams);
  const mcShiftDelta = shockMcSample - baseMcSample;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900">Firm Short-Run Cost Curve Space</span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
            U-Shaped Cost Structure
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="h-0.5 w-3.5 bg-emerald-600 inline-block" />
            MC (Marginal Cost)
          </span>
          <span className="flex items-center gap-1.5 text-indigo-700">
            <span className="h-0.5 w-3.5 bg-indigo-600 inline-block" />
            ATC (Average Total)
          </span>
          <span className="flex items-center gap-1.5 text-amber-700">
            <span className="h-0.5 w-3.5 bg-amber-600 inline-block" />
            AVC (Average Variable)
          </span>
          {showRevealedCurves && (
            <span className="flex items-center gap-1 text-slate-400">
              <span className="h-0.5 w-3 border-t border-dashed border-slate-400 inline-block" />
              Pre-Shock Baseline
            </span>
          )}
        </div>
      </div>

      {/* SVG Container */}
      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full select-none">
          {/* Background Grid */}
          {[0, 30, 60, 90, 120, 150].map((p) => (
            <g key={`y-${p}`}>
              <line
                x1={padding.left}
                y1={scaleY(p)}
                x2={width - padding.right}
                y2={scaleY(p)}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={padding.left - 8}
                y={scaleY(p) + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                ${p}
              </text>
            </g>
          ))}

          {[0, 15, 30, 45, 60].map((q) => (
            <g key={`x-${q}`}>
              <line
                x1={scaleX(q)}
                y1={padding.top}
                x2={scaleX(q)}
                y2={height - padding.bottom}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={scaleX(q)}
                y={height - padding.bottom + 16}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {q}
              </text>
            </g>
          ))}

          {/* Axes */}
          <line
            x1={padding.left}
            y1={height - padding.bottom}
            x2={width - padding.right}
            y2={height - padding.bottom}
            stroke="#94a3b8"
            strokeWidth="1.5"
          />
          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left}
            y2={height - padding.bottom}
            stroke="#94a3b8"
            strokeWidth="1.5"
          />

          <text
            x={width / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-bold"
          >
            Firm Output Quantity (q)
          </text>
          <text
            x={16}
            y={height / 2}
            textAnchor="middle"
            transform={`rotate(-90, 16, ${height / 2})`}
            className="fill-slate-600 text-[11px] font-bold"
          >
            Cost / Price ($ / unit)
          </text>

          {/* Marker & ClipPath Definitions */}
          <defs>
            <clipPath id="assessment-curve-clip">
              <rect
                x={padding.left}
                y={padding.top}
                width={width - padding.left - padding.right}
                height={height - padding.top - padding.bottom}
              />
            </clipPath>
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#e11d48" />
            </marker>
          </defs>

          {/* BASELINE CURVES */}
          {/* If revealed, draw baseline with dashed lines */}
          <g clipPath="url(#assessment-curve-clip)">
            <path
              d={baseAvcPath}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={showRevealedCurves ? '1.8' : '2.5'}
              strokeDasharray={showRevealedCurves ? '4 3' : 'none'}
              opacity={showRevealedCurves ? 0.6 : 1}
            />
            <path
              d={baseAtcPath}
              fill="none"
              stroke="#6366f1"
              strokeWidth={showRevealedCurves ? '1.8' : '2.5'}
              strokeDasharray={showRevealedCurves ? '4 3' : 'none'}
              opacity={showRevealedCurves ? 0.6 : 1}
            />
            <path
              d={baseMcPath}
              fill="none"
              stroke="#10b981"
              strokeWidth={showRevealedCurves ? '2.2' : '3.0'}
              strokeDasharray={showRevealedCurves ? '4 3' : 'none'}
              opacity={showRevealedCurves ? 0.6 : 1}
            />
          </g>

          {/* Labels on Baseline Curves if not revealed */}
          {!showRevealedCurves && (
            <>
              <text
                x={scaleX(58)}
                y={clampLabelY(scaleY(getMarginalCost(58, baselineParams)) - 8)}
                textAnchor="end"
                className="fill-emerald-800 text-[11px] font-black"
              >
                MC₀
              </text>
              <text
                x={scaleX(58)}
                y={clampLabelY(scaleY(getAverageTotalCost(58, baselineParams)) - 6)}
                textAnchor="end"
                className="fill-indigo-800 text-[11px] font-black"
              >
                ATC₀
              </text>
              <text
                x={scaleX(58)}
                y={clampLabelY(scaleY(getAverageVariableCost(58, baselineParams)) + 14)}
                textAnchor="end"
                className="fill-amber-800 text-[11px] font-black"
              >
                AVC₀
              </text>
            </>
          )}

          {/* REVEALED NEW SHOCKED CURVES */}
          {showRevealedCurves && (
            <>
              <g clipPath="url(#assessment-curve-clip)">
                <path
                  d={shockedAvcPath}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="2.8"
                />
                <path
                  d={shockedAtcPath}
                  fill="none"
                  stroke="#4338ca"
                  strokeWidth="2.8"
                />
                <path
                  d={shockedMcPath}
                  fill="none"
                  stroke="#047857"
                  strokeWidth="3.4"
                />
              </g>

              {/* Labels on Shocked Curves */}
              <text
                x={scaleX(58)}
                y={clampLabelY(scaleY(getMarginalCost(58, shockedParams)) - 8)}
                textAnchor="end"
                className="fill-emerald-950 text-[11px] font-black"
              >
                MC₁ (New)
              </text>
              <text
                x={scaleX(58)}
                y={clampLabelY(scaleY(getAverageTotalCost(58, shockedParams)) - 6)}
                textAnchor="end"
                className="fill-indigo-950 text-[11px] font-black"
              >
                ATC₁ (New)
              </text>
              <text
                x={scaleX(58)}
                y={clampLabelY(scaleY(getAverageVariableCost(58, shockedParams)) + 14)}
                textAnchor="end"
                className="fill-amber-950 text-[11px] font-black"
              >
                AVC₁ (New)
              </text>

              {/* Shift Visual Indicator Arrow at sampleQ = 35 */}
              {Math.abs(mcShiftDelta) > 1.5 && (
                <g>
                  <line
                    x1={scaleX(sampleQ)}
                    y1={scaleY(baseMcSample)}
                    x2={scaleX(sampleQ)}
                    y2={scaleY(shockMcSample)}
                    stroke="#e11d48"
                    strokeWidth="2"
                    markerEnd="url(#arrow)"
                  />
                  <circle
                    cx={scaleX(sampleQ)}
                    cy={scaleY(baseMcSample)}
                    r="3.5"
                    fill="#94a3b8"
                  />
                  <circle
                    cx={scaleX(sampleQ)}
                    cy={scaleY(shockMcSample)}
                    r="4"
                    fill="#e11d48"
                  />
                  <text
                    x={Math.min(width - padding.right - 85, Math.max(padding.left + 8, scaleX(sampleQ) + 8))}
                    y={clampLabelY((scaleY(baseMcSample) + scaleY(shockMcSample)) / 2 + 4)}
                    className="fill-rose-700 text-[10px] font-bold"
                  >
                    {mcShiftDelta > 0 ? 'MC Shifts UP' : 'MC Shifts DOWN'}
                  </text>
                </g>
              )}
            </>
          )}
        </svg>
      </div>

      {/* Graph Status Banner */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs flex items-center justify-between text-slate-600">
        <div>
          {!showRevealedCurves ? (
            <span>
              <strong>Initial State Shown:</strong> Analyze the scenario description and submit your shift predictions for each cost curve.
            </span>
          ) : (
            <span className="text-emerald-900 font-semibold flex items-center gap-1.5">
              <span>Shift Revealed:</span>
              <span className="font-normal text-slate-600">
                Solid lines show the new post-shock curves (MC₁, ATC₁, AVC₁) compared to baseline (dashed).
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
