import React, { useState } from 'react';
import {
  BookOpen,
  Hammer,
  Cpu,
  Receipt,
  TrendingUp,
  Users,
  Layers,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { DETERMINANTS_INFO } from '../data/determinantsData';
import { SupplyDeterminant } from '../types/economics';

export const SupplyCodex: React.FC = () => {
  const [selectedDet, setSelectedDet] = useState<SupplyDeterminant>('resource_costs');

  const detIcons = {
    resource_costs: Hammer,
    technology: Cpu,
    taxes_subsidies: Receipt,
    expectations: TrendingUp,
    competitors: Users,
    price_of_other_goods: Layers,
  };

  const currentDet = DETERMINANTS_INFO[selectedDet];
  const IconComponent = detIcons[selectedDet];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              The Supply Codex · Principles of Microeconomics Reference Guide
            </span>
            <h2 className="text-xl font-black text-slate-900">
              The Six Determinants of Supply
            </h2>
          </div>
        </div>
      </div>

      {/* Tabs for the 6 Determinants */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {(Object.keys(DETERMINANTS_INFO) as SupplyDeterminant[]).map((key) => {
          const item = DETERMINANTS_INFO[key];
          const Icon = detIcons[key];
          const isSelected = selectedDet === key;

          return (
            <button
              key={key}
              onClick={() => setSelectedDet(key)}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-center transition-all ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-bold shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  isSelected ? 'text-indigo-600' : 'text-slate-500'
                }`}
              />
              <span className="text-xs">{item.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Detailed Card for Selected Determinant */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
            <IconComponent className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Determinant Analysis
            </span>
            <h3 className="text-lg font-black text-slate-900">{currentDet.name}</h3>
          </div>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <div>
            <strong className="block text-xs uppercase tracking-wider text-slate-500 font-bold">
              Formal Definition
            </strong>
            <p className="mt-1 font-medium text-slate-800">{currentDet.definition}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <strong className="block text-xs uppercase tracking-wider text-emerald-800 font-bold">
                Firm-Level Microeconomic Impact
              </strong>
              <p className="mt-1 text-xs text-slate-600">{currentDet.firmImpact}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <strong className="block text-xs uppercase tracking-wider text-indigo-800 font-bold">
                Aggregate Market Equilibrium Impact
              </strong>
              <p className="mt-1 text-xs text-slate-600">{currentDet.marketImpact}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Crucial College-Level Distinctions Card */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <h4 className="text-sm font-bold text-amber-950 uppercase tracking-wide">
            Principles of Microeconomics · Essential Concepts &amp; Traps
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-amber-950">
          <div className="rounded-xl bg-white p-3.5 border border-amber-200 shadow-2xs space-y-1">
            <strong className="font-bold text-slate-900 block">
              1. Change in Supply vs. Change in Quantity Supplied
            </strong>
            <p className="text-slate-600">
              • <strong>Change in Quantity Supplied:</strong> Caused solely by a change in the good’s <em>own price</em> (P). This is a <strong>movement along</strong> a stationary supply curve.
              <br />
              • <strong>Change in Supply:</strong> Caused by any of the <strong>6 non-price determinants</strong>. This physically <strong>shifts</strong> the entire curve left or right.
            </p>
          </div>

          <div className="rounded-xl bg-white p-3.5 border border-amber-200 shadow-2xs space-y-1">
            <strong className="font-bold text-slate-900 block">
              2. Per-Unit vs. Lump-Sum Taxes
            </strong>
            <p className="text-slate-600">
              • <strong>Per-Unit Tax (t):</strong> Adds directly to Marginal Cost (MC_new = MC + t), shifting firm and market supply leftward.
              <br />
              • <strong>Lump-Sum Tax (T):</strong> Increases Fixed Cost only. Because d(FC)/dq = 0, Marginal Cost is completely unchanged! In the short run, optimal output q* does not shift!
            </p>
          </div>

          <div className="rounded-xl bg-white p-3.5 border border-amber-200 shadow-2xs space-y-1">
            <strong className="font-bold text-slate-900 block">
              3. The Individual Supply Curve Identity
            </strong>
            <p className="text-slate-600">
              The individual firm’s short-run supply curve is <strong>identical to its Marginal Cost (MC) curve above the minimum of the Average Variable Cost (min AVC)</strong> curve. At any price below min(AVC), the firm shuts down (q = 0).
            </p>
          </div>

          <div className="rounded-xl bg-white p-3.5 border border-amber-200 shadow-2xs space-y-1">
            <strong className="font-bold text-slate-900 block">
              4. Prices of Other Goods (Substitutes in Production)
            </strong>
            <p className="text-slate-600">
              When a company can produce Product A (sedans) or Product B (vans) with the same factory equipment, a price surge in Product B raises the opportunity cost of making Product A. The firm shifts factory lines to Product B, causing the supply curve of Product A to <strong>shift LEFT</strong>!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
