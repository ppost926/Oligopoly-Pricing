import React, { useState, useMemo } from 'react';
import { Sliders } from 'lucide-react';
import { SimulationParams } from '../types/economics';
import { getTotalCost } from '../utils/economicMath';
import { InfoTooltip } from './InfoTooltip';

interface InteractivePayoffMatrixProps {
  params: SimulationParams;
}

type GameMode = 'price_competition' | 'quantity_competition';

export const InteractivePayoffMatrix: React.FC<InteractivePayoffMatrixProps> = ({ params }) => {
  const [gameMode, setGameMode] = useState<GameMode>('price_competition');
  const [matrixSize, setMatrixSize] = useState<2 | 3>(3);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>({ r: 0, c: 0 });

  // Custom Strategy Inputs for Price Game ($/unit)
  const [priceStrategies, setPriceStrategies] = useState<{
    firm1: number[];
    firm2: number[];
  }>({
    firm1: [100, 80, 60], // High, Medium, Low
    firm2: [100, 80, 60],
  });

  // Custom Strategy Inputs for Quantity Game (units)
  const [quantityStrategies, setQuantityStrategies] = useState<{
    firm1: number[];
    firm2: number[];
  }>({
    firm1: [18, 26, 36], // Low (Cartel), Med (Cournot), High (Flood)
    firm2: [18, 26, 36],
  });

  // Differentiation parameter for Price Game (gamma)
  const [productDifferentiation, setProductDifferentiation] = useState<number>(0.65);

  const activeIndices = useMemo(
    () => (matrixSize === 2 ? [0, 2] : [0, 1, 2]),
    [matrixSize]
  );

  // Compute Payoff Cells
  const matrixData = useMemo(() => {
    const isPrice = gameMode === 'price_competition';
    const n = activeIndices.length;
    const f1Strats = activeIndices.map((idx) =>
      isPrice ? priceStrategies.firm1[idx] : quantityStrategies.firm1[idx]
    );
    const f2Strats = activeIndices.map((idx) =>
      isPrice ? priceStrategies.firm2[idx] : quantityStrategies.firm2[idx]
    );

    // Compute payoffs for every (r, c)
    const grid: {
      r: number;
      c: number;
      s1: number;
      s2: number;
      p1: number;
      p2: number;
      q1: number;
      q2: number;
      payoff1: number;
      payoff2: number;
      isF1BestResponse: boolean;
      isF2BestResponse: boolean;
      isNash: boolean;
      isParetoMax: boolean;
    }[][] = [];

    let maxJointPayoff = -Infinity;
    let paretoCoord = { r: 0, c: 0 };

    for (let r = 0; r < n; r++) {
      grid[r] = [];
      for (let c = 0; c < n; c++) {
        const s1 = f1Strats[r];
        const s2 = f2Strats[c];
        let p1 = 0;
        let p2 = 0;
        let q1 = 0;
        let q2 = 0;
        let profit1 = 0;
        let profit2 = 0;

        if (isPrice) {
          // Differentiated Bertrand Price Game
          p1 = s1;
          p2 = s2;
          const alpha = 85;
          const beta = 1.0;
          const gamma = productDifferentiation;

          q1 = Math.max(0, alpha - beta * p1 + gamma * p2);
          q2 = Math.max(0, alpha - beta * p2 + gamma * p1);

          profit1 = p1 * q1 - getTotalCost(q1, params);
          profit2 = p2 * q2 - getTotalCost(q2, params);
        } else {
          // Cournot Quantity Game
          q1 = s1;
          q2 = s2;
          const totalQ = q1 + q2;
          const mktPrice = Math.max(
            10,
            params.marketDemandIntercept - params.marketDemandSlope * totalQ
          );
          p1 = mktPrice;
          p2 = mktPrice;

          profit1 = p1 * q1 - getTotalCost(q1, params);
          profit2 = p2 * q2 - getTotalCost(q2, params);
        }

        const payoff1 = Math.round(profit1);
        const payoff2 = Math.round(profit2);

        if (payoff1 + payoff2 > maxJointPayoff) {
          maxJointPayoff = payoff1 + payoff2;
          paretoCoord = { r, c };
        }

        grid[r][c] = {
          r,
          c,
          s1,
          s2,
          p1,
          p2,
          q1: Math.round(q1),
          q2: Math.round(q2),
          payoff1,
          payoff2,
          isF1BestResponse: false,
          isF2BestResponse: false,
          isNash: false,
          isParetoMax: false,
        };
      }
    }

    // Flag Pareto Max
    if (grid[paretoCoord.r] && grid[paretoCoord.r][paretoCoord.c]) {
      grid[paretoCoord.r][paretoCoord.c].isParetoMax = true;
    }

    // Identify Firm 1 Best Responses for each column c (including ties)
    for (let c = 0; c < n; c++) {
      let maxF1 = -Infinity;
      for (let r = 0; r < n; r++) {
        if (grid[r][c].payoff1 > maxF1) {
          maxF1 = grid[r][c].payoff1;
        }
      }
      for (let r = 0; r < n; r++) {
        if (grid[r][c].payoff1 >= maxF1 - 1e-6) {
          grid[r][c].isF1BestResponse = true;
        }
      }
    }

    // Identify Firm 2 Best Responses for each row r (including ties)
    for (let r = 0; r < n; r++) {
      let maxF2 = -Infinity;
      for (let c = 0; c < n; c++) {
        if (grid[r][c].payoff2 > maxF2) {
          maxF2 = grid[r][c].payoff2;
        }
      }
      for (let c = 0; c < n; c++) {
        if (grid[r][c].payoff2 >= maxF2 - 1e-6) {
          grid[r][c].isF2BestResponse = true;
        }
      }
    }

    // A cell is a Nash Equilibrium if BOTH firms are playing mutual best responses!
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c].isF1BestResponse && grid[r][c].isF2BestResponse) {
          grid[r][c].isNash = true;
        }
      }
    }

    return grid;
  }, [gameMode, activeIndices, priceStrategies, quantityStrategies, productDifferentiation, params]);

  // Labels for rows and columns
  const getStrategyLabel = (displayIdx: number, isFirm1: boolean) => {
    const stratIdx = activeIndices[displayIdx] ?? displayIdx;
    const isPrice = gameMode === 'price_competition';
    if (isPrice) {
      const val = isFirm1 ? priceStrategies.firm1[stratIdx] : priceStrategies.firm2[stratIdx];
      const desc = stratIdx === 0 ? 'High Price' : stratIdx === 1 ? 'Med Price' : 'Low Price';
      return `${desc} ($${val})`;
    } else {
      const val = isFirm1 ? quantityStrategies.firm1[stratIdx] : quantityStrategies.firm2[stratIdx];
      const desc =
        stratIdx === 0
          ? 'Low Output (Cartel)'
          : stratIdx === 1
          ? 'Med Output (Cournot)'
          : 'High Output (Flood)';
      return `${desc} (${val}u)`;
    }
  };

  const activeCellData = useMemo(() => {
    if (!selectedCell || !matrixData[selectedCell.r] || !matrixData[selectedCell.r][selectedCell.c]) {
      return matrixData[0]?.[0];
    }
    return matrixData[selectedCell.r][selectedCell.c];
  }, [selectedCell, matrixData]);

  // Check if Firm 1 has a Dominant Strategy
  const f1DominantRow = useMemo(() => {
    const n = matrixSize;
    for (let r = 0; r < n; r++) {
      let isDominant = true;
      for (let c = 0; c < n; c++) {
        if (!matrixData[r][c].isF1BestResponse) {
          isDominant = false;
          break;
        }
      }
      if (isDominant) return r;
    }
    return null;
  }, [matrixData, matrixSize]);

  // Check if Firm 2 has a Dominant Strategy
  const f2DominantCol = useMemo(() => {
    const n = matrixSize;
    for (let c = 0; c < n; c++) {
      let isDominant = true;
      for (let r = 0; r < n; r++) {
        if (!matrixData[r][c].isF2BestResponse) {
          isDominant = false;
          break;
        }
      }
      if (isDominant) return c;
    }
    return null;
  }, [matrixData, matrixSize]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
              Interactive Game Theory Matrix
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500 font-semibold">
              Strategic Oligopoly Payoff Simulator
            </span>
          </div>
          <h3 className="text-lg font-black text-slate-900 mt-0.5 flex items-center gap-1.5">
            <span>Nash Equilibrium &amp; Strategic Incentive Visualizer</span>
            <InfoTooltip
              title="Normal-Form Payoff Matrix"
              content="Visualizes simultaneous strategic interaction. Each cell shows (Payoff 1, Payoff 2). A cell is a Nash Equilibrium if both entries are simultaneous best responses: neither firm can deviate unilaterally to earn a higher payoff."
              formula="Π₁(s₁*, s₂*) ≥ Π₁(s₁, s₂*)  for all s₁"
              takeaway="Reveals why individual incentives often clash with collective cooperation."
              variant="purple"
            />
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Game Type Selector */}
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              onClick={() => setGameMode('price_competition')}
              className={`rounded-md px-3 py-1.5 transition-all ${
                gameMode === 'price_competition'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Price Strategy (Bertrand)
            </button>
            <button
              onClick={() => setGameMode('quantity_competition')}
              className={`rounded-md px-3 py-1.5 transition-all ${
                gameMode === 'quantity_competition'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Output Strategy (Cournot)
            </button>
          </div>

          {/* Matrix Dimension Selector */}
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              onClick={() => {
                setMatrixSize(2);
                setSelectedCell((prev) =>
                  prev ? { r: Math.min(prev.r, 1), c: Math.min(prev.c, 1) } : { r: 0, c: 0 }
                );
              }}
              className={`rounded-md px-2.5 py-1.5 transition-all ${
                matrixSize === 2
                  ? 'bg-white text-purple-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2 × 2
            </button>
            <button
              onClick={() => setMatrixSize(3)}
              className={`rounded-md px-2.5 py-1.5 transition-all ${
                matrixSize === 3
                  ? 'bg-white text-purple-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3 × 3
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Payoff Table on Left, Live Incentive & Strategy Breakdown on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Payoff Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">
              Click any cell to inspect firm payoffs, market prices, and unilateral deviation incentives:
            </span>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1 font-bold text-emerald-700">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                Firm 1 Best Response
              </span>
              <span className="flex items-center gap-1 font-bold text-blue-700">
                <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
                Firm 2 Best Response
              </span>
              <span className="flex items-center gap-1 font-bold text-purple-700">
                <span className="inline-block h-2 w-2 rounded-full bg-purple-600 ring-2 ring-purple-300" />
                ⭐ Nash Equilibrium
              </span>
            </div>
          </div>

          {/* The Payoff Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-2xs">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800 text-xs font-bold border-b border-slate-300">
                  <th className="p-3 border-r border-slate-300 bg-slate-200/80 text-left w-36">
                    Firm 1 \ Firm 2
                  </th>
                  {Array.from({ length: matrixSize }).map((_, c) => (
                    <th key={c} className="p-3 border-r border-slate-300 last:border-r-0">
                      <div className="text-[11px] text-blue-700 font-semibold">Firm 2 Choice:</div>
                      <div className="text-xs font-black text-slate-900">
                        {getStrategyLabel(c, false)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {Array.from({ length: matrixSize }).map((_, r) => (
                  <tr key={r} className="hover:bg-slate-50/60 transition-colors">
                    {/* Row Header (Firm 1 Strategy) */}
                    <td className="p-3 font-bold text-xs text-left border-r border-slate-300 bg-slate-50">
                      <div className="text-[11px] text-emerald-700 font-semibold">Firm 1 Choice:</div>
                      <div className="text-xs font-black text-slate-900">
                        {getStrategyLabel(r, true)}
                      </div>
                    </td>

                    {/* Matrix Cells */}
                    {Array.from({ length: matrixSize }).map((_, c) => {
                      const cell = matrixData[r]?.[c];
                      if (!cell) return null;
                      const isSelected = selectedCell?.r === r && selectedCell?.c === c;

                      let cellBg = 'bg-white';
                      if (cell.isNash) cellBg = 'bg-purple-50/70';
                      else if (cell.isParetoMax) cellBg = 'bg-emerald-50/40';

                      let borderHighlight = 'border-slate-300';
                      if (isSelected) borderHighlight = 'ring-2 ring-slate-900 z-10';

                      return (
                        <td
                          key={c}
                          onClick={() => setSelectedCell({ r, c })}
                          className={`p-3.5 border-r border-slate-300 last:border-r-0 cursor-pointer transition-all relative ${cellBg} ${borderHighlight}`}
                        >
                          {/* Nash Badge */}
                          {cell.isNash && (
                            <span className="absolute top-1 right-1 rounded-sm bg-purple-600 px-1 py-0.2 text-[9px] font-black text-white uppercase tracking-wider shadow-2xs">
                              Nash
                            </span>
                          )}
                          {cell.isParetoMax && !cell.isNash && (
                            <span className="absolute top-1 right-1 rounded-sm bg-emerald-600 px-1 py-0.2 text-[9px] font-bold text-white uppercase tracking-wider">
                              Pareto Max
                            </span>
                          )}

                          {/* Payoff Values (Π₁, Π₂) */}
                          <div className="flex items-center justify-center gap-2 font-mono">
                            <span
                              className={`text-sm font-black ${
                                cell.isF1BestResponse
                                  ? 'text-emerald-700 underline decoration-emerald-500 decoration-2'
                                  : 'text-slate-800'
                              }`}
                              title={cell.isF1BestResponse ? 'Firm 1 Best Response for this column' : ''}
                            >
                              ${cell.payoff1}
                            </span>
                            <span className="text-slate-300">,</span>
                            <span
                              className={`text-sm font-black ${
                                cell.isF2BestResponse
                                  ? 'text-blue-700 underline decoration-blue-500 decoration-2'
                                  : 'text-slate-800'
                              }`}
                              title={cell.isF2BestResponse ? 'Firm 2 Best Response for this row' : ''}
                            >
                              ${cell.payoff2}
                            </span>
                          </div>

                          {/* Sub-label */}
                          <div className="text-[10px] text-slate-400 mt-1">
                            {gameMode === 'price_competition'
                              ? `P₁:$${cell.p1} · P₂:$${cell.p2} · Q:${cell.q1 + cell.q2}u`
                              : `P:$${cell.p1.toFixed(0)} · Q:${cell.q1 + cell.q2}u`}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Interactive Strategy Value Customizers */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-purple-600" />
                Customize Strategy Values &amp; Market Parameters:
              </span>
              <button
                onClick={() => {
                  setPriceStrategies({ firm1: [100, 80, 60], firm2: [100, 80, 60] });
                  setQuantityStrategies({ firm1: [18, 26, 36], firm2: [18, 26, 36] });
                  setProductDifferentiation(0.65);
                }}
                className="text-[11px] font-semibold text-purple-700 hover:text-purple-900"
              >
                Reset Default Strategies
              </button>
            </div>

            {gameMode === 'price_competition' ? (
              <div
                className={`grid grid-cols-1 gap-3 ${
                  matrixSize === 3 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
                }`}
              >
                <div className="space-y-1">
                  <label className="text-slate-600 block text-[11px]">
                    Product Differentiation (γ):
                  </label>
                  <input
                    type="range"
                    min="0.2"
                    max="0.9"
                    step="0.05"
                    value={productDifferentiation}
                    onChange={(e) => setProductDifferentiation(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-purple-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>High Loyalty (γ=0.2)</span>
                    <span>Substitutable (γ=0.9)</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 block text-[11px]">Firm 1 High Price:</label>
                  <input
                    type="number"
                    min="0"
                    value={priceStrategies.firm1[0]}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setPriceStrategies((prev) => ({
                        ...prev,
                        firm1: [val, prev.firm1[1], prev.firm1[2]],
                      }));
                    }}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono font-bold"
                  />
                </div>

                {matrixSize === 3 && (
                  <div className="space-y-1">
                    <label className="text-slate-600 block text-[11px]">Firm 1 Med Price:</label>
                    <input
                      type="number"
                      min="0"
                      value={priceStrategies.firm1[1]}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setPriceStrategies((prev) => ({
                          ...prev,
                          firm1: [prev.firm1[0], val, prev.firm1[2]],
                        }));
                      }}
                      className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono font-bold"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-slate-600 block text-[11px]">Firm 1 Low Price (Cheating):</label>
                  <input
                    type="number"
                    min="0"
                    value={priceStrategies.firm1[2] ?? 60}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setPriceStrategies((prev) => ({
                        ...prev,
                        firm1: [prev.firm1[0], prev.firm1[1], val],
                      }));
                    }}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono font-bold"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-600 block text-[11px]">Firm 1 Cartel Quota (q₁):</label>
                  <input
                    type="number"
                    min="0"
                    value={quantityStrategies.firm1[0]}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setQuantityStrategies((prev) => ({
                        ...prev,
                        firm1: [val, prev.firm1[1], prev.firm1[2]],
                      }));
                    }}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 block text-[11px]">Firm 1 Cournot Quantity (q₁):</label>
                  <input
                    type="number"
                    min="0"
                    value={quantityStrategies.firm1[1]}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setQuantityStrategies((prev) => ({
                        ...prev,
                        firm1: [prev.firm1[0], val, prev.firm1[2]],
                      }));
                    }}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 block text-[11px]">Firm 1 Defection Flood (q₁):</label>
                  <input
                    type="number"
                    min="0"
                    value={quantityStrategies.firm1[2] ?? 36}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      setQuantityStrategies((prev) => ({
                        ...prev,
                        firm1: [prev.firm1[0], prev.firm1[1], val],
                      }));
                    }}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-mono font-bold"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Strategic Analysis & Deviation Incentives */}
        <div className="lg:col-span-4 space-y-4">
          {/* Selected Cell Inspection Card */}
          {activeCellData && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Selected State Analysis
                </span>
                {activeCellData.isNash ? (
                  <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-black text-purple-800">
                    ⭐ Nash Equilibrium
                  </span>
                ) : activeCellData.isParetoMax ? (
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    Collusive Optimum
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">Non-Equilibrium State</span>
                )}
              </div>

              {/* State Values */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-slate-500 block text-[10px]">Firm 1 Strategy</span>
                  <span className="font-bold text-slate-800 block mt-0.5">
                    {getStrategyLabel(activeCellData.r, true)}
                  </span>
                  <span className="font-mono text-emerald-700 font-black text-sm block mt-1">
                    Profit: ${activeCellData.payoff1}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-slate-500 block text-[10px]">Firm 2 Strategy</span>
                  <span className="font-bold text-slate-800 block mt-0.5">
                    {getStrategyLabel(activeCellData.c, false)}
                  </span>
                  <span className="font-mono text-blue-700 font-black text-sm block mt-1">
                    Profit: ${activeCellData.payoff2}
                  </span>
                </div>
              </div>

              {/* Incentive to Deviate (The "Arrow of Defection") */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-2">
                <strong className="block font-bold text-slate-900">
                  Unilateral Deviation Incentives:
                </strong>

                {/* Firm 1 deviation check */}
                <div>
                  <span className="font-semibold text-emerald-800 block text-[11px]">
                    Firm 1 Incentive:
                  </span>
                  {activeCellData.isF1BestResponse ? (
                    <p className="text-slate-600 text-[11px]">
                      ✓ No incentive to deviate. Firm 1 is already playing its best response against Firm 2&apos;s choice.
                    </p>
                  ) : (
                    <p className="text-rose-600 font-medium text-[11px]">
                      ⚠️ Firm 1 can increase profits by deviating to another strategy in this column!
                    </p>
                  )}
                </div>

                {/* Firm 2 deviation check */}
                <div>
                  <span className="font-semibold text-blue-800 block text-[11px]">
                    Firm 2 Incentive:
                  </span>
                  {activeCellData.isF2BestResponse ? (
                    <p className="text-slate-600 text-[11px]">
                      ✓ No incentive to deviate. Firm 2 is already playing its best response against Firm 1&apos;s choice.
                    </p>
                  ) : (
                    <p className="text-rose-600 font-medium text-[11px]">
                      ⚠️ Firm 2 can increase profits by deviating to another strategy in this row!
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Dominant Strategy Diagnostic */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2 text-xs">
            <h4 className="font-bold text-slate-900">Dominant Strategy Diagnostic:</h4>
            <div className="space-y-1.5 text-slate-600">
              <p>
                • <strong>Firm 1 Dominant Strategy:</strong>{' '}
                {f1DominantRow !== null ? (
                  <span className="font-bold text-emerald-700">
                    Yes: {getStrategyLabel(f1DominantRow, true)}
                  </span>
                ) : (
                  <span className="text-slate-500">None (Optimal choice depends on rival action)</span>
                )}
              </p>
              <p>
                • <strong>Firm 2 Dominant Strategy:</strong>{' '}
                {f2DominantCol !== null ? (
                  <span className="font-bold text-blue-700">
                    Yes: {getStrategyLabel(f2DominantCol, false)}
                  </span>
                ) : (
                  <span className="text-slate-500">None (Optimal choice depends on rival action)</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
