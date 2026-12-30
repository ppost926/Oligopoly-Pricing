import React from 'react';
import { X, BookOpen, Calculator, Sparkles, AlertCircle, Swords } from 'lucide-react';
import { SimulationParams, FirmMetrics } from '../types/economics';
import { getLinearCostCoeff } from '../utils/economicMath';

interface MathExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
  params: SimulationParams;
  metrics: FirmMetrics;
}

export const MathExplainerModal: React.FC<MathExplainerModalProps> = ({
  isOpen,
  onClose,
  params,
  metrics,
}) => {
  if (!isOpen) return null;

  const c1 = getLinearCostCoeff(params);
  const c2 = params.quadraticCostCoeff;
  const c3 = params.cubicCostCoeff;
  const FC = params.fixedCost + params.lumpSumTax;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Mathematical Foundations &amp; Derivations
              </h3>
              <p className="text-xs text-slate-500">
                Principles of Microeconomics · U-Shaped Costs &amp; Game Theory Oligopoly
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-6 text-sm text-slate-700">
          {/* Section 1: U-Shaped Cost Functions */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <h4 className="flex items-center gap-2 font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              1. The U-Shaped Short-Run Cost Functions
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              Production initially exhibits gains from labor specialization (falling marginal costs), followed by diminishing returns as plant capacity is squeezed (rising marginal costs):
            </p>
            <div className="my-2 rounded-lg bg-white p-3 font-mono text-xs text-slate-800 shadow-inner space-y-1">
              <div>Total Cost: TC(q) = FC + c₁ · q - c₂ · q² + c₃ · q³</div>
              <div className="text-emerald-700 font-bold">Marginal Cost: MC(q) = dTC/dq = c₁ - 2c₂ · q + 3c₃ · q² (U-shaped)</div>
              <div className="text-amber-700">Average Variable Cost: AVC(q) = c₁ - c₂ · q + c₃ · q² (U-shaped)</div>
              <div className="text-indigo-700">Average Total Cost: ATC(q) = FC/q + AVC(q) (U-shaped)</div>
            </div>
            <div className="text-xs space-y-1 text-slate-600">
              <p>• <strong>Fixed Cost (FC):</strong> ${FC.toFixed(2)}</p>
              <p>• <strong>Linear Factor Price Base (c₁):</strong> ${c1.toFixed(2)} / unit</p>
              <p>• <strong>Curvature Parameters:</strong> c₂ = {c2}, c₃ = {c3}</p>
              <p className="text-indigo-800 font-medium">
                ⭐ <em>Textbook Property:</em> MC intersects both AVC and ATC exactly at their minimum points!
              </p>
            </div>
          </div>

          {/* Section 2: Oligopoly Strategic Price & Output Setting */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4">
            <h4 className="flex items-center gap-2 font-bold text-purple-950">
              <Swords className="h-4 w-4 text-purple-700" />
              2. Oligopoly Market Power &amp; Residual Demand
            </h4>
            <p className="mt-1 text-xs text-purple-900">
              Unlike perfect competition where P = MR, an oligopoly firm faces downward-sloping residual demand depending on rival output Q_rival:
            </p>
            <div className="my-2 rounded-lg bg-white p-3 font-mono text-xs text-slate-800 shadow-inner space-y-1">
              <div>P(q) = (P_max - b · Q_rival) - b · q</div>
              <div>TR(q) = P(q) · q = (P_max - b · Q_rival) · q - b · q²</div>
              <div className="font-bold text-purple-700">
                MR(q) = (P_max - b · Q_rival) - 2b · q  (Twice the slope of Demand!)
              </div>
            </div>
          </div>

          {/* Section 3: Game Theory Equilibria */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
            <h4 className="flex items-center gap-2 font-bold text-emerald-950">
              <Sparkles className="h-4 w-4 text-emerald-700" />
              3. The Game Theory Strategic Solution Concepts
            </h4>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-white p-3 border border-emerald-100">
                <strong className="block font-bold text-slate-900">Cournot-Nash:</strong>
                <p className="mt-1 text-slate-600">
                  Simultaneous quantity choice: MR₁(q₁ | q₂) = MC₁(q₁).
                  Both firms operate at the mutual intersection of their reaction curves: <code>q₁* = R₁(q₂*)</code>.
                </p>
              </div>

              <div className="rounded-lg bg-white p-3 border border-emerald-100">
                <strong className="block font-bold text-slate-900">Stackelberg Leader:</strong>
                <p className="mt-1 text-slate-600">
                  Sequential quantity choice: Leader moves first, substituting follower&apos;s reaction <code>q₂ = R₂(q₁)</code> into its revenue, capturing First-Mover Advantage!
                </p>
              </div>

              <div className="rounded-lg bg-white p-3 border border-emerald-100">
                <strong className="block font-bold text-slate-900">Bertrand Paradox:</strong>
                <p className="mt-1 text-slate-600">
                  Price competition: Firms undercut each other until <code>P = MC</code>, driving profits to zero despite having only two sellers!
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: The 6 Determinants as Mathematical Shifters */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900">
              4. Mathematical Shift Mechanics of the Six Determinants in Oligopoly
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 p-3 bg-white">
                <span className="font-bold text-slate-900">1. Resource Costs (w, m, e):</span>
                <p className="text-slate-600 mt-1">
                  Enters <code>c₁</code> directly. Raises intercept of U-shaped MC, shifting MC upward and shifting the best-response curve inward (ceding market share).
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 bg-white">
                <span className="font-bold text-slate-900">2. Technology (A):</span>
                <p className="text-slate-600 mt-1">
                  Flattens <code>c₃/A</code> and reduces unit costs, shifting U-shaped MC downward and shifting best response outward.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 bg-white">
                <span className="font-bold text-slate-900">3. Taxes &amp; Subsidies (t, s vs Lump-Sum):</span>
                <p className="text-slate-600 mt-1">
                  Per-unit policies shift MC directly. Lump-sum taxes shift ATC only; since dFC/dq = 0, optimal oligopoly output q* is unaffected!
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 bg-white">
                <span className="font-bold text-slate-900">4. Expectations (θ):</span>
                <p className="text-slate-600 mt-1">
                  Forward commitments, inventory reservation, and strategic threats across future quarters.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 bg-white">
                <span className="font-bold text-slate-900">5. Number of Competitors (N):</span>
                <p className="text-slate-600 mt-1">
                  As N rises in an oligopoly (from 2 to 6), Cournot price P* steadily converges downward toward competitive marginal cost.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 bg-white">
                <span className="font-bold text-slate-900">6. Prices of Other Goods:</span>
                <p className="text-slate-600 mt-1">
                  When alternate product prices surge, the firm diverts flexible factory lines, shifting its supply and reaction curve inward.
                </p>
              </div>
            </div>
          </div>

          {/* Section 5: Shutdown vs Breakeven Rule */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <h4 className="flex items-center gap-2 font-bold text-amber-950">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              5. Short-Run Shutdown vs. Long-Run Exit Criteria
            </h4>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-amber-900">
              <div className="rounded-lg bg-white p-2.5 border border-amber-100">
                <strong>Shutdown Rule (Short Run):</strong>
                <p className="mt-0.5">
                  If <code>P &lt; min(AVC)</code>, the firm loses more by producing than by closing. Minimum loss occurs at <code>q = 0</code>, losing only Fixed Cost.
                </p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-amber-100">
                <strong>Breakeven Point (Zero Profit):</strong>
                <p className="mt-0.5">
                  At <code>P = min(ATC)</code>, economic profit Π = 0. If <code>P &gt; min(ATC)</code>, the oligopoly earns positive economic rents.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
          >
            Close Explainer
          </button>
        </div>
      </div>
    </div>
  );
};
