import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Scale,
  Crown,
  Swords,
  TrendingDown,
  Sparkles,
  ArrowRight,
  HelpCircle,
  CheckCircle2,
  Building2,
  Flame,
  Pill,
  Plane,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { OligopolyModel, SimulationParams } from '../types/economics';
import { calculateGameTheoryEquilibria } from '../utils/economicMath';

interface GameTheorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  params: SimulationParams;
  onSelectModel: (model: OligopolyModel) => void;
}

export const GameTheorySidebar: React.FC<GameTheorySidebarProps> = ({
  isOpen,
  onClose,
  params,
  onSelectModel,
}) => {
  const [activeCaseStudy, setActiveCaseStudy] = useState<'aviation' | 'gas_stations' | 'pharma'>(
    'aviation'
  );
  const [expandedSection, setExpandedSection] = useState<'why_strategies' | 'table' | 'case_studies'>(
    'why_strategies'
  );

  const equilibria = calculateGameTheoryEquilibria(params);

  if (!isOpen) return null;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] lg:w-[540px] bg-white border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200"
      aria-label="Oligopoly Model Comparison & Strategic Intuition Guide"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-900 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600/30 text-purple-300 border border-purple-500/40">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
              Comparative Economics Primer
            </span>
            <h3 className="text-sm font-black text-white leading-tight">
              Nash, Bertrand &amp; Stackelberg Compared
            </h3>
          </div>
        </div>

        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 text-slate-800 text-xs">
        {/* Core Lesson Banner */}
        <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-purple-900 font-bold">
            <Sparkles className="h-4 w-4 text-purple-700" />
            <span>The Fundamental Strategic Question:</span>
          </div>
          <p className="text-purple-950 text-xs leading-relaxed">
            In oligopoly, firms are <strong>mutually interdependent</strong>. The equilibrium outcome depends decisively on two structural rules of the game:
          </p>
          <ol className="list-decimal list-inside space-y-1 font-semibold text-purple-900 text-[11px]">
            <li>
              <strong>Choice Variable:</strong> Do firms commit to <em>Quantity/Capacity</em> (q) or do they compete on <em>Price</em> (P)?
            </li>
            <li>
              <strong>Timing:</strong> Do firms move <em>Simultaneously</em> (Cournot/Bertrand) or <em>Sequentially</em> with a first mover (Stackelberg)?
            </li>
          </ol>
        </div>

        {/* Section 1: Why Do Firms Choose Different Strategies? */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <button
            onClick={() =>
              setExpandedSection(expandedSection === 'why_strategies' ? 'table' : 'why_strategies')
            }
            className="w-full flex items-center justify-between p-3.5 bg-slate-50 border-b border-slate-200 text-left font-bold text-slate-900 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-indigo-600" />
              <span>Why Do Firms Choose Different Strategies?</span>
            </div>
            {expandedSection === 'why_strategies' ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {expandedSection === 'why_strategies' && (
            <div className="p-4 space-y-3.5 leading-relaxed text-slate-600">
              <div className="space-y-1 border-l-2 border-purple-500 pl-3">
                <strong className="text-slate-900 text-xs block">
                  1. The Capacity Commitment Rule (Cournot Outcome)
                </strong>
                <p>
                  <strong>When chosen:</strong> When building production capacity requires massive sunk capital and lengthy lead times (e.g., semiconductor foundries, aircraft manufacturing, chemical refineries).
                </p>
                <p className="text-[11px] text-slate-500 italic">
                  <strong>The Kreps-Scheinkman Theorem:</strong> If firms first choose capacity (which is slow to alter) and then compete on price, the market equilibrium is mathematically identical to the <strong>Cournot-Nash equilibrium</strong>!
                </p>
              </div>

              <div className="space-y-1 border-l-2 border-rose-500 pl-3">
                <strong className="text-slate-900 text-xs block">
                  2. Rapid Adjustment &amp; Price Transparency (Bertrand Outcome)
                </strong>
                <p>
                  <strong>When chosen:</strong> When products are near-identical, marginal costs are steady, and firms can quickly expand production to fulfill customer orders (e.g., airline ticket platforms, gas stations, wholesale commodities).
                </p>
                <p className="text-[11px] text-slate-500 italic">
                  A firm that undercuts rival price by a fraction captures immediate volume. The resulting price war drives P → MC, eliminating economic profit.
                </p>
              </div>

              <div className="space-y-1 border-l-2 border-amber-500 pl-3">
                <strong className="text-slate-900 text-xs block">
                  3. First-Mover Power &amp; Sunk Investment (Stackelberg Outcome)
                </strong>
                <p>
                  <strong>When chosen:</strong> When an incumbent firm possesses early technological patents, dominant brand equity, or builds a massive facility first (e.g., pioneer biotech therapeutics, Intel in microprocessor architecture).
                </p>
                <p className="text-[11px] text-slate-500 italic">
                  The Leader&apos;s commitment is <strong>credible</strong> because building the facility is irreversible. The Follower accepts that the Leader will not back down and accommodates by producing less.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Live Mathematical Equilibrium Comparison */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <button
            onClick={() =>
              setExpandedSection(expandedSection === 'table' ? 'why_strategies' : 'table')
            }
            className="w-full flex items-center justify-between p-3.5 bg-slate-50 border-b border-slate-200 text-left font-bold text-slate-900 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-purple-600" />
              <span>Live Market Comparison (Calculated from Current Costs)</span>
            </div>
            {expandedSection === 'table' ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {expandedSection === 'table' && (
            <div className="p-3.5 space-y-3">
              <p className="text-[11px] text-slate-500">
                Notice how the strategic structure shapes market price, output, and firm profits:
              </p>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 font-bold text-slate-700">
                    <tr>
                      <th className="p-2">Model</th>
                      <th className="p-2">Strategy</th>
                      <th className="p-2">Price (P)</th>
                      <th className="p-2">Total Q</th>
                      <th className="p-2">Firm 1 Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {/* Cartel / Collusion */}
                    <tr className="bg-emerald-50/40">
                      <td className="p-2 font-bold text-emerald-900">
                        <div className="flex items-center gap-1">
                          <Sparkles className="h-3 w-3 text-emerald-600" />
                          <span>Cartel (Collusion)</span>
                        </div>
                      </td>
                      <td className="p-2 text-slate-600">Joint Monopoly Q</td>
                      <td className="p-2 font-mono font-bold text-slate-900">${equilibria.cartel.marketPrice}</td>
                      <td className="p-2 font-mono">{equilibria.cartel.marketQuantity} u</td>
                      <td className="p-2 font-mono font-bold text-emerald-700">${equilibria.cartel.firm1Profit} (Max)</td>
                    </tr>

                    {/* Stackelberg Leader */}
                    <tr className="bg-amber-50/40">
                      <td className="p-2 font-bold text-amber-900">
                        <div className="flex items-center gap-1">
                          <Crown className="h-3 w-3 text-amber-600" />
                          <span>Stackelberg</span>
                        </div>
                      </td>
                      <td className="p-2 text-slate-600">Sequential Q</td>
                      <td className="p-2 font-mono font-bold text-slate-900">${equilibria.stackelberg.marketPrice}</td>
                      <td className="p-2 font-mono">{equilibria.stackelberg.marketQuantity} u</td>
                      <td className="p-2 font-mono font-bold text-amber-700">
                        ${equilibria.stackelberg.firm1Profit} (Leader)
                      </td>
                    </tr>

                    {/* Cournot Duopoly */}
                    <tr className="bg-purple-50/40">
                      <td className="p-2 font-bold text-purple-900">
                        <div className="flex items-center gap-1">
                          <Scale className="h-3 w-3 text-purple-600" />
                          <span>Cournot-Nash</span>
                        </div>
                      </td>
                      <td className="p-2 text-slate-600">Simultaneous Q</td>
                      <td className="p-2 font-mono font-bold text-slate-900">${equilibria.cournot.marketPrice}</td>
                      <td className="p-2 font-mono">{equilibria.cournot.marketQuantity} u</td>
                      <td className="p-2 font-mono font-bold text-purple-700">${equilibria.cournot.firm1Profit}</td>
                    </tr>

                    {/* Bertrand Price War */}
                    <tr className="bg-rose-50/40">
                      <td className="p-2 font-bold text-rose-900">
                        <div className="flex items-center gap-1">
                          <Flame className="h-3 w-3 text-rose-600" />
                          <span>Bertrand</span>
                        </div>
                      </td>
                      <td className="p-2 text-slate-600">Simultaneous P</td>
                      <td className="p-2 font-mono font-bold text-slate-900">${equilibria.bertrand.marketPrice}</td>
                      <td className="p-2 font-mono">{equilibria.bertrand.marketQuantity} u</td>
                      <td className="p-2 font-mono font-bold text-rose-700">${equilibria.bertrand.firm1Profit} (Min)</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Equilibrium Ranking Summary */}
              <div className="rounded-lg bg-slate-50 p-2.5 text-[11px] space-y-1 border border-slate-200">
                <span className="font-bold text-slate-800 block">General Equilibrium Rankings:</span>
                <p>
                  • <strong>Market Price:</strong> P(Cartel) &gt; P(Cournot) &gt; P(Stackelberg) &gt; P(Bertrand) ≈ MC
                </p>
                <p>
                  • <strong>Industry Output:</strong> Q(Bertrand) &gt; Q(Stackelberg) &gt; Q(Cournot) &gt; Q(Cartel)
                </p>
                <p>
                  • <strong>Consumer Welfare:</strong> Consumers prefer <strong>Bertrand</strong> (lowest price), while firms maximize joint profits in <strong>Cartel</strong>.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Industry Case Studies */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-emerald-600" />
              <span>Real-World Industry Applications</span>
            </h4>
            <span className="text-[10px] text-slate-400">Which model applies?</span>
          </div>

          {/* Case Study Buttons */}
          <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
            <button
              onClick={() => setActiveCaseStudy('aviation')}
              className={`rounded-lg p-2 flex flex-col items-center gap-1 text-center transition-all cursor-pointer ${
                activeCaseStudy === 'aviation'
                  ? 'bg-purple-100 text-purple-900 border border-purple-300 font-bold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Plane className="h-4 w-4 text-purple-600" />
              <span>Boeing &amp; Airbus</span>
            </button>

            <button
              onClick={() => setActiveCaseStudy('gas_stations')}
              className={`rounded-lg p-2 flex flex-col items-center gap-1 text-center transition-all cursor-pointer ${
                activeCaseStudy === 'gas_stations'
                  ? 'bg-rose-100 text-rose-900 border border-rose-300 font-bold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Flame className="h-4 w-4 text-rose-600" />
              <span>Retail Gasoline</span>
            </button>

            <button
              onClick={() => setActiveCaseStudy('pharma')}
              className={`rounded-lg p-2 flex flex-col items-center gap-1 text-center transition-all cursor-pointer ${
                activeCaseStudy === 'pharma'
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Pill className="h-4 w-4 text-amber-600" />
              <span>Biotech Patents</span>
            </button>
          </div>

          {/* Active Case Study Details */}
          {activeCaseStudy === 'aviation' && (
            <div className="rounded-lg bg-purple-50/60 border border-purple-200 p-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-950">Commercial Airplanes (Boeing vs. Airbus)</span>
                <span className="rounded bg-purple-200 px-2 py-0.5 font-bold text-purple-900 text-[10px]">
                  Cournot Model
                </span>
              </div>
              <p className="text-purple-900 leading-relaxed">
                Aircraft production takes 3 to 7 years of lead time with massive upfront tooling and assembly line capacity. Because output cannot be changed instantaneously, each manufacturer plans production slot rates (e.g. 50 planes/month). Once output is committed, market prices adjust to absorb total supply.
              </p>
              <button
                onClick={() => {
                  onSelectModel('cournot');
                  onClose();
                }}
                className="inline-flex items-center gap-1 font-bold text-purple-700 hover:text-purple-900 cursor-pointer pt-1"
              >
                <span>Jump to Cournot Simulator</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}

          {activeCaseStudy === 'gas_stations' && (
            <div className="rounded-lg bg-rose-50/60 border border-rose-200 p-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-950">Competing Gas Stations on the Same Corner</span>
                <span className="rounded bg-rose-200 px-2 py-0.5 font-bold text-rose-900 text-[10px]">
                  Bertrand Model
                </span>
              </div>
              <p className="text-rose-900 leading-relaxed">
                Gasoline is homogeneous (87 octane fuel is identical across brands), and prices are posted on large, transparent road signs. A driver will pull into the station that is $0.02 cheaper per gallon. This creates fierce Bertrand price undercutting that squeezes margins to near wholesale cost.
              </p>
              <button
                onClick={() => {
                  onSelectModel('bertrand');
                  onClose();
                }}
                className="inline-flex items-center gap-1 font-bold text-rose-700 hover:text-rose-900 cursor-pointer pt-1"
              >
                <span>Jump to Bertrand Simulator</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}

          {activeCaseStudy === 'pharma' && (
            <div className="rounded-lg bg-amber-50/60 border border-amber-200 p-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-950">First-In-Class Pioneer Drug vs. Generic Entrant</span>
                <span className="rounded bg-amber-200 px-2 py-0.5 font-bold text-amber-900 text-[10px]">
                  Stackelberg Model
                </span>
              </div>
              <p className="text-amber-900 leading-relaxed">
                The pioneer pharmaceutical company invests hundreds of millions in clinical trials and secures FDA exclusivity, becoming the entrenched Leader. Generic manufacturers enter years later as Followers, knowing they must accept residual market demand rather than trying to match the Leader&apos;s established scale.
              </p>
              <button
                onClick={() => {
                  onSelectModel('stackelberg');
                  onClose();
                }}
                className="inline-flex items-center gap-1 font-bold text-amber-700 hover:text-amber-900 cursor-pointer pt-1"
              >
                <span>Jump to Stackelberg Simulator</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer / Quick Dismiss */}
      <div className="border-t border-slate-200 p-3.5 bg-slate-50 flex items-center justify-between">
        <span className="text-[11px] text-slate-500 font-semibold">
          Principles of Microeconomics · Oligopoly Strategy
        </span>
        <button
          onClick={onClose}
          className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Close Primer
        </button>
      </div>
    </aside>
  );
};
