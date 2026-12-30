import React, { useState, useMemo } from 'react';
import {
  Swords,
  TrendingDown,
  TrendingUp,
  Crown,
  Scale,
  Users,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  ArrowRight,
  RotateCcw,
  Zap,
  Grid,
  BookOpen,
} from 'lucide-react';
import { OligopolyModel, SimulationParams } from '../types/economics';
import { InteractivePayoffMatrix } from './InteractivePayoffMatrix';
import { CartelStabilityCalculator } from './CartelStabilityCalculator';
import { InfoTooltip } from './InfoTooltip';
import { GameTheorySidebar } from './GameTheorySidebar';
import {
  DEFAULT_PARAMS,
  calculateGameTheoryEquilibria,
  calculateCournotBestResponse,
  getMarginalCost,
  getTotalCost,
} from '../utils/economicMath';

export const GameTheoryModule: React.FC = () => {
  const [activeModel, setActiveModel] = useState<OligopolyModel>('cournot');
  const [params, setParams] = useState<SimulationParams>({ ...DEFAULT_PARAMS });
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // Interactive controls for each model
  const [cournotRivalQ, setCournotRivalQ] = useState<number>(28);
  const [stackelbergLeaderQ, setStackelbergLeaderQ] = useState<number>(36);
  const [bertrandPrice1, setBertrandPrice1] = useState<number>(65);
  const [bertrandPrice2, setBertrandPrice2] = useState<number>(65);

  const equilibria = useMemo(() => calculateGameTheoryEquilibria(params), [params]);

  // Cournot dynamic firm response
  const cournotBestResp1 = useMemo(
    () => calculateCournotBestResponse(cournotRivalQ, params),
    [cournotRivalQ, params]
  );
  const cournotMarketQ = cournotBestResp1 + cournotRivalQ;
  const cournotPrice = Math.max(10, params.marketDemandIntercept - params.marketDemandSlope * cournotMarketQ);
  const cournotProf1 = cournotPrice * cournotBestResp1 - getTotalCost(cournotBestResp1, params);
  const cournotProf2 = cournotPrice * cournotRivalQ - getTotalCost(cournotRivalQ, params);

  // Stackelberg follower reaction
  const stackFollowerQ = useMemo(
    () => calculateCournotBestResponse(stackelbergLeaderQ, params),
    [stackelbergLeaderQ, params]
  );
  const stackMarketQ = stackelbergLeaderQ + stackFollowerQ;
  const stackPrice = Math.max(10, params.marketDemandIntercept - params.marketDemandSlope * stackMarketQ);
  const stackLeaderProf = stackPrice * stackelbergLeaderQ - getTotalCost(stackelbergLeaderQ, params);
  const stackFollowerProf = stackPrice * stackFollowerQ - getTotalCost(stackFollowerQ, params);

  // Reaction function curve points for SVG Best Response Diagram
  const reactionPoints = useMemo(() => {
    const pts: { q2: number; r1: number; r2: number }[] = [];
    for (let q = 0; q <= 60; q += 3) {
      const r1 = calculateCournotBestResponse(q, params);
      const r2 = calculateCournotBestResponse(q, params);
      pts.push({ q2: q, r1, r2 });
    }
    return pts;
  }, [params]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700">
                Oligopoly &amp; Strategic Interaction
              </span>
              <span className="text-slate-300">·</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                Game Theory Arena
              </span>
            </div>
            <h2 className="text-lg font-black text-slate-900 leading-tight">
              Nash, Bertrand &amp; Stackelberg Equilibria
            </h2>
          </div>
        </div>

        {/* Model Tabs */}
        <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold gap-0.5">
          <button
            onClick={() => setActiveModel('cournot')}
            className={`rounded-lg px-3 py-1.5 transition-all ${
              activeModel === 'cournot'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Cournot-Nash (Quantity)
          </button>
          <button
            onClick={() => setActiveModel('stackelberg')}
            className={`rounded-lg px-3 py-1.5 transition-all ${
              activeModel === 'stackelberg'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Stackelberg (Leader-Follower)
          </button>
          <button
            onClick={() => setActiveModel('bertrand')}
            className={`rounded-lg px-3 py-1.5 transition-all ${
              activeModel === 'bertrand'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            3. Bertrand (Price War)
          </button>
          <button
            onClick={() => setActiveModel('cartel')}
            className={`rounded-lg px-3 py-1.5 transition-all ${
              activeModel === 'cartel'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            4. Cartel Stability &amp; Cheating Lab
          </button>
          <button
            onClick={() => setActiveModel('payoff_matrix')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
              activeModel === 'payoff_matrix'
                ? 'bg-purple-600 text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>5. Interactive Payoff Matrix Lab</span>
          </button>
        </div>
      </div>

      {/* Student Concept Guide & Sidebar Trigger Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/90 bg-linear-to-r from-indigo-50/90 via-purple-50/70 to-white px-5 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-2xs">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-indigo-950">
                Oligopoly Decision Guide: Cournot vs. Bertrand vs. Stackelberg
              </span>
              <span className="rounded bg-indigo-200/80 px-1.5 py-0.5 text-[10px] font-bold text-indigo-900">
                Core Theory
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Explore why real-world firms choose quantity vs. price strategies, how capacity lead times shape competition, and how first-mover commitment influences profits.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsSidebarOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Open Model Comparison Sidebar</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Model 1: Cournot-Nash Equilibrium */}
      {activeModel === 'cournot' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700 flex items-center justify-between">
                <span>Simultaneous Quantity Competition</span>
                <InfoTooltip
                  title="Why Quantity Competition (Cournot)?"
                  content="In heavy manufacturing industries (commercial jets, memory chips, auto assembly), adjusting capacity takes months or years. Firms make upfront capacity commitments, and market price clears total output."
                  formula="P = Pmax - b · (q₁ + q₂)"
                  takeaway="Capacity lead times naturally induce Cournot quantity competition (Kreps-Scheinkman Theorem)."
                  variant="purple"
                />
              </span>
              <h3 className="text-base font-black text-slate-900 flex items-center justify-between">
                <span>Cournot-Nash Duopoly &amp; Best Response Curves</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                In a Cournot oligopoly, each firm chooses its production quantity <strong>simultaneously</strong>. Neither firm takes price as given; instead, each firm determines its output where <code>MR(q₁ | q₂) = MC(q₁)</code>.
              </p>
              <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3 text-xs text-purple-950 space-y-1">
                <div className="flex items-center justify-between">
                  <strong>The Nash Equilibrium Condition:</strong>
                  <InfoTooltip
                    title="Nash Equilibrium Definition"
                    content="A stable outcome where each firm chooses an action that is optimal given the choice of the rival firm. Neither firm has an incentive to unilaterally deviate."
                    formula="q₁* = R₁(q₂*)  and  q₂* = R₂(q₁*)"
                    takeaway="Mutual best responses: no regrets given rival actions."
                    variant="purple"
                  />
                </div>
                <p>
                  No firm has an incentive to unilaterally deviate from its output. Each firm is simultaneously playing its best response: <code>q₁* = R₁(q₂*)</code> and <code>q₂* = R₂(q₁*)</code>.
                </p>
              </div>

              {/* Rival Output Slider */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex justify-between text-xs font-semibold items-center">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <span>Rival Firm 2 Output (q₂):</span>
                    <InfoTooltip
                      title="Strategic Substitutes"
                      content="In Cournot competition, outputs are strategic substitutes: when Firm 2 increases output, market price falls, shifting Firm 1's residual marginal revenue down and causing Firm 1 to reduce its optimal output."
                      takeaway="Downsloping reaction curve: higher rival output forces you to cut back."
                      variant="rose"
                    />
                  </span>
                  <span className="font-mono text-base font-bold text-rose-700">
                    {cournotRivalQ} units
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="50"
                  step="1"
                  value={cournotRivalQ}
                  onChange={(e) => setCournotRivalQ(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-rose-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>5 units (Restricted)</span>
                  <span>Nash q₂* = {equilibria.cournot.firm2Quantity} units</span>
                  <span>50 units (Aggressive)</span>
                </div>
              </div>

              {/* Best Response Calculation */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <span>Your Firm 1 Best Response:</span>
                    <InfoTooltip
                      title="Best Response Function R₁(q₂)"
                      content="The best response curve calculates the exact profit-maximizing output q₁ for Firm 1 given any level of rival output q₂. It is found by solving dΠ₁/dq₁ = 0."
                      formula="q₁ = R₁(q₂) = (Pmax - MC - b · q₂) / (2b)"
                      takeaway="Always balances the margin between price erosion and marginal production cost."
                      variant="emerald"
                    />
                  </span>
                  <span className="font-mono font-black text-emerald-700 text-sm">
                    q₁ = R₁(q₂) = {cournotBestResp1} units
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-200/60">
                  <div>
                    <span className="text-slate-500">Market Price:</span>
                    <p className="font-mono font-bold text-blue-700">${cournotPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Firm 1 Profit:</span>
                    <p className="font-mono font-bold text-emerald-700">
                      ${cournotProf1.toFixed(0)}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setCournotRivalQ(equilibria.cournot.firm2Quantity)}
                className="w-full rounded-xl bg-purple-600 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-purple-700 flex items-center justify-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Snap to Mutual Nash Equilibrium ({equilibria.cournot.firm1Quantity}, {equilibria.cournot.firm2Quantity})</span>
              </button>
            </div>
          </div>

          {/* Right Column: Reaction Curves SVG Diagram */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100 text-xs">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <span>Best Response (Reaction) Curve Space</span>
                  <InfoTooltip
                    title="Reaction Curve Intersection"
                    content="The green curve R₁(q₂) shows Firm 1's best response to Firm 2's output. The red curve R₂(q₁) shows Firm 2's best response. The point where they cross is the unique Nash Equilibrium."
                    takeaway="At the intersection, both firms are simultaneously satisfied with their choices."
                    variant="purple"
                  />
                </span>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    R₁(q₂)
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-rose-700">
                    <span className="h-2 w-2 rounded-full bg-rose-600" />
                    R₂(q₁)
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-purple-700">
                    <span className="h-2 w-2 rounded-full bg-purple-600" />
                    Nash Point
                  </span>
                </div>
              </div>

              {/* Reaction Curve Graph */}
              <svg viewBox="0 0 540 320" className="w-full select-none">
                {/* Axes */}
                <line x1="50" y1="280" x2="510" y2="280" stroke="#94a3b8" strokeWidth="1.5" />
                <line x1="50" y1="20" x2="50" y2="280" stroke="#94a3b8" strokeWidth="1.5" />

                <text x="280" y="310" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">
                  Firm 1 Output (q₁)
                </text>
                <text
                  x="14"
                  y="150"
                  textAnchor="middle"
                  transform="rotate(-90, 14, 150)"
                  className="fill-slate-600 text-[11px] font-bold"
                >
                  Firm 2 Output (q₂)
                </text>

                {/* Scale helper */}
                {/* Max q is 60 */}
                {/* R1: q1 = R1(q2) => x=scale(r1), y=scale(q2) */}
                {reactionPoints.length > 1 && (
                  <path
                    d={reactionPoints.reduce((acc, pt, idx) => {
                      const x = 50 + (pt.r1 / 60) * 440;
                      const y = 280 - (pt.q2 / 60) * 240;
                      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
                    }, '')}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.8"
                  />
                )}

                {/* R2: q2 = R2(q1) => x=scale(q1), y=scale(r2) */}
                {reactionPoints.length > 1 && (
                  <path
                    d={reactionPoints.reduce((acc, pt, idx) => {
                      const x = 50 + (pt.q2 / 60) * 440;
                      const y = 280 - (pt.r2 / 60) * 240;
                      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
                    }, '')}
                    fill="none"
                    stroke="#e11d48"
                    strokeWidth="2.8"
                  />
                )}

                {/* Nash Equilibrium Intersection Point */}
                <circle
                  cx={50 + (equilibria.cournot.firm1Quantity / 60) * 440}
                  cy={280 - (equilibria.cournot.firm2Quantity / 60) * 240}
                  r="6"
                  fill="#7c3aed"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={Math.min(370, 50 + (equilibria.cournot.firm1Quantity / 60) * 440 + 8)}
                  y={Math.max(24, 280 - (equilibria.cournot.firm2Quantity / 60) * 240 - 8)}
                  className="fill-purple-900 text-[11px] font-black"
                >
                  Cournot-Nash ({equilibria.cournot.firm1Quantity}, {equilibria.cournot.firm2Quantity})
                </text>

                {/* Active Slider Indicator */}
                <circle
                  cx={50 + (cournotBestResp1 / 60) * 440}
                  cy={280 - (cournotRivalQ / 60) * 240}
                  r="5"
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </svg>

              <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs border-t border-slate-100 pt-2">
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="text-slate-400 block text-[10px]">Nash Price</span>
                  <span className="font-mono font-bold text-slate-800">
                    ${equilibria.cournot.marketPrice}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="text-slate-400 block text-[10px]">Industry Output</span>
                  <span className="font-mono font-bold text-slate-800">
                    {equilibria.cournot.marketQuantity} u
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="text-slate-400 block text-[10px]">Firm 1 Profit</span>
                  <span className="font-mono font-bold text-emerald-700">
                    ${equilibria.cournot.firm1Profit}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <span className="text-slate-400 block text-[10px]">Consumer Surplus</span>
                  <span className="font-mono font-bold text-blue-700">
                    ${equilibria.cournot.consumerSurplus}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Model 2: Stackelberg Leader-Follower Equilibrium */}
      {activeModel === 'stackelberg' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Crown className="h-3.5 w-3.5" /> Sequential Commitment
                </span>
                <InfoTooltip
                  title="Why Sequential Strategy (Stackelberg)?"
                  content="Arises when an incumbent firm has historical technological patents, brand dominance, or early capital to build production capacity before rivals enter."
                  formula="Π(Leader) > Π(Cournot) > Π(Follower)"
                  takeaway="First-mover advantage allows the Leader to earn higher profit than in Cournot."
                  variant="amber"
                />
              </span>
              <h3 className="text-base font-black text-slate-900">
                Stackelberg Leader-Follower Model
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Firm 1 is the established <strong>Market Leader</strong> and moves first, committing to its production level. Firm 2 is the <strong>Follower</strong> and observes Firm 1&apos;s output before choosing its response.
              </p>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 space-y-1">
                <div className="flex items-center justify-between">
                  <strong>First-Mover Advantage:</strong>
                  <InfoTooltip
                    title="Credible Commitment"
                    content="The leader's first-mover advantage only works if the output decision is irreversible (e.g. sunk capital, built factories). A mere promise or bluff without physical commitment would not deter the follower."
                    takeaway="Sunk investment makes the high-output threat credible."
                    variant="amber"
                  />
                </div>
                <p>
                  The Leader anticipates the Follower&apos;s reaction function <code>q₂ = R₂(q₁)</code>. By committing to an aggressive capacity upfront, the Leader forces the Follower to back down and produce less!
                </p>
              </div>

              {/* Leader Output Slider */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex justify-between text-xs font-semibold items-center">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <span>Leader Firm 1 Output (q<sub>L</sub>):</span>
                    <InfoTooltip
                      title="Backward Induction in Stackelberg"
                      content="The Leader substitutes the Follower's best response function q₂ = R₂(q₁) directly into its own profit equation Π₁(q₁, R₂(q₁)) before choosing q₁. It maximizes profit knowing exactly how the follower will adapt."
                      formula="max(q₁)  P(q₁ + R₂(q₁)) · q₁ - TC(q₁)"
                      takeaway="Anticipating follower accommodation yields optimal leader output q_L* > q_Cournot*."
                      variant="amber"
                    />
                  </span>
                  <span className="font-mono text-base font-bold text-amber-700">
                    {stackelbergLeaderQ} units
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="65"
                  step="1"
                  value={stackelbergLeaderQ}
                  onChange={(e) => setStackelbergLeaderQ(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>15 u</span>
                  <span>Optimal Leader q<sub>L</sub>* = {equilibria.stackelberg.firm1Quantity} u</span>
                  <span>65 u</span>
                </div>
              </div>

              {/* Dynamic Follower Reaction Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Follower Firm 2 Consequence:</span>
                  <span className="font-mono font-bold text-rose-700">
                    q<sub>F</sub> = R₂(q<sub>L</sub>) = {stackFollowerQ} units
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-200/60">
                  <div className="rounded bg-white p-2 border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Leader Profit (Firm 1):</span>
                    <span className="font-mono font-black text-amber-700">
                      ${stackLeaderProf.toFixed(0)}
                    </span>
                    {(() => {
                      const pctDiff = Math.round(
                        ((stackLeaderProf - equilibria.cournot.firm1Profit) /
                          Math.max(1, equilibria.cournot.firm1Profit)) *
                          100
                      );
                      return (
                        <span
                          className={`text-[10px] block font-semibold ${
                            pctDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {pctDiff >= 0 ? '+' : ''}
                          {pctDiff}% vs Cournot
                        </span>
                      );
                    })()}
                  </div>
                  <div className="rounded bg-white p-2 border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Follower Profit (Firm 2):</span>
                    <span className="font-mono font-bold text-slate-700">
                      ${stackFollowerProf.toFixed(0)}
                    </span>
                    <span className="text-[10px] text-rose-600 block font-semibold">
                      Disadvantaged
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Comparison Table Stackelberg vs Cournot */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-slate-900 text-sm">
                Stackelberg vs. Cournot Strategic Comparison:
              </h4>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold uppercase">
                    <tr>
                      <th className="p-3">Equilibrium Metric</th>
                      <th className="p-3">Cournot (Simultaneous)</th>
                      <th className="p-3">Stackelberg (Sequential)</th>
                      <th className="p-3">Economic Interpretation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-3 font-semibold text-slate-800">Leader Output (q₁)</td>
                      <td className="p-3 font-mono">{equilibria.cournot.firm1Quantity} u</td>
                      <td className="p-3 font-mono font-bold text-amber-700">
                        {equilibria.stackelberg.firm1Quantity} u
                      </td>
                      <td className="p-3 text-slate-500">Leader commits to larger scale</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800">Follower Output (q₂)</td>
                      <td className="p-3 font-mono">{equilibria.cournot.firm2Quantity} u</td>
                      <td className="p-3 font-mono font-bold text-rose-700">
                        {equilibria.stackelberg.firm2Quantity} u
                      </td>
                      <td className="p-3 text-slate-500">Follower is crowded out</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800">Total Market Quantity</td>
                      <td className="p-3 font-mono">{equilibria.cournot.marketQuantity} u</td>
                      <td className="p-3 font-mono font-bold text-emerald-700">
                        {equilibria.stackelberg.marketQuantity} u
                      </td>
                      <td className="p-3 text-slate-500">Higher total industry supply</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800">Market Price</td>
                      <td className="p-3 font-mono">${equilibria.cournot.marketPrice}</td>
                      <td className="p-3 font-mono font-bold text-blue-700">
                        ${equilibria.stackelberg.marketPrice}
                      </td>
                      <td className="p-3 text-slate-500">Lower price benefits consumers</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800">Leader Profit (Π₁)</td>
                      <td className="p-3 font-mono">${equilibria.cournot.firm1Profit}</td>
                      <td className="p-3 font-mono font-black text-amber-700">
                        ${equilibria.stackelberg.firm1Profit}
                      </td>
                      <td className="p-3 text-emerald-600 font-bold">First-Mover Premium!</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Model 3: Bertrand Price Competition */}
      {activeModel === 'bertrand' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700 flex items-center justify-between">
                <span>Simultaneous Price Competition</span>
                <InfoTooltip
                  title="Why Price Competition (Bertrand)?"
                  content="Applies when products are homogeneous, output can adjust quickly without lengthy lead times, and consumers compare posted prices instantly (e.g. online retail, adjacent gas stations)."
                  formula="P₁* = P₂* = MC"
                  takeaway="With zero product differentiation, price undercutting drives profits to zero."
                  variant="rose"
                />
              </span>
              <h3 className="text-base font-black text-slate-900">
                The Bertrand Paradox &amp; Price Wars
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                In a Bertrand oligopoly, firms compete by choosing <strong>prices</strong> rather than quantities. If products are identical, consumers buy exclusively from the firm with the lowest price.
              </p>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-950 space-y-1">
                <div className="flex items-center justify-between">
                  <strong>The Bertrand Paradox:</strong>
                  <InfoTooltip
                    title="The Bertrand Trap"
                    content="Even with only TWO firms, price competition forces economic profits to zero. If P > MC, each firm has an incentive to undercut by 1 cent and capture 100% of industry volume, until P = MC."
                    takeaway="Market outcome matches perfect competition despite only having a duopoly."
                    variant="rose"
                  />
                </div>
                <p>
                  As long as price is above Marginal Cost, each firm has an incentive to undercut its rival by just $0.01 to capture the entire market. This relentless undercutting continues until <code>P = MC</code>, driving economic profits to ZERO even with only two firms!
                </p>
              </div>

              {/* Interactive Price War Sim */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">Your Firm 1 Price (P₁):</span>
                    <span className="font-mono text-base font-bold text-blue-700">
                      ${bertrandPrice1}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="35"
                    max="110"
                    step="1"
                    value={bertrandPrice1}
                    onChange={(e) => setBertrandPrice1(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">Rival Firm 2 Price (P₂):</span>
                    <span className="font-mono text-base font-bold text-rose-700">
                      ${bertrandPrice2}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="35"
                    max="110"
                    step="1"
                    value={bertrandPrice2}
                    onChange={(e) => setBertrandPrice2(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-rose-600"
                  />
                </div>

                {/* Outcome Display */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                  <strong className="block font-bold text-slate-800">Price War Result:</strong>
                  {bertrandPrice1 < bertrandPrice2 ? (
                    <p className="text-emerald-700 font-semibold">
                      🎉 Firm 1 undercuts Firm 2! Firm 1 captures 100% of consumer demand. Firm 2 gets 0 sales.
                    </p>
                  ) : bertrandPrice1 > bertrandPrice2 ? (
                    <p className="text-rose-700 font-semibold">
                      ⚠️ Firm 2 undercuts Firm 1! Firm 2 captures the whole market. Your sales drop to 0!
                    </p>
                  ) : (
                    <p className="text-slate-700 font-semibold">
                      ⚖️ Equal prices: Market demand split 50/50 between both firms.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Bertrand Insights Card */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-slate-900 text-sm">
                How Real-World Oligopolies Escape the Bertrand Trap:
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
                  <strong className="text-slate-900 block font-bold">1. Product Differentiation</strong>
                  <p className="text-slate-600 mt-1">
                    Branding, patent protection, and styling make products imperfect substitutes (e.g. iPhone vs Galaxy), granting pricing power so P &gt; MC.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
                  <strong className="text-slate-900 block font-bold">2. Capacity Constraints</strong>
                  <p className="text-slate-600 mt-1">
                    If neither firm can supply the entire market alone (Edgeworth paradox), price undercutting stops well above marginal cost.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
                  <strong className="text-slate-900 block font-bold">3. Repeated Game &amp; Tacit Collusion</strong>
                  <p className="text-slate-600 mt-1">
                    Firms interact indefinitely across quarters. A &ldquo;tit-for-tat&rdquo; trigger strategy punishes undercutting, enforcing high prices.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/60">
                  <strong className="text-slate-900 block font-bold">4. Consumer Switching Costs</strong>
                  <p className="text-slate-600 mt-1">
                    Ecosystem lock-in and contracts prevent immediate customer exodus when a rival discounts by pennies.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Model 4: Cartel Stability & Cheating Incentive Payoff Matrix Calculator */}
      {activeModel === 'cartel' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center justify-between">
                <span>Cooperation vs. Defection</span>
                <InfoTooltip
                  title="Collusion & Cartels"
                  content="Firms jointly act like a monopoly, choosing the single output level where industry MR = MC to maximize joint profits."
                  takeaway="Joint profit maximization is Pareto optimal for firms, but reduces consumer surplus."
                  variant="emerald"
                />
              </span>
              <h3 className="text-base font-black text-slate-900">
                The Cartel Prisoner&apos;s Dilemma
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                When oligopoly firms collude, they restrict output to earn joint monopoly profits. Yet every cartel faces an inherent structural temptation: unilaterally expanding output or secretly discounting generates a short-run <strong>cheating windfall</strong>!
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 shadow-xs space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-rose-950">
                  <strong className="font-bold uppercase tracking-wider text-rose-800">
                    Why Repeated Interaction Matters (Grim Trigger)
                  </strong>
                  <InfoTooltip
                    title="Dominant Strategy in One-Shot Games"
                    content="In a single period, cheating is a dominant strategy. In repeated quarters, rivals can punish defectors with Cournot-Nash reversion or a Bertrand price war if firms are patient enough (δ ≥ δ*)."
                    takeaway="Self-interest breaks one-shot cartels unless future punishment outweighs immediate cheating gains."
                    variant="rose"
                  />
                </div>
                <p className="text-xs text-rose-950 leading-relaxed">
                  In a one-shot game, cheating dominates and traps firms in the low-profit Nash equilibrium. Use the calculator below to test when patience (<strong>δ</strong>), monitoring (<strong>p</strong>), firm count (<strong>N</strong>), and punishment severity stabilize collusion.
                </p>
              </div>
              <div className="pt-1">
                <button
                  onClick={() => setActiveModel('payoff_matrix')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer"
                >
                  <Grid className="h-3.5 w-3.5" />
                  <span>Explore Custom 2×2 &amp; 3×3 Price/Quantity Strategies &rarr;</span>
                </button>
              </div>
            </div>
          </div>

          <CartelStabilityCalculator params={params} />
        </div>
      )}

      {/* Model 5: Interactive Payoff Matrix Component */}
      {activeModel === 'payoff_matrix' && (
        <InteractivePayoffMatrix params={params} />
      )}

      {/* Comparative Model Decision Guide Sidebar / Slide-Over Drawer */}
      <GameTheorySidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        params={params}
        onSelectModel={setActiveModel}
      />
    </div>
  );
};
