import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  FileText,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Target,
  BarChart3,
  ArrowUpRight,
} from 'lucide-react';
import { SupplyDeterminant } from '../types/economics';
import {
  AssessmentAttempt,
  buildAssessmentReportSummary,
  generateReportCsv,
  generateReportHtml,
  triggerFileDownload,
} from '../utils/assessmentReport';
import { useAssignment } from '../context/AssignmentContext';

interface AssessmentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  allAttempts: AssessmentAttempt[];
  examAttempts: AssessmentAttempt[];
  bestStreak: number;
  defaultScope?: 'all' | 'exam';
  onPracticeDeterminant?: (det: SupplyDeterminant) => void;
}

export const AssessmentReportModal: React.FC<AssessmentReportModalProps> = ({
  isOpen,
  onClose,
  allAttempts,
  examAttempts,
  bestStreak,
  defaultScope = 'all',
  onPracticeDeterminant,
}) => {
  const { state, openScoreSheet } = useAssignment();
  const [scope, setScope] = useState<'all' | 'exam'>(
    defaultScope === 'exam' && examAttempts.length > 0 ? 'exam' : 'all'
  );
  const [downloadedFormat, setDownloadedFormat] = useState<'html' | 'csv' | null>(null);

  useEffect(() => {
    if (isOpen) {
      setScope(defaultScope === 'exam' && examAttempts.length > 0 ? 'exam' : 'all');
    }
  }, [isOpen, defaultScope, examAttempts.length]);

  const activeAttempts = scope === 'exam' && examAttempts.length > 0 ? examAttempts : allAttempts;
  const scopeLabel =
    scope === 'exam' && examAttempts.length > 0
      ? `Exam Session (${examAttempts.length} Questions)`
      : `All Assessment Attempts (${allAttempts.length} Scenarios)`;

  const summary = useMemo(
    () => buildAssessmentReportSummary(activeAttempts, bestStreak),
    [activeAttempts, bestStreak]
  );

  if (!isOpen) return null;

  const dateSlug = new Date().toISOString().slice(0, 10);
  const studentInfo = {
    fullName: state.profile.fullName,
    studentId: state.profile.studentId,
    courseSection: state.profile.courseSection,
  };

  const handleDownloadHtml = () => {
    const html = generateReportHtml(summary, scopeLabel, studentInfo);
    triggerFileDownload(html, `microeconomics-performance-report-${dateSlug}.html`, 'text/html;charset=utf-8');
    setDownloadedFormat('html');
    window.setTimeout(() => setDownloadedFormat(null), 2500);
  };

  const handleDownloadCsv = () => {
    const csv = generateReportCsv(summary, studentInfo);
    triggerFileDownload(csv, `microeconomics-performance-data-${dateSlug}.csv`, 'text/csv;charset=utf-8');
    setDownloadedFormat('csv');
    window.setTimeout(() => setDownloadedFormat(null), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assessment-report-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Diagnostic Performance Analytics
                {state.profile.fullName
                  ? ` · ${state.profile.fullName} (${state.profile.studentId || 'No ID'})`
                  : ''}
              </span>
              <h3 id="assessment-report-title" className="text-lg font-black text-slate-900">
                Student Performance Report &amp; Study Plan
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {examAttempts.length > 0 && (
              <div className="flex rounded-lg bg-slate-200/70 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setScope('exam')}
                  className={`rounded-md px-2.5 py-1 cursor-pointer transition-all ${
                    scope === 'exam' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Exam ({examAttempts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`rounded-md px-2.5 py-1 cursor-pointer transition-all ${
                    scope === 'all' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  All ({allAttempts.length})
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close performance report"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Report Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Perfect Scenario Score
              </span>
              <span className="font-mono text-2xl font-black text-slate-900">
                {summary.perfectScoreRate}%
              </span>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                {summary.perfectScenarios} / {summary.totalAttempts} scenarios (6/6)
              </span>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
              <span className="text-[11px] font-semibold text-indigo-900 block">
                Determinant ID Rate
              </span>
              <span className="font-mono text-2xl font-black text-indigo-700">
                {summary.detIdRateOverall}%
              </span>
              <span className="text-[11px] text-indigo-800/80 block mt-0.5">
                {summary.detIdCorrectTotal} / {summary.totalAttempts} identified
              </span>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <span className="text-[11px] font-semibold text-emerald-900 block">
                Item-Level Accuracy
              </span>
              <span className="font-mono text-2xl font-black text-emerald-700">
                {summary.overallDimensionRate}%
              </span>
              <span className="text-[11px] text-emerald-800/80 block mt-0.5">
                {summary.overallDimensionCorrect} / {summary.overallDimensionTotal} items
              </span>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
              <span className="text-[11px] font-semibold text-amber-900 block">
                Best Perfect Streak
              </span>
              <span className="font-mono text-2xl font-black text-amber-700">
                {summary.bestStreak}
              </span>
              <span className="text-[11px] text-amber-800/80 block mt-0.5">
                Consecutive 6/6 scenarios
              </span>
            </div>
          </div>

          {/* Correct Determinant Identification Rates Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Target className="h-4 w-4 text-indigo-600" />
                <span>Correct Determinant Identification Rates (6 Determinants)</span>
              </h4>
              <span className="text-[11px] text-slate-500">ID Rate vs. Full 6/6 Curve Mastery</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[11px] font-bold uppercase text-slate-600">
                  <tr>
                    <th className="px-3.5 py-2.5">Supply Determinant</th>
                    <th className="px-3 py-2.5 text-right">Attempts</th>
                    <th className="px-3.5 py-2.5">Determinant ID Rate</th>
                    <th className="px-3 py-2.5 text-right">Full 6/6 Mastery</th>
                    <th className="px-3.5 py-2.5 text-right">Avg Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.determinantBreakdown.map((row) => {
                    const barColorClass =
                      row.detIdRate === null
                        ? 'fill-slate-300'
                        : row.detIdRate >= 80
                        ? 'fill-emerald-500'
                        : row.detIdRate >= 60
                        ? 'fill-amber-500'
                        : 'fill-rose-500';

                    return (
                      <tr key={row.determinant} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5 font-semibold text-slate-800">{row.name}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-600">
                          {row.attempts}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <svg
                              viewBox="0 0 100 8"
                              preserveAspectRatio="none"
                              className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-slate-100"
                              aria-hidden="true"
                            >
                              <rect
                                x={0}
                                y={0}
                                width={row.detIdRate ?? 0}
                                height={8}
                                className={barColorClass}
                              />
                            </svg>
                            <span className="font-mono text-[11px] font-bold text-slate-700">
                              {row.detIdRate !== null
                                ? `${row.detIdRate}% (${row.detCorrect}/${row.attempts})`
                                : 'Not tested'}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-700">
                          {row.masteryRate !== null ? `${row.masteryRate}%` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-indigo-700 font-bold">
                          {row.avgDimensionsCorrect !== null ? `${row.avgDimensionsCorrect} / 6` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 6-Dimension Breakdown */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-black text-slate-900">
              Diagnostic Dimension Accuracy
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {summary.dimensionBreakdown.map((dim) => (
                <div
                  key={dim.key}
                  className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between"
                >
                  <div>
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      {dim.label}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {dim.correct} / {dim.total} correct
                    </span>
                  </div>
                  <span
                    className={`font-mono text-base font-black ${
                      dim.total === 0
                        ? 'text-slate-400'
                        : dim.rate >= 80
                        ? 'text-emerald-700'
                        : dim.rate >= 60
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {dim.rate}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Personalized Study Recommendations */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              <span>Personalized Study Recommendations</span>
            </h4>

            <div className="space-y-2.5">
              {summary.recommendations.map((rec) => {
                const containerStyle =
                  rec.priority === 'high'
                    ? 'border-rose-200 bg-rose-50/70'
                    : rec.priority === 'medium'
                    ? 'border-amber-200 bg-amber-50/70'
                    : rec.priority === 'strength'
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50';

                const badgeStyle =
                  rec.priority === 'high'
                    ? 'bg-rose-100 text-rose-800'
                    : rec.priority === 'medium'
                    ? 'bg-amber-100 text-amber-900'
                    : rec.priority === 'strength'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-700';

                const badgeText =
                  rec.priority === 'high'
                    ? 'High Priority'
                    : rec.priority === 'medium'
                    ? 'Focus Area'
                    : rec.priority === 'strength'
                    ? 'Mastered'
                    : 'Coverage';

                return (
                  <div
                    key={rec.id}
                    className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${containerStyle}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${badgeStyle}`}
                        >
                          {rec.priority === 'strength' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : rec.priority === 'high' || rec.priority === 'medium' ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : null}
                          {badgeText}
                        </span>
                        <strong className="font-bold text-slate-900">{rec.title}</strong>
                      </div>

                      {rec.focusDeterminant && onPracticeDeterminant && (
                        <button
                          type="button"
                          onClick={() => {
                            onPracticeDeterminant(rec.focusDeterminant!);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                        >
                          <span>Practice This Topic</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-slate-700 leading-relaxed">{rec.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Download Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <span className="text-xs text-slate-500">
            {downloadedFormat
              ? `Downloaded ${downloadedFormat.toUpperCase()} report successfully.`
              : `Includes ${summary.totalAttempts} scenario attempt${summary.totalAttempts === 1 ? '' : 's'} and personalized study guidance.`}
          </span>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                openScoreSheet();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
            >
              <span>Canvas Score Sheet</span>
            </button>

            <button
              type="button"
              disabled={summary.totalAttempts === 0}
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              <span>Download CSV Data</span>
            </button>

            <button
              type="button"
              disabled={summary.totalAttempts === 0}
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <FileText className="h-3.5 w-3.5" />
              <span>Download Full Report (.html)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
