import React, { useState } from 'react';
import {
  TrendingUp,
  Sliders,
  Briefcase,
  Zap,
  BookOpen,
  GraduationCap,
  Calendar,
  Receipt,
  Swords,
  ClipboardCheck,
  FileCheck2,
} from 'lucide-react';
import { SandboxMode } from './components/SandboxMode';
import { CampaignMode } from './components/CampaignMode';
import { DrillChallenge } from './components/DrillChallenge';
import { SupplyCodex } from './components/SupplyCodex';
import { ResourceTimelineModule } from './components/ResourceTimelineModule';
import { PolicyModule } from './components/PolicyModule';
import { GameTheoryModule } from './components/GameTheoryModule';
import { QuizBankModule } from './components/QuizBankModule';
import { AssessmentMode } from './components/AssessmentMode';
import { IntroPage, AppTabId } from './components/IntroPage';
import { AssignmentProvider, useAssignment } from './context/AssignmentContext';
import { CanvasAssignmentBar } from './components/CanvasAssignmentBar';
import { StudentScoreSheetModal } from './components/StudentScoreSheetModal';

function AppShell() {
  const [activeTab, setActiveTab] = useState<AppTabId>('intro');
  const { summary, resetVersion, openScoreSheet } = useAssignment();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col print:bg-white">
      {/* Top Academic Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('intro')}
            className="flex items-center gap-3 text-left cursor-pointer group shrink-0"
            title="Return to Student Introduction & Overview"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  Principles of Microeconomics
                </span>
              </div>
              <h1 className="text-base font-black text-slate-900 leading-tight group-hover:text-indigo-700 transition-colors">
                Equilibrium: Oligopoly Price Setting &amp; Supply Determinants
              </h1>
            </div>
          </button>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('intro')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'intro'
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-800 font-bold'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Introduction
            </button>

            <nav className="flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold gap-0.5">
              <button
                onClick={() => setActiveTab('codex')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'codex'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 text-teal-600" />
                <span>Supply Codex</span>
              </button>

              <button
                onClick={() => setActiveTab('drill')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'drill'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>Ceteris Paribus Drill</span>
              </button>

              <button
                onClick={() => setActiveTab('campaign')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'campaign'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5 text-indigo-600" />
                <span>Output Setting</span>
              </button>

              <button
                onClick={() => setActiveTab('resource_timeline')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'resource_timeline'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="h-3.5 w-3.5 text-amber-600" />
                <span>Resource Costs</span>
              </button>

              <button
                onClick={() => setActiveTab('policy')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'policy'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="h-3.5 w-3.5 text-rose-600" />
                <span>Government Policies</span>
              </button>

              <button
                onClick={() => setActiveTab('sandbox')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'sandbox'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sliders className="h-3.5 w-3.5 text-emerald-600" />
                <span>Interactive Lab (All 6)</span>
              </button>

              <button
                onClick={() => setActiveTab('game_theory')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'game_theory'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Swords className="h-3.5 w-3.5 text-purple-600" />
                <span>Game Theory &amp; Equilibria</span>
              </button>

              <button
                onClick={() => setActiveTab('quiz_bank')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'quiz_bank'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5 text-indigo-600" />
                <span>Economics Quiz Bank</span>
              </button>

              <button
                onClick={() => setActiveTab('assessment')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'assessment'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
                <span>Assessment Mode</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={openScoreSheet}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Open Individual Student Identifying Score Sheet"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>Score Sheet</span>
              <span className="font-mono tabular-nums opacity-90">
                {summary.totalEarnedPoints.toFixed(0)}/100
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main App Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 print:hidden">
        <CanvasAssignmentBar activeTab={activeTab} onNavigate={(tab) => setActiveTab(tab)} />

        {activeTab === 'intro' && <IntroPage onNavigate={(tab) => setActiveTab(tab)} />}
        {activeTab === 'campaign' && <CampaignMode key={`campaign-${resetVersion}`} />}
        {activeTab === 'resource_timeline' && <ResourceTimelineModule />}
        {activeTab === 'policy' && <PolicyModule />}
        {activeTab === 'sandbox' && <SandboxMode />}
        {activeTab === 'quiz_bank' && (
          <QuizBankModule key={`quiz-${resetVersion}`} onNavigate={(tab) => setActiveTab(tab)} />
        )}
        {activeTab === 'assessment' && <AssessmentMode key={`assessment-${resetVersion}`} />}
        {activeTab === 'drill' && <DrillChallenge key={`drill-${resetVersion}`} />}
        {activeTab === 'codex' && <SupplyCodex />}
        {activeTab === 'game_theory' && <GameTheoryModule />}
      </main>

      {/* Principles of Microeconomics Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-indigo-600" />
            <span>
              Principles of Microeconomics · Oligopoly, Game Theory &amp; U-Shaped Cost Curves
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Equilibria: <strong>Nash (Cournot)</strong> · <strong>Bertrand</strong> · <strong>Stackelberg</strong> · <strong>Cartel</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-mono font-bold text-slate-700">Profit Max: MR = MC</span>
          </div>
        </div>
      </footer>

      <StudentScoreSheetModal onNavigate={(tab) => setActiveTab(tab)} />
    </div>
  );
}

export default function App() {
  return (
    <AssignmentProvider>
      <AppShell />
    </AssignmentProvider>
  );
}
