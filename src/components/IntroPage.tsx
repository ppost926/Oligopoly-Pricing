import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  Receipt,
  Sliders,
  Swords,
  Zap,
  FileCheck2,
  UserCheck,
  CheckCircle2,
} from 'lucide-react';
import { useAssignment } from '../context/AssignmentContext';

export type AppTabId =
  | 'intro'
  | 'campaign'
  | 'codex'
  | 'drill'
  | 'resource_timeline'
  | 'policy'
  | 'sandbox'
  | 'game_theory'
  | 'quiz_bank'
  | 'assessment';

interface IntroPageProps {
  onNavigate: (tab: Exclude<AppTabId, 'intro'>) => void;
}

interface ModuleGuideItem {
  id: Exclude<AppTabId, 'intro'>;
  step: string;
  title: string;
  category: string;
  task: string;
  actionLabel: string;
  icon: React.ReactNode;
}

const MODULE_DIRECTORY: ModuleGuideItem[] = [
  {
    id: 'codex',
    step: 'Module 01',
    title: 'Supply Codex',
    category: 'Reference Guide',
    task: 'Study the definitions, firm-level curve mechanics, and market effects of all six non-price determinants of supply before practicing.',
    actionLabel: 'Read Supply Codex',
    icon: <BookOpen className="h-4 w-4 text-teal-700" />,
  },
  {
    id: 'drill',
    step: 'Module 02',
    title: 'Ceteris Paribus Drill',
    category: 'Timed Diagnostic',
    task: 'Isolate one economic shock at a time—holding all other factors constant—to identify whether supply shifts left, right, or moves along the curve.',
    actionLabel: 'Start Drill',
    icon: <Zap className="h-4 w-4 text-amber-600" />,
  },
  {
    id: 'campaign',
    step: 'Module 03',
    title: 'Output Setting',
    category: 'Core Simulation',
    task: 'Manage quarterly production under real market shocks. Adjust quantity q to equate Marginal Revenue and Marginal Cost (MR = MC), then answer concept checks.',
    actionLabel: 'Open Output Setting',
    icon: <Briefcase className="h-4 w-4 text-indigo-700" />,
  },
  {
    id: 'resource_timeline',
    step: 'Module 04',
    title: 'Resource Costs & Shock Lab',
    category: 'Cost & Shutdown Lab',
    task: 'Simulate sudden supply chain resource price shocks on MC curves, track quarterly wage/material/energy shifts, and compute shutdown points.',
    actionLabel: 'Open Resource Costs & Shock Lab',
    icon: <Calendar className="h-4 w-4 text-amber-700" />,
  },
  {
    id: 'policy',
    step: 'Module 05',
    title: 'Government Policies',
    category: 'Fiscal Impact Lab',
    task: 'Test per-unit excise taxes, production subsidies, and lump-sum license fees to see which policies change MR = MC output versus fixed ATC.',
    actionLabel: 'Test Policies',
    icon: <Receipt className="h-4 w-4 text-rose-700" />,
  },
  {
    id: 'sandbox',
    step: 'Module 06',
    title: 'Interactive Lab (All 6)',
    category: 'Full Model Sandbox',
    task: 'Adjust all six supply shifters simultaneously on D3 and market curves, and run Price Elasticity of Supply (PES) calculations.',
    actionLabel: 'Launch Interactive Lab',
    icon: <Sliders className="h-4 w-4 text-emerald-700" />,
  },
  {
    id: 'game_theory',
    step: 'Module 07',
    title: 'Game Theory & Equilibria',
    category: 'Strategic Pricing',
    task: 'Compare Cournot-Nash, Stackelberg, Bertrand, and Cartel equilibria, and test pricing strategies inside the interactive 2x2 payoff matrix.',
    actionLabel: 'Open Game Theory',
    icon: <Swords className="h-4 w-4 text-indigo-700" />,
  },
  {
    id: 'quiz_bank',
    step: 'Module 08',
    title: 'Economics Quiz Bank',
    category: 'Multiple-Choice Practice',
    task: 'Test your grasp of market clearing, supply shifters, shutdown rules, and oligopoly equilibria across 18 multiple-choice questions with instant explanations.',
    actionLabel: 'Open Quiz Bank',
    icon: <ClipboardCheck className="h-4 w-4 text-indigo-700" />,
  },
  {
    id: 'assessment',
    step: 'Module 09',
    title: 'Assessment Mode',
    category: 'Exam & Report',
    task: 'Diagnose randomized scenarios across all six determinants, verify curve shifts, and download your performance report with study recommendations.',
    actionLabel: 'Begin Assessment',
    icon: <GraduationCap className="h-4 w-4 text-slate-800" />,
  },
];

