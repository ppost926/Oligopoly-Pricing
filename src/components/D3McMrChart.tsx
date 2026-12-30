import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { SimulationParams, FirmMetrics } from '../types/economics';
import {
  generateFirmCurvePoints,
  getMarginalCost,
  getEffectiveRivalOutput,
  getSpotSupplyMultiplier,
} from '../utils/economicMath';
import { Sparkles } from 'lucide-react';

interface D3McMrChartProps {
  params: SimulationParams;
  metrics: FirmMetrics;
  chosenQ: number;
  onSelectQ?: (q: number) => void;
}

export const D3McMrChart: React.FC<D3McMrChartProps> = ({
  params,
  metrics,
  chosenQ,
  onSelectQ,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [showAverageCurves, setShowAverageCurves] = useState<boolean>(true);

  const width = 640;
  const height = 380;
  const margin = { top: 34, right: 36, bottom: 48, left: 58 };

  const maxQ = 90;
  const maxP = 180;

  // Generate curve points for D3
  const data = useMemo(() => {
    return generateFirmCurvePoints(params, metrics.marketPrice, maxQ, 1.5);
  }, [params, metrics.marketPrice]);

  // Find exact intersection of MR and MC
  const qOptimal = metrics.qOptimal;
  const spotMult = getSpotSupplyMultiplier(params);
  const mcAtOptimal = getMarginalCost(qOptimal / spotMult, params) / spotMult;

  // Marginal values at user's chosen quantity
  const mcAtChosen = getMarginalCost(chosenQ / spotMult, params) / spotMult;
  const Pmax = params.marketDemandIntercept;
  const b = params.marketDemandSlope;
  const rivalQ = getEffectiveRivalOutput(params);
  const mrAtChosen = Math.max(0, Pmax - b * rivalQ - 2 * b * chosenQ);
  const marginalGap = mrAtChosen - mcAtChosen;

  // D3 Rendering Effect
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous render

    // Scales
    const scaleX = d3
      .scaleLinear()
      .domain([0, maxQ])
      .range([margin.left, width - margin.right]);

    const scaleY = d3
      .scaleLinear()
      .domain([0, maxP])
      .range([height - margin.bottom, margin.top]);

    const clampP = (p: number) => Math.max(0, Math.min(maxP, p));
    const xTickValues = [0, 15, 30, 45, 60, 75, 90];

    // Clip path for curves inside axes
    svg
      .append('defs')
      .append('clipPath')
      .attr('id', 'd3-chart-clip')
      .append('rect')
      .attr('x', margin.left)
      .attr('y', margin.top)
      .attr('width', width - margin.left - margin.right)
      .attr('height', height - margin.top - margin.bottom);

    const plotArea = svg.append('g').attr('clip-path', 'url(#d3-chart-clip)');

    // Grid lines
    const xGrid = d3.axisBottom(scaleX).tickValues(xTickValues).tickSize(-(height - margin.top - margin.bottom)).tickFormat(() => '');
    const yGrid = d3.axisLeft(scaleY).ticks(6).tickSize(-(width - margin.left - margin.right)).tickFormat(() => '');

    svg
      .append('g')
      .attr('class', 'grid x-grid')
      .attr('transform', `translate(0, ${height - margin.bottom})`)
      .call(xGrid)
      .selectAll('line')
      .attr('stroke', '#f1f5f9')
      .attr('stroke-width', 1);

    svg
      .append('g')
      .attr('class', 'grid y-grid')
      .attr('transform', `translate(${margin.left}, 0)`)
      .call(yGrid)
      .selectAll('line')
      .attr('stroke', '#f1f5f9')
      .attr('stroke-width', 1);

    // Filter valid subsets
    const validMC = data.filter((d) => Number.isFinite(d.mc) && d.mc <= maxP * 1.4);
    const validMR = data.filter((d) => Number.isFinite(d.mr) && d.mr >= 0 && d.mr <= maxP * 1.4);
    const validATC = data.filter((d) => Number.isFinite(d.atc) && d.atc > 0 && d.atc <= maxP * 1.4);
    const validAVC = data.filter((d) => Number.isFinite(d.avc) && d.avc > 0 && d.avc <= maxP * 1.4);

    // Line generators
    const lineMC = d3
      .line<{ q: number; mc: number }>()
      .x((d) => scaleX(d.q))
      .y((d) => scaleY(d.mc))
      .curve(d3.curveMonotoneX);

    const lineMR = d3
      .line<{ q: number; mr: number }>()
      .x((d) => scaleX(d.q))
      .y((d) => scaleY(d.mr))
      .curve(d3.curveLinear);

    const lineATC = d3
      .line<{ q: number; atc: number }>()
      .x((d) => scaleX(d.q))
      .y((d) => scaleY(d.atc))
      .curve(d3.curveMonotoneX);

    const lineAVC = d3
      .line<{ q: number; avc: number }>()
      .x((d) => scaleX(d.q))
      .y((d) => scaleY(d.avc))
      .curve(d3.curveMonotoneX);

    // Shaded Gain Area where MR >= MC up to qOptimal
    const gainAreaPts = data.filter((d) => d.q <= qOptimal && d.mr >= d.mc);
    if (gainAreaPts.length > 1) {
      const areaGen = d3
        .area<{ q: number; mr: number; mc: number }>()
        .x((d) => scaleX(d.q))
        .y0((d) => scaleY(d.mc))
        .y1((d) => scaleY(d.mr))
        .curve(d3.curveMonotoneX);

      plotArea
        .append('path')
        .datum(gainAreaPts)
        .attr('fill', '#10b981')
        .attr('fill-opacity', 0.14)
        .attr('d', areaGen);
    }

    // Optional ATC & AVC Curves
    if (showAverageCurves) {
      plotArea
        .append('path')
        .datum(validAVC)
        .attr('fill', 'none')
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 2)
        .attr('stroke-opacity', 0.85)
        .attr('d', lineAVC);

      plotArea
        .append('path')
        .datum(validATC)
        .attr('fill', 'none')
        .attr('stroke', '#6366f1')
        .attr('stroke-width', 2.2)
        .attr('stroke-opacity', 0.85)
        .attr('d', lineATC);
    }

    // Draw MR curve
    plotArea
      .append('path')
      .datum(validMR)
      .attr('fill', 'none')
      .attr('stroke', '#2563eb')
      .attr('stroke-width', 2.8)
      .attr('d', lineMR);

    // Draw U-shaped MC curve
    plotArea
      .append('path')
      .datum(validMC)
      .attr('fill', 'none')
      .attr('stroke', '#10b981')
      .attr('stroke-width', 3)
      .attr('d', lineMC);

    // Intersection Point of MR = MC
    if (qOptimal > 0 && qOptimal <= maxQ) {
      const optX = scaleX(qOptimal);
      const optY = scaleY(clampP(mcAtOptimal));

      // Vertical projection line to X axis
      svg
        .append('line')
        .attr('x1', optX)
        .attr('y1', optY)
        .attr('x2', optX)
        .attr('y2', height - margin.bottom)
        .attr('stroke', '#10b981')
        .attr('stroke-width', 1.8)
        .attr('stroke-dasharray', '4 3');

      // Horizontal projection line to Y axis
      svg
        .append('line')
        .attr('x1', margin.left)
        .attr('y1', optY)
        .attr('x2', optX)
        .attr('y2', optY)
        .attr('stroke', '#10b981')
        .attr('stroke-width', 1.8)
        .attr('stroke-dasharray', '4 3');

      // Pulsing outer halo for intersection
      svg
        .append('circle')
        .attr('cx', optX)
        .attr('cy', optY)
        .attr('r', 11)
        .attr('fill', '#10b981')
        .attr('fill-opacity', 0.22);

      // Solid intersection node
      svg
        .append('circle')
        .attr('cx', optX)
        .attr('cy', optY)
        .attr('r', 6.5)
        .attr('fill', '#10b981')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2.5);

      // Intersection Tag Box
      const tagWidth = 148;
      const tagHeight = 24;
      const tagX = Math.min(width - margin.right - tagWidth, Math.max(margin.left + 5, optX - tagWidth / 2));
      const tagY = Math.max(margin.top + 2, optY - 32);

      const tagG = svg.append('g').attr('transform', `translate(${tagX}, ${tagY})`);

      tagG
        .append('rect')
        .attr('width', tagWidth)
        .attr('height', tagHeight)
        .attr('rx', 6)
        .attr('fill', '#064e3b')
        .attr('fill-opacity', 0.95)
        .attr('stroke', '#34d399')
        .attr('stroke-width', 1);

      tagG
        .append('text')
        .attr('x', tagWidth / 2)
        .attr('y', 15)
        .attr('text-anchor', 'middle')
        .attr('fill', '#ecfdf5')
        .attr('font-size', '10px')
        .attr('font-weight', '700')
        .text(`MR = MC: q* = ${qOptimal}u ($${mcAtOptimal.toFixed(0)})`);
    }

    // User's chosen output line & indicator
    const userX = scaleX(Math.min(maxQ, chosenQ));
    const userY = scaleY(clampP(mcAtChosen));

    svg
      .append('line')
      .attr('x1', userX)
      .attr('y1', margin.top)
      .attr('x2', userX)
      .attr('y2', height - margin.bottom)
      .attr('stroke', '#0f172a')
      .attr('stroke-width', 2);

    svg
      .append('circle')
      .attr('cx', userX)
      .attr('cy', height - margin.bottom)
      .attr('r', 4.5)
      .attr('fill', '#0f172a');

    // Indicator on MC
    svg
      .append('circle')
      .attr('cx', userX)
      .attr('cy', userY)
      .attr('r', 4)
      .attr('fill', '#10b981')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5);

    // Indicator on MR
    svg
      .append('circle')
      .attr('cx', userX)
      .attr('cy', scaleY(clampP(mrAtChosen)))
      .attr('r', 4)
      .attr('fill', '#2563eb')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5);

    // Axes lines
    const xAxis = d3
      .axisBottom(scaleX)
      .tickValues(xTickValues)
      .tickFormat((d) => `${d}`);

    const yAxis = d3
      .axisLeft(scaleY)
      .ticks(6)
      .tickFormat((d) => `$${d}`);

    svg
      .append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0, ${height - margin.bottom})`)
      .call(xAxis)
      .selectAll('text')
      .attr('fill', '#64748b')
      .attr('font-size', '10px');

    svg
      .append('g')
      .attr('class', 'y-axis')
      .attr('transform', `translate(${margin.left}, 0)`)
      .call(yAxis)
      .selectAll('text')
      .attr('fill', '#64748b')
      .attr('font-size', '10px');

    // Axis Labels
    svg
      .append('text')
      .attr('x', margin.left + (width - margin.left - margin.right) / 2)
      .attr('y', height - 10)
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .text('Firm Output Quantity (q)');

    svg
      .append('text')
      .attr('x', -(margin.top + (height - margin.top - margin.bottom) / 2))
      .attr('y', 16)
      .attr('transform', 'rotate(-90)')
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .text('Marginal Values ($ / unit)');

    // Invisible overlay for drag / click selection
    const overlay = svg
      .append('rect')
      .attr('x', margin.left)
      .attr('y', margin.top)
      .attr('width', width - margin.left - margin.right)
      .attr('height', height - margin.top - margin.bottom)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair');

    overlay.on('click', (event) => {
      if (!onSelectQ) return;
      const [clickX] = d3.pointer(event);
      const clickedQ = Math.round(Math.max(0, Math.min(maxQ, scaleX.invert(clickX))));
      onSelectQ(clickedQ);
    });
  }, [
    data,
    params,
    metrics,
    chosenQ,
    showAverageCurves,
    qOptimal,
    mcAtOptimal,
    mcAtChosen,
    mrAtChosen,
    onSelectQ,
  ]);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              d3.js Real-Time Engine
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500 font-medium">Profit-Maximizing Intersection</span>
          </div>
          <h3 className="text-base font-black text-slate-900 leading-tight">
            Marginal Cost (MC) &amp; Marginal Revenue (MR) Analysis
          </h3>
        </div>

        {/* Legend & Toggle Controls */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1 font-bold text-emerald-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            U-shaped MC
          </span>
          <span className="flex items-center gap-1 font-bold text-blue-700">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-600" />
            MR Curve
          </span>
          <button
            onClick={() => setShowAverageCurves((prev) => !prev)}
            className={`rounded-md px-2 py-0.5 border text-[11px] font-semibold transition-all ${
              showAverageCurves
                ? 'bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-white border-slate-200 text-slate-400'
            }`}
          >
            {showAverageCurves ? 'Hide ATC & AVC' : 'Show ATC & AVC'}
          </button>
        </div>
      </div>

      {/* D3 SVG Container */}
      <div ref={containerRef} className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
        />
      </div>

      {/* Real-Time Mathematical Callout Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1 border-t border-slate-100">
        <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <span className="text-slate-500 block text-[11px]">Current Output (q = {chosenQ}u)</span>
          <div className="flex items-baseline gap-2 font-mono">
            <span className="text-blue-700 font-bold">MR: ${mrAtChosen.toFixed(1)}</span>
            <span className="text-slate-300">vs</span>
            <span className="text-emerald-700 font-bold">MC: ${mcAtChosen.toFixed(1)}</span>
          </div>
        </div>

        <div
          className={`rounded-xl p-2.5 border ${
            Math.abs(marginalGap) <= 2
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : marginalGap > 2
              ? 'bg-blue-50/70 border-blue-200 text-blue-950'
              : 'bg-rose-50/70 border-rose-200 text-rose-950'
          }`}
        >
          <span className="block text-[11px] font-medium text-slate-600">
            Marginal Incentive (MR - MC):
          </span>
          <p className="font-mono text-sm font-black">
            {marginalGap >= 0 ? '+' : ''}${marginalGap.toFixed(1)} / unit
          </p>
          <span className="text-[10px] block opacity-85 mt-0.5">
            {Math.abs(marginalGap) <= 2
              ? '⭐ Equilibrium: MR ≈ MC!'
              : marginalGap > 0
              ? 'Produce more! (MR > MC adds profit)'
              : 'Produce less! (MC > MR cuts profit)'}
          </span>
        </div>

        <div className="flex flex-col justify-between rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <span className="text-slate-500 text-[11px]">Profit-Max Equilibrium</span>
          <div className="flex items-center justify-between">
            <span className="font-mono font-black text-emerald-700 text-sm">
              q* = {qOptimal} units
            </span>
            {onSelectQ && (
              <button
                onClick={() => onSelectQ(qOptimal)}
                className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 shadow-2xs flex items-center gap-1"
              >
                <Sparkles className="h-3 w-3" />
                <span>Snap to q*</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
