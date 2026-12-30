import React from 'react';
import { CheckCircle2, Clock, FileCheck2, UserCheck, AlertCircle } from 'lucide-react';
import { useAssignment } from '../context/AssignmentContext';
import { AppTabId } from './IntroPage';

interface CanvasAssignmentBarProps {
  activeTab: AppTabId;
  onNavigate: (tab: AppTabId) => void;
}

const TASK_ROUTES: {
  id: 'drill' | 'campaign' | 'quizBank' | 'assessment';
  tab: Exclude<AppTabId, 'intro'>;
  shortLabel: string;
}[] = [
  { id: 'drill', tab: 'drill', shortLabel: '1. Drill' },
  { id: 'campaign', tab: 'campaign', shortLabel: '2. Output Setting' },
  { id: 'quizBank', tab: 'quiz_bank', shortLabel: '3. Quiz Bank' },
  { id: 'assessment', tab: 'assessment', shortLabel: '4. Exam' },
];

export const CanvasAssignmentBar: React.FC<CanvasAssignmentBarProps> = ({
  activeTab,
  onNavigate,
}) => {
  const { summary, openScoreSheet } = useAssignment();

  return (
    <section
      aria-label="Canvas Assignment Progress"
      className="print:hidden rounded-xl border border-slate-200 bg-white px-4 py-3 mb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Student Identification Status */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={openScoreSheet}
            className="flex items-center gap-2.5 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-lg"
            title="Edit Student Identification or View Score Sheet"
          >
            {summary.isProfileComplete ? (
              <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            )}
            <div className="text-xs leading-snug">
              {summary.isProfileComplete ? (
                <div className="flex flex-wrap items-center gap-x-2 text-slate-700">
                  <span className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {summary.profile.fullName}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    ID: {summary.profile.studentId}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                    ·
                  </span>
                  <span className="text-slate-500 hidden sm:inline truncate max-w-[220px]">
                    {summary.profile.courseSection}
                  </span>
                </div>
              ) : (
                <span className="font-semibold text-amber-800 group-hover:underline">
                  Enter Student Name &amp; Canvas ID to personalize your score sheet
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Middle: 4 Graded Tasks Progress */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {TASK_ROUTES.map((task) => {
            const comp = summary.components.find((c) => c.id === task.id);
            const isActive = activeTab === task.tab;
            const status = comp?.status ?? 'Not Started';

            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onNavigate(task.tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-900 font-semibold'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                }`}
                title={`${comp?.title}: ${status} (${comp?.earnedPoints.toFixed(1)}/${comp?.weightPoints} pts)`}
              >
                {status === 'Completed' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                ) : status === 'In Progress' ? (
                  <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-300 shrink-0" aria-hidden="true" />
                )}
                <span>{task.shortLabel}</span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {comp ? `${comp.earnedPoints.toFixed(0)}/${comp.weightPoints}` : ''}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Composite Grade & Open Score Sheet Button */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right text-xs leading-tight">
            <span className="text-slate-500 block">Assignment Grade</span>
            <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
              {summary.totalEarnedPoints.toFixed(1)} / {summary.totalPossiblePoints} pts ({summary.compositePct}%)
            </span>
          </div>

          <button
            type="button"
            onClick={openScoreSheet}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>Score Sheet</span>
          </button>
        </div>
      </div>
    </section>
  );
};