export const IntroPage: React.FC<IntroPageProps> = ({ onNavigate }) => {
  const { state, summary, updateProfile, openScoreSheet } = useAssignment();

  const gradedTaskRoutes: Record<'drill' | 'campaign' | 'quizBank' | 'assessment', Exclude<AppTabId, 'intro'>> = {
    drill: 'drill',
    campaign: 'campaign',
    quizBank: 'quiz_bank',
    assessment: 'assessment',
  };

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Welcome & Clear Student Instructions */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span className="font-semibold text-indigo-700">Canvas Lab Assignment</span>
                <span aria-hidden="true">·</span>
                <span>{state.profile.courseSection}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">100 Points Total</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance max-w-2xl">
                {state.profile.assignmentTitle}
              </h2>

              <p className="text-sm sm:text-base leading-relaxed text-slate-600 max-w-2xl">
                Enter your student identification below, complete the four graded modules (Ceteris
                Paribus Drill, Output Setting, Economics Quiz Bank, and Assessment Mode Exam), and
                export your individual student-identifying Score Sheet to submit in Canvas.
              </p>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('drill')}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Start Part 1: Ceteris Paribus Drill</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('codex')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4 text-teal-700" />
                <span>Review Supply Codex First</span>
              </button>

              <button
                type="button"
                onClick={openScoreSheet}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900 hover:underline transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileCheck2 className="h-4 w-4" />
                <span>Preview Score Sheet</span>
              </button>
            </div>
          </div>

          {/* Right: Visual Equilibrium & Decision Diagram */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between text-xs text-slate-600 pb-3 border-b border-slate-200">
              <span className="font-semibold text-slate-900">Your Core Decision Rule</span>
              <span className="font-mono tabular-nums text-indigo-700 font-semibold">MR = MC</span>
            </div>

            <svg
              viewBox="0 0 380 215"
              className="w-full h-auto my-2"
              role="img"
              aria-label="Diagram showing U-shaped Marginal Cost, Average Total Cost, Average Variable Cost, and Marginal Revenue intersection at optimal output q*"
            >
              {/* Grid lines */}
              <line x1="42" y1="20" x2="42" y2="182" stroke="#64748b" strokeWidth="1.5" />
              <line x1="42" y1="182" x2="355" y2="182" stroke="#64748b" strokeWidth="1.5" />
              <line x1="42" y1="120" x2="355" y2="120" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="42" y1="68" x2="355" y2="68" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />

              {/* Marginal Revenue (downward-sloping oligopoly residual MR) */}
              <line x1="56" y1="36" x2="310" y2="170" stroke="#2563eb" strokeWidth="2.2" />
              <text x="294" y="160" fontSize="10" fontWeight="700" fill="#2563eb">
                MR
              </text>

              {/* AVC (U-shaped) */}
              <path
                d="M 62 126 Q 155 162 248 124 T 335 76"
                fill="none"
                stroke="#d97706"
                strokeWidth="2"
              />
              <text x="322" y="92" fontSize="10" fontWeight="700" fill="#b45309">
                AVC
              </text>

              {/* ATC (U-shaped) */}
              <path
                d="M 74 52 Q 175 130 262 96 T 340 52"
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2"
              />
              <text x="328" y="46" fontSize="10" fontWeight="700" fill="#4338ca">
                ATC
              </text>

              {/* MC (U-shaped) */}
              <path
                d="M 60 134 Q 140 168 202 108 T 302 28"
                fill="none"
                stroke="#059669"
                strokeWidth="2.6"
              />
              <text x="284" y="30" fontSize="10" fontWeight="700" fill="#047857">
                MC
              </text>

              {/* Intersection MR = MC at approx (200, 112) */}
              <line x1="200" y1="112" x2="200" y2="182" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="4 3" />
              <line x1="42" y1="112" x2="200" y2="112" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="4 3" />
              <circle cx="200" cy="112" r="5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.5" />

              {/* Labels */}
              <text x="192" y="196" fontSize="10" fontWeight="700" fill="#0f172a">
                q*
              </text>
              <text x="14" y="26" fontSize="10" fontWeight="700" fill="#475569">
                $/u
              </text>
              <text x="315" y="196" fontSize="10" fontWeight="700" fill="#475569">
                Output (q)
              </text>
              <text x="210" y="114" fontSize="10" fontWeight="700" fill="#0f172a">
                Optimal MR = MC
              </text>
            </svg>

            <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-200">
              Produce up to the quantity <span className="font-mono font-semibold text-slate-900">q*</span>{' '}
              where marginal revenue equals marginal cost, provided price covers average variable cost{' '}
              (<span className="font-mono font-semibold text-slate-900">P ≥ min AVC</span>).
            </p>
          </div>
        </div>
      </section>

      {/* Canvas Student Check-In & Graded Assignment Rubric */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Student Identity Form */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck
                className={`h-4 w-4 ${
                  summary.isProfileComplete ? 'text-emerald-700' : 'text-indigo-700'
                }`}
              />
              <h3 className="text-sm font-bold text-slate-900">
                Step 1: Student Identification Check-In
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {summary.isProfileComplete ? 'Ready for Score Sheet' : 'Required'}
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Your name and Canvas / Student ID stamp every exported Score Sheet and verification
            receipt so your instructor can record your grade accurately.
          </p>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">
                Full Name (First &amp; Last) <span className="text-rose-600">*</span>
              </span>
              <input
                type="text"
                value={state.profile.fullName}
                onChange={(e) => updateProfile({ fullName: e.target.value })}
                placeholder="e.g., Jordan Alvarez"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">
                  Student / Canvas ID <span className="text-rose-600">*</span>
                </span>
                <input
                  type="text"
                  value={state.profile.studentId}
                  onChange={(e) => updateProfile({ studentId: e.target.value })}
                  placeholder="e.g., @00123456"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Course &amp; Section</span>
                <input
                  type="text"
                  value={state.profile.courseSection}
                  onChange={(e) => updateProfile({ courseSection: e.target.value })}
                  placeholder="e.g., ECO 2023 · 001"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Institutional Email (Optional)</span>
              <input
                type="email"
                value={state.profile.studentEmail}
                onChange={(e) => updateProfile({ studentEmail: e.target.value })}
                placeholder="e.g., student@fsw.edu"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* 4-Part Graded Assignment Rubric */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Step 2: Complete the 4 Graded Assignment Components (100 Points)
              </h3>
            </div>
            <button
              type="button"
              onClick={openScoreSheet}
              className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Open Score Sheet ({summary.totalEarnedPoints.toFixed(1)}/100 pts)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Task</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3 text-right">Weight</th>
                  <th className="py-2 pr-3 text-right">Earned</th>
                  <th className="py-2 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.components.map((comp) => (
                  <tr key={comp.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900">
                        {comp.partLabel}: {comp.title}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {comp.rawScoreText}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {comp.status === 'Completed' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completed
                        </span>
                      ) : comp.status === 'In Progress' ? (
                        <span className="font-semibold text-amber-700">In Progress</span>
                      ) : (
                        <span className="text-slate-500">Not Started</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">
                      {comp.weightPoints} pts
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {comp.earnedPoints.toFixed(1)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(gradedTaskRoutes[comp.id])}
                        className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {comp.status === 'Completed' ? 'Review' : 'Start'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-600 pt-1">
            Step 3: When finished, click <strong className="text-slate-900">Score Sheet</strong> in the
            header to download your identifying <span className="font-mono">.html</span> or{' '}
            <span className="font-mono">PDF</span> score sheet and upload it to Canvas.
          </p>
        </div>
      </section>

      {/* Recommended 4-Step Student Roadmap */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-900">
            What You Will Do: 4-Stage Learning Path
          </h3>
          <span className="text-xs text-slate-500">
            Follow in sequence or jump directly to any module below
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <span className="text-xs font-mono font-semibold text-teal-700 block">
              01. Master the Foundations
            </span>
            <h4 className="text-sm font-bold text-slate-900">
              Review the 6 Supply Shifters
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Read the Supply Codex to distinguish movements along the curve from shifts, then run
              the Ceteris Paribus Drill to test single-variable shocks.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <span className="text-xs font-mono font-semibold text-indigo-700 block">
              02. Practice Output Setting
            </span>
            <h4 className="text-sm font-bold text-slate-900">
              Optimize Quarterly Production
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              In Output Setting, read each quarter&apos;s economic shock, choose your firm&apos;s output
              quantity <span className="font-mono">q</span> to maximize profit, and check your reasoning.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <span className="text-xs font-mono font-semibold text-amber-700 block">
              03. Analyze Costs &amp; Elasticity
            </span>
            <h4 className="text-sm font-bold text-slate-900">
              Calculate Shutdowns &amp; PES
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use the Resource Costs, Government Policies, and Interactive Lab modules to compute
              MC, ATC, shutdown thresholds, and Price Elasticity of Supply.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <span className="text-xs font-mono font-semibold text-slate-800 block">
              04. Compete &amp; Verify Mastery
            </span>
            <h4 className="text-sm font-bold text-slate-900">
              Test Equilibria &amp; Export Report
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Explore Nash, Bertrand, and Stackelberg models in Game Theory, test concepts in the
              Economics Quiz Bank, and finish Assessment Mode to export your report.
            </p>
          </div>
        </div>
      </section>

      {/* Core Microeconomic Rules Strip */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="space-y-1 md:pr-4">
            <span className="text-xs font-semibold text-slate-500">Profit Maximization Rule</span>
            <p className="font-mono tabular-nums text-lg font-bold text-slate-900">MR(q*) = MC(q*)</p>
            <p className="text-xs text-slate-600">
              Increase output while marginal revenue exceeds marginal cost; cut back if MC exceeds MR.
            </p>
          </div>

          <div className="space-y-1 pt-4 md:pt-0 md:px-4">
            <span className="text-xs font-semibold text-slate-500">Short-Run Shutdown Condition</span>
            <p className="font-mono tabular-nums text-lg font-bold text-rose-700">P &lt; min(AVC)</p>
            <p className="text-xs text-slate-600">
              If market price drops below minimum average variable cost, shut down (<span className="font-mono">q = 0</span>) to cap losses at Fixed Cost.
            </p>
          </div>

          <div className="space-y-1 pt-4 md:pt-0 md:pl-4">
            <span className="text-xs font-semibold text-slate-500">Fixed vs. Variable Shocks</span>
            <p className="font-mono tabular-nums text-lg font-bold text-indigo-700">d(FC)/dq = 0</p>
            <p className="text-xs text-slate-600">
              Lump-sum taxes raise ATC without shifting MC or optimal short-run output; per-unit taxes shift MC upward.
            </p>
          </div>
        </div>
      </section>

      {/* Complete 9-Module Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-900">Module Directory</h3>
          <span className="text-xs text-slate-500">
            Select any workspace card to begin
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULE_DIRECTORY.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onNavigate(mod.id)}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-slate-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {mod.step} · {mod.category}
                  </span>
                  {mod.icon}
                </div>

                <h4 className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  {mod.title}
                </h4>

                <p className="text-xs text-slate-600 leading-relaxed">{mod.task}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-700">
                <span>{mod.actionLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
