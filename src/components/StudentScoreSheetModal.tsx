import React, { useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Copy,
  Check,
  UserCheck,
  AlertTriangle,
  ArrowUpRight,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  FileCheck,
} from 'lucide-react';
import { useAssignment } from '../context/AssignmentContext';
import {
  DEFAULT_PRINT_PDF_OPTIONS,
  buildScoreSheetFilename,
  generateCanvasPlainTextReceipt,
  generateScoreSheetCsv,
  generateScoreSheetHtml,
  getPrintPageCssRule,
} from '../utils/scoreSheetExport';
import { triggerFileDownload, buildAssessmentReportSummary } from '../utils/assessmentReport';
import {
  PrintColorMode,
  PrintLayoutPreset,
  PrintPaperSize,
  PrintPdfOptions,
} from '../types/assignment';
import { AppTabId } from './IntroPage';

interface StudentScoreSheetModalProps {
  onNavigate: (tab: AppTabId) => void;
}

const MODULE_TAB_MAP: Record<'drill' | 'campaign' | 'quizBank' | 'assessment', Exclude<AppTabId, 'intro'>> = {
  drill: 'drill',
  campaign: 'campaign',
  quizBank: 'quiz_bank',
  assessment: 'assessment',
};

const PAPER_SIZE_META: Record<PrintPaperSize, { label: string; dimensions: string; maxWidthClass: string }> = {
  'letter-portrait': {
    label: 'US Letter Portrait',
    dimensions: '8.5 × 11 in',
    maxWidthClass: 'max-w-[816px]',
  },
  'letter-landscape': {
    label: 'US Letter Landscape',
    dimensions: '11 × 8.5 in',
    maxWidthClass: 'max-w-[1056px]',
  },
  'a4-portrait': {
    label: 'A4 Portrait',
    dimensions: '210 × 297 mm',
    maxWidthClass: 'max-w-[794px]',
  },
};

export const StudentScoreSheetModal: React.FC<StudentScoreSheetModalProps> = ({ onNavigate }) => {
  const {
    state,
    summary,
    isScoreSheetOpen,
    closeScoreSheet,
    updateProfile,
    resetAllAssignmentScores,
  } = useAssignment();

  const [copiedReceipt, setCopiedReceipt] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [showPdfOptions, setShowPdfOptions] = useState<boolean>(true);
  const [printOptions, setPrintOptions] = useState<PrintPdfOptions>(DEFAULT_PRINT_PDF_OPTIONS);

  if (!isScoreSheetOpen) return null;

  const assessmentSummary = buildAssessmentReportSummary(
    state.assessment.examAttempts.length > 0
      ? state.assessment.examAttempts
      : state.assessment.allAttempts,
    state.assessment.bestStreak
  );

  const attemptSource =
    state.assessment.examAttempts.length > 0
      ? state.assessment.examAttempts
      : state.assessment.allAttempts.slice(0, 8);

  const isMono = printOptions.colorMode === 'monochrome';
  const isExecutive = printOptions.layout === 'executive';
  const isCompact = printOptions.layout === 'compact' || isExecutive;
  const paperMeta = PAPER_SIZE_META[printOptions.paperSize];

  const updatePrintOption = <K extends keyof PrintPdfOptions>(key: K, value: PrintPdfOptions[K]) => {
    setPrintOptions((prev) => ({ ...prev, [key]: value }));
  };

  const handleDownloadHtml = () => {
    if (!summary.isProfileComplete) return;
    const html = generateScoreSheetHtml(state, summary, printOptions);
    const filename = buildScoreSheetFilename(state.profile, 'html');
    triggerFileDownload(html, filename, 'text/html;charset=utf-8');
    setExportNotice(`Downloaded ${filename} (${paperMeta.label}, ${printOptions.layout} format)`);
    window.setTimeout(() => setExportNotice(null), 4000);
  };

  const handleDownloadCsv = () => {
    if (!summary.isProfileComplete) return;
    const csv = generateScoreSheetCsv(state, summary);
    const filename = buildScoreSheetFilename(state.profile, 'csv');
    triggerFileDownload(csv, filename, 'text/csv;charset=utf-8');
    setExportNotice(`Downloaded ${filename}`);
    window.setTimeout(() => setExportNotice(null), 3500);
  };

  const handleCopyReceipt = async () => {
    if (!summary.isProfileComplete) return;
    const receipt = generateCanvasPlainTextReceipt(summary);
    try {
      await navigator.clipboard.writeText(receipt);
      setCopiedReceipt(true);
      setExportNotice('Copied Canvas submission receipt to clipboard.');
      window.setTimeout(() => {
        setCopiedReceipt(false);
        setExportNotice(null);
      }, 3000);
    } catch {
      setExportNotice('Clipboard access blocked by browser; use Download Score Sheet (.html) instead.');
      window.setTimeout(() => setExportNotice(null), 3500);
    }
  };

  const handlePrintPdf = () => {
    if (!summary.isProfileComplete) return;
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs print:static print:inset-auto print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="canvas-score-sheet-title"
    >
      {/* Dynamic @page CSS matching the student's chosen PDF Paper Size & Margin Density */}
      <style media="print">{getPrintPageCssRule(printOptions.paperSize, printOptions.layout)}</style>

      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl print:max-h-none print:max-w-none print:rounded-none print:border-0 print:shadow-none print:overflow-visible">
        {/* Modal Header (Hidden on Print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4 print:hidden">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-indigo-700">Canvas Assignment Submission</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {summary.completedModulesCount}/{summary.totalModulesCount} Tasks Completed
                </span>
              </div>
              <h2 id="canvas-score-sheet-title" className="text-lg font-bold text-slate-900">
                Individual Student Identifying Score Sheet &amp; PDF Exporter
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={closeScoreSheet}
            aria-label="Close Score Sheet"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 print:overflow-visible print:p-0">
          {/* Student Identifying Information Form (Screen Only) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {summary.isProfileComplete ? (
                  <UserCheck className="h-4 w-4 text-emerald-700" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                )}
                <h3 className="text-sm font-bold text-slate-900">
                  Student Identification (Required for Canvas Submission)
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                Saved automatically in this browser
              </span>
            </div>

            {!summary.isProfileComplete && (
              <p className="text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Enter your Full Name and Student / Canvas ID below to unlock score sheet downloads, PDF printing, and Canvas receipt export.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 block">
                  Student Full Name <span className="text-rose-600">*</span>
                </span>
                <input
                  type="text"
                  value={state.profile.fullName}
                  onChange={(e) => updateProfile({ fullName: e.target.value })}
                  placeholder="e.g., Jordan Alvarez"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 block">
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

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 block">
                  Course &amp; Section
                </span>
                <input
                  type="text"
                  value={state.profile.courseSection}
                  onChange={(e) => updateProfile({ courseSection: e.target.value })}
                  placeholder="e.g., ECO 2023 · Section 001"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 block">
                  Student Institutional Email
                </span>
                <input
                  type="email"
                  value={state.profile.studentEmail}
                  onChange={(e) => updateProfile({ studentEmail: e.target.value })}
                  placeholder="e.g., jalvarez@fsw.edu"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 block">
                  Instructor Name
                </span>
                <input
                  type="text"
                  value={state.profile.instructorName}
                  onChange={(e) => updateProfile({ instructorName: e.target.value })}
                  placeholder="e.g., Prof. Post"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 block">
                  Assignment Title
                </span>
                <input
                  type="text"
                  value={state.profile.assignmentTitle}
                  onChange={(e) => updateProfile({ assignmentTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Print-Optimized PDF Layout & Formatting Options Panel (Screen Only) */}
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 overflow-hidden print:hidden">
            <button
              type="button"
              onClick={() => setShowPdfOptions((v) => !v)}
              className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-indigo-50/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 text-indigo-700" />
                <div>
                  <span className="text-xs font-bold text-slate-900">
                    PDF &amp; Print Formatting Options
                  </span>
                  <span className="text-xs text-slate-600 ml-2 font-mono tabular-nums">
                    {paperMeta.label} ({paperMeta.dimensions}) ·{' '}
                    {printOptions.layout === 'executive'
                      ? 'Single-Page Executive'
                      : printOptions.layout === 'compact'
                      ? 'Compact Transcript'
                      : 'Complete Breakdown'}{' '}
                    · {isMono ? 'High-Contrast B&W' : 'Academic Color'}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <span>{showPdfOptions ? 'Hide Formatting' : 'Customize PDF Layout'}</span>
                {showPdfOptions ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </button>

            {showPdfOptions && (
              <div className="border-t border-indigo-200/70 bg-white/90 px-4 py-4 space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Layout Preset */}
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-800 block">
                      1. PDF Page Layout &amp; Density
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                      {(
                        [
                          { id: 'complete', label: 'Complete' },
                          { id: 'executive', label: '1-Page Exec' },
                          { id: 'compact', label: 'Compact' },
                        ] as { id: PrintLayoutPreset; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePrintOption('layout', opt.id)}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            printOptions.layout === opt.id
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {printOptions.layout === 'executive'
                        ? 'Sized to fit rubric, topic summaries, and sign-off on 1 single page.'
                        : printOptions.layout === 'compact'
                        ? 'Condensed row spacing with full evidence tables & exam log.'
                        : 'Full multi-section Canvas grade report with spacious typography.'}
                    </p>
                  </div>

                  {/* Paper Size & Orientation */}
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-800 block">
                      2. Paper Size &amp; Orientation
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                      {(
                        [
                          { id: 'letter-portrait', label: 'Letter Port.' },
                          { id: 'letter-landscape', label: 'Letter Land.' },
                          { id: 'a4-portrait', label: 'A4 Port.' },
                        ] as { id: PrintPaperSize; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePrintOption('paperSize', opt.id)}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            printOptions.paperSize === opt.id
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Sets CSS <code className="font-mono">@page size</code> for browser PDF export.
                    </p>
                  </div>

                  {/* Color & Ink Mode */}
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-800 block">
                      3. PDF Color &amp; Contrast Mode
                    </span>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                      {(
                        [
                          { id: 'color', label: 'Academic Color' },
                          { id: 'monochrome', label: 'High-Contrast B&W' },
                        ] as { id: PrintColorMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePrintOption('colorMode', opt.id)}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            printOptions.colorMode === opt.id
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      B&amp;W mode boosts border contrast for laser printers or grayscale PDFs.
                    </p>
                  </div>
                </div>

                {/* Included Sections Checkboxes + Print Tip */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={printOptions.includeEvidenceTables}
                        onChange={(e) =>
                          updatePrintOption('includeEvidenceTables', e.target.checked)
                        }
                        className="rounded border-slate-300 accent-indigo-600"
                      />
                      <span>Evidence Tables (Quarters &amp; Topics)</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={printOptions.includeAttemptLog}
                        onChange={(e) => updatePrintOption('includeAttemptLog', e.target.checked)}
                        disabled={isExecutive}
                        className="rounded border-slate-300 accent-indigo-600 disabled:opacity-40"
                      />
                      <span className={isExecutive ? 'text-slate-400' : ''}>
                        Assessment Attempt Transcript
                      </span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={printOptions.includeIntegrityBlock}
                        onChange={(e) =>
                          updatePrintOption('includeIntegrityBlock', e.target.checked)
                        }
                        className="rounded border-slate-300 accent-indigo-600"
                      />
                      <span>Integrity &amp; Signature Block</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={printOptions.showPagePreviewFrame}
                        onChange={(e) =>
                          updatePrintOption('showPagePreviewFrame', e.target.checked)
                        }
                        className="rounded border-slate-300 accent-indigo-600"
                      />
                      <span>Paper Sheet Preview</span>
                    </label>
                  </div>

                  <span className="text-[11px] text-indigo-800 font-medium">
                    PDF Tip: Choose &ldquo;Save as PDF&rdquo; and uncheck browser headers/footers.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Paper Sheet Preview Backdrop (Screen) / Clean Full-Bleed Page (Print) */}
          <div
            className={`${
              printOptions.showPagePreviewFrame
                ? 'rounded-xl border border-slate-300/80 bg-slate-200/70 p-4 sm:p-6'
                : ''
            } print:bg-white print:border-0 print:p-0`}
          >
            {printOptions.showPagePreviewFrame && (
              <div
                className={`mx-auto ${paperMeta.maxWidthClass} mb-2 flex items-center justify-between text-[11px] font-mono text-slate-600 print:hidden`}
              >
                <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-slate-700">
                  <FileCheck className="h-3.5 w-3.5 text-indigo-700" />
                  Live Print / PDF Sheet Preview
                </span>
                <span>
                  {paperMeta.label} · {paperMeta.dimensions}
                </span>
              </div>
            )}

            {/* Printable / Official Score Sheet Document */}
            <div
              className={`mx-auto bg-white ${
                printOptions.showPagePreviewFrame
                  ? `${paperMeta.maxWidthClass} rounded-lg border border-slate-300 shadow-md`
                  : 'rounded-xl border border-slate-200'
              } ${isExecutive ? 'p-5 space-y-3.5' : isCompact ? 'p-5 space-y-4' : 'p-6 sm:p-7 space-y-5'} ${
                isMono ? 'text-slate-950' : ''
              } print:max-w-none print:rounded-none print:border-0 print:shadow-none print:p-0`}
            >
              {/* Document Masthead */}
              <div
                className={`print-avoid-break flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 ${
                  isCompact ? 'pb-3' : 'pb-4'
                }`}
              >
                <div className="space-y-0.5">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider block ${
                      isMono ? 'text-slate-700' : 'text-indigo-700'
                    }`}
                  >
                    Canvas Assignment · Official Individual Student Score Sheet
                  </span>
                  <h3
                    className={`${
                      isExecutive ? 'text-lg' : 'text-xl'
                    } font-bold text-slate-900 leading-snug`}
                  >
                    {state.profile.assignmentTitle}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {state.profile.courseSection || 'Principles of Microeconomics'} · Instructor:{' '}
                    {state.profile.instructorName || 'Course Instructor'}
                  </p>
                </div>

                <div
                  className={`rounded-lg border px-4 py-2.5 text-right min-w-[200px] ${
                    isMono
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-indigo-200 bg-indigo-50/70'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider block ${
                      isMono ? 'text-slate-700' : 'text-indigo-900'
                    }`}
                  >
                    Composite Assignment Grade
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      isExecutive ? 'text-xl' : 'text-2xl'
                    } font-bold text-slate-900 block`}
                  >
                    {summary.totalEarnedPoints.toFixed(1)} / {summary.totalPossiblePoints} pts
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isMono ? 'text-slate-900' : 'text-indigo-800'
                    }`}
                  >
                    {summary.compositePct}% · {summary.letterStanding}
                  </span>
                </div>
              </div>

              {/* Identifying Metadata Grid */}
              <div
                className={`print-avoid-break grid grid-cols-2 sm:grid-cols-3 ${
                  isCompact ? 'gap-2.5 p-3' : 'gap-4 p-4'
                } rounded-lg border ${
                  isMono ? 'border-slate-400 bg-slate-50' : 'border-slate-200 bg-slate-50/80'
                } text-xs`}
              >
                <div>
                  <span className="text-[11px] text-slate-500 block">Student Full Name</span>
                  <strong className="text-sm font-bold text-slate-900">
                    {state.profile.fullName.trim() || 'Not Entered'}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Student / Canvas ID</span>
                  <strong className="font-mono tabular-nums text-sm font-bold text-slate-900">
                    {state.profile.studentId.trim() || 'Not Entered'}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Student Email</span>
                  <strong className="text-xs font-semibold text-slate-800 break-all">
                    {state.profile.studentEmail.trim() || 'Not Provided'}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Course &amp; Section</span>
                  <strong className="font-semibold text-slate-800">
                    {state.profile.courseSection || 'Not Specified'}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Generated Timestamp</span>
                  <strong className="font-mono tabular-nums text-slate-800">
                    {new Date(summary.generatedAt).toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${isMono ? 'text-slate-900' : 'text-indigo-700'}`}
                    />
                    Verification Receipt Code
                  </span>
                  <strong
                    className={`font-mono tabular-nums text-sm font-bold ${
                      isMono ? 'text-slate-950' : 'text-indigo-800'
                    }`}
                  >
                    {summary.verificationCode}
                  </strong>
                </div>
              </div>

              {/* 4-Component Rubric Grade Table */}
              <div className="print-avoid-break space-y-2">
                <div className="flex items-center justify-between">
                  <h4
                    className={`${
                      isCompact ? 'text-xs' : 'text-sm'
                    } font-bold text-slate-900 uppercase tracking-wide`}
                  >
                    1. Assignment Component Breakdown (100 Points Total)
                  </h4>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {summary.completedModulesCount} of {summary.totalModulesCount} completed
                  </span>
                </div>

                <div
                  className={`overflow-x-auto rounded-lg border ${
                    isMono ? 'border-slate-400' : 'border-slate-200'
                  }`}
                >
                  <table className={`w-full text-left ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                    <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700">
                      <tr>
                        <th className={isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'}>Part</th>
                        <th className={isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'}>
                          Module &amp; Raw Performance
                        </th>
                        <th className={isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'}>Status</th>
                        <th className={`${isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'} text-right`}>
                          Accuracy
                        </th>
                        <th className={`${isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'} text-right`}>
                          Weight
                        </th>
                        <th className={`${isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'} text-right`}>
                          Earned
                        </th>
                        <th className="px-3 py-2 text-right print:hidden">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {summary.components.map((c) => {
                        const pctBar =
                          c.weightPoints > 0
                            ? Math.min(100, Math.round((c.earnedPoints / c.weightPoints) * 100))
                            : 0;
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td
                              className={`${
                                isCompact ? 'px-2.5 py-2' : 'px-3.5 py-3'
                              } font-semibold text-slate-800 whitespace-nowrap`}
                            >
                              {c.partLabel}
                            </td>
                            <td className={isCompact ? 'px-2.5 py-2' : 'px-3.5 py-3'}>
                              <div className="font-semibold text-slate-900">{c.title}</div>
                              <div className="text-[10.5px] text-slate-500 font-mono tabular-nums">
                                {c.rawScoreText}
                              </div>
                            </td>
                            <td
                              className={`${
                                isCompact ? 'px-2.5 py-2' : 'px-3.5 py-3'
                              } whitespace-nowrap`}
                            >
                              <span
                                className={`font-semibold ${
                                  isMono
                                    ? 'text-slate-900'
                                    : c.status === 'Completed'
                                    ? 'text-emerald-700'
                                    : c.status === 'In Progress'
                                    ? 'text-amber-700'
                                    : 'text-slate-500'
                                }`}
                              >
                                {c.status}
                              </span>
                            </td>
                            <td
                              className={`${
                                isCompact ? 'px-2.5 py-2' : 'px-3.5 py-3'
                              } text-right font-mono tabular-nums text-slate-700`}
                            >
                              {c.accuracyPct}%
                            </td>
                            <td
                              className={`${
                                isCompact ? 'px-2.5 py-2' : 'px-3.5 py-3'
                              } text-right font-mono tabular-nums text-slate-500`}
                            >
                              {c.weightPoints} pts
                            </td>
                            <td
                              className={`${
                                isCompact ? 'px-2.5 py-2' : 'px-3.5 py-3'
                              } text-right font-mono tabular-nums font-bold text-slate-900 min-w-[74px]`}
                            >
                              <span>{c.earnedPoints.toFixed(1)}</span>
                              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className={`h-full ${
                                    isMono ? 'bg-slate-800' : 'bg-indigo-600'
                                  }`}
                                  style={{ width: `${pctBar}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right print:hidden">
                              <button
                                type="button"
                                onClick={() => {
                                  onNavigate(MODULE_TAB_MAP[c.id]);
                                  closeScoreSheet();
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline cursor-pointer whitespace-nowrap"
                              >
                                <span>{c.status === 'Completed' ? 'Review' : 'Open'}</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
                      <tr>
                        <td colSpan={3} className={isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'}>
                          Total Assignment Score
                        </td>
                        <td
                          className={`${
                            isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
                          } text-right font-mono tabular-nums`}
                        >
                          {summary.compositePct}%
                        </td>
                        <td
                          className={`${
                            isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
                          } text-right font-mono tabular-nums`}
                        >
                          {summary.totalPossiblePoints} pts
                        </td>
                        <td
                          className={`${
                            isCompact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
                          } text-right font-mono tabular-nums ${
                            isMono ? 'text-slate-950' : 'text-indigo-700'
                          }`}
                        >
                          {summary.totalEarnedPoints.toFixed(1)} pts
                        </td>
                        <td className="print:hidden" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Detailed Evidence Grid */}
              {printOptions.includeEvidenceTables && (
                <div
                  className={`grid grid-cols-1 ${
                    isExecutive ? 'md:grid-cols-2 gap-4' : 'lg:grid-cols-2 gap-5'
                  }`}
                >
                  {/* Output Setting Quarter Log (Omitted in 1-Page Executive for compact 1-page fit) */}
                  {!isExecutive && (
                    <div className="print-avoid-break space-y-1.5">
                      <h4
                        className={`${
                          isCompact ? 'text-xs' : 'text-sm'
                        } font-bold text-slate-900`}
                      >
                        2. Output Setting Simulation Log ({state.campaign.quartersCompleted}/
                        {state.campaign.totalQuarters} Quarters)
                      </h4>
                      <div
                        className={`overflow-x-auto rounded-lg border ${
                          isMono ? 'border-slate-400' : 'border-slate-200'
                        }`}
                      >
                        <table className={`w-full text-left ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                          <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700">
                            <tr>
                              <th className="px-2.5 py-1.5">Quarter</th>
                              <th className="px-2.5 py-1.5 text-right">Efficiency</th>
                              <th className="px-2.5 py-1.5">Check</th>
                              <th className="px-2.5 py-1.5 text-right">Points</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {state.campaign.history.length > 0 ? (
                              state.campaign.history.map((item, idx) => (
                                <tr key={idx}>
                                  <td className="px-2.5 py-1.5 font-medium text-slate-800">
                                    {item.quarter}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-700">
                                    {item.efficiency}%
                                  </td>
                                  <td className="px-2.5 py-1.5">
                                    <span
                                      className={
                                        isMono
                                          ? 'font-semibold text-slate-900'
                                          : item.quizCorrect
                                          ? 'font-semibold text-emerald-700'
                                          : 'text-rose-700'
                                      }
                                    >
                                      {item.quizCorrect ? 'Correct' : 'Missed'}
                                    </span>
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-mono tabular-nums font-bold text-slate-900">
                                    {item.points}/100
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={4} className="px-3 py-3 text-center text-slate-500">
                                  No Output Setting quarters submitted yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Quiz Bank by Topic */}
                  <div className="print-avoid-break space-y-1.5">
                    <h4
                      className={`${
                        isCompact ? 'text-xs' : 'text-sm'
                      } font-bold text-slate-900`}
                    >
                      {isExecutive ? '2' : '3'}. Economics Quiz Bank by Topic (
                      {state.quizBank.correctCount}/{state.quizBank.totalQuestions})
                    </h4>
                    <div
                      className={`overflow-x-auto rounded-lg border ${
                        isMono ? 'border-slate-400' : 'border-slate-200'
                      }`}
                    >
                      <table className={`w-full text-left ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                        <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700">
                          <tr>
                            <th className="px-2.5 py-1.5">Topic</th>
                            <th className="px-2.5 py-1.5 text-right">Answered</th>
                            <th className="px-2.5 py-1.5 text-right">Correct</th>
                            <th className="px-2.5 py-1.5 text-right">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {state.quizBank.topicBreakdown.map((t) => (
                            <tr key={t.topic}>
                              <td className="px-2.5 py-1.5 font-medium text-slate-800">
                                {t.label}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-600">
                                {t.answered}/{t.total}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-800">
                                {t.correct}/{t.total}
                              </td>
                              <td
                                className={`px-2.5 py-1.5 text-right font-mono tabular-nums font-bold ${
                                  isMono ? 'text-slate-950' : 'text-indigo-700'
                                }`}
                              >
                                {t.pct}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Assessment Mode Determinant Mastery */}
                  <div className="print-avoid-break space-y-1.5">
                    <h4
                      className={`${
                        isCompact ? 'text-xs' : 'text-sm'
                      } font-bold text-slate-900`}
                    >
                      {isExecutive ? '3' : '4'}. Assessment Determinant Mastery (
                      {assessmentSummary.totalAttempts} Logged)
                    </h4>
                    <div
                      className={`overflow-x-auto rounded-lg border ${
                        isMono ? 'border-slate-400' : 'border-slate-200'
                      }`}
                    >
                      <table className={`w-full text-left ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                        <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700">
                          <tr>
                            <th className="px-2.5 py-1.5">Determinant</th>
                            <th className="px-2.5 py-1.5 text-right">Tries</th>
                            <th className="px-2.5 py-1.5 text-right">ID Rate</th>
                            <th className="px-2.5 py-1.5 text-right">6/6 Mastery</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {assessmentSummary.determinantBreakdown.map((row) => (
                            <tr key={row.determinant}>
                              <td className="px-2.5 py-1.5 font-medium text-slate-800">
                                {row.shortName}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-600">
                                {row.attempts}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-slate-800">
                                {row.detIdRate !== null ? `${row.detIdRate}%` : '—'}
                              </td>
                              <td
                                className={`px-2.5 py-1.5 text-right font-mono tabular-nums font-bold ${
                                  isMono ? 'text-slate-950' : 'text-emerald-700'
                                }`}
                              >
                                {row.masteryRate !== null ? `${row.masteryRate}%` : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Assessment Scenario Attempt Transcript */}
              {printOptions.includeAttemptLog && !isExecutive && (
                <div className="print-avoid-break space-y-1.5">
                  <h4 className={`${isCompact ? 'text-xs' : 'text-sm'} font-bold text-slate-900`}>
                    {printOptions.includeEvidenceTables ? '5' : '2'}. Assessment Scenario Attempt Transcript
                  </h4>
                  <div
                    className={`overflow-x-auto rounded-lg border ${
                      isMono ? 'border-slate-400' : 'border-slate-200'
                    }`}
                  >
                    <table className={`w-full text-left ${isCompact ? 'text-[11px]' : 'text-xs'}`}>
                      <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700">
                        <tr>
                          <th className="px-2.5 py-1.5">Item</th>
                          <th className="px-2.5 py-1.5">Scenario &amp; Supply Determinant</th>
                          <th className="px-2.5 py-1.5">Det. ID</th>
                          <th className="px-2.5 py-1.5 text-right">6-Item Score</th>
                          <th className="px-2.5 py-1.5">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {attemptSource.length > 0 ? (
                          attemptSource.map((a, idx) => (
                            <tr key={a.id}>
                              <td className="px-2.5 py-1.5 font-mono tabular-nums text-slate-700">
                                #{a.examSessionNumber ?? idx + 1}
                              </td>
                              <td className="px-2.5 py-1.5">
                                <span className="font-semibold text-slate-900 block">
                                  {a.headline}
                                </span>
                                <span className="text-[10.5px] text-slate-500">
                                  {a.determinantName} · {a.industry}
                                </span>
                              </td>
                              <td className="px-2.5 py-1.5">
                                <span
                                  className={
                                    isMono
                                      ? 'font-semibold text-slate-900'
                                      : a.isDetCorrect
                                      ? 'font-semibold text-emerald-700'
                                      : 'font-semibold text-rose-700'
                                  }
                                >
                                  {a.isDetCorrect ? 'Correct' : 'Missed'}
                                </span>
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono tabular-nums font-bold text-slate-900">
                                {a.correctCount}/6
                              </td>
                              <td className="px-2.5 py-1.5">
                                <span
                                  className={
                                    isMono
                                      ? 'font-semibold text-slate-900'
                                      : a.isPerfect
                                      ? 'font-semibold text-emerald-700'
                                      : 'text-slate-600'
                                  }
                                >
                                  {a.isPerfect ? 'Mastered' : 'Partial'}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-3 py-3 text-center text-slate-500">
                              No Assessment scenarios completed yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Academic Integrity & Verification Sign-Off Block */}
              {printOptions.includeIntegrityBlock && (
                <div
                  className={`print-avoid-break rounded-lg border ${
                    isMono ? 'border-slate-400 bg-slate-50' : 'border-slate-200 bg-slate-50/80'
                  } p-3.5 text-[11px] text-slate-700 space-y-3`}
                >
                  <p className="leading-relaxed">
                    <strong className="text-slate-900">
                      Student Academic Integrity &amp; Submission Verification:
                    </strong>{' '}
                    I certify that the scores and simulation outputs reported on this sheet represent
                    my own completed coursework for <em>{state.profile.assignmentTitle}</em>.
                    Verification checksum{' '}
                    <span className="font-mono font-bold text-slate-900">
                      {summary.verificationCode}
                    </span>{' '}
                    is bound to Student ID{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {state.profile.studentId.trim() || 'Pending ID'}
                    </span>{' '}
                    and composite grade{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {summary.totalEarnedPoints.toFixed(1)}/{summary.totalPossiblePoints}
                    </span>
                    .
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="sm:col-span-2 border-t border-slate-400 pt-1 text-[10px] text-slate-600">
                      Student Signature / Typed Attestation ({state.profile.fullName.trim() || 'Student'})
                    </div>
                    <div className="border-t border-slate-400 pt-1 text-[10px] text-slate-600">
                      Submission Date ({new Date(summary.generatedAt).toLocaleDateString()})
                    </div>
                  </div>
                </div>
              )}

              {/* Print Verification Footer */}
              <div className="print-avoid-break border-t border-dashed border-slate-300 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Submitted by:{' '}
                  <strong className="text-slate-800">{state.profile.fullName || 'Student'}</strong>{' '}
                  ({state.profile.studentId || 'No ID'})
                </span>
                <span className="font-mono tabular-nums">
                  Verification Receipt: {summary.verificationCode}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Export & Submission Controls (Hidden on Print) */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              {exportNotice ? (
                <span className="font-semibold text-emerald-700">{exportNotice}</span>
              ) : (
                <span>
                  Use <strong>Print / Save as PDF</strong> with your chosen layout, or download the matching <strong>.html Score Sheet</strong> for Canvas upload.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Scores</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-rose-700 font-semibold">Clear all 4 task scores?</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllAssignmentScores();
                      setConfirmReset(false);
                    }}
                    className="rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={!summary.isProfileComplete}
              onClick={handleCopyReceipt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              {copiedReceipt ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-600" />
              )}
              <span>{copiedReceipt ? 'Copied Receipt' : 'Copy Canvas Text Receipt'}</span>
            </button>

            <button
              type="button"
              disabled={!summary.isProfileComplete}
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              <span>Download CSV Data</span>
            </button>

            <button
              type="button"
              disabled={!summary.isProfileComplete}
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-indigo-700" />
              <span>Download Formatted HTML</span>
            </button>

            <button
              type="button"
              disabled={!summary.isProfileComplete}
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Export PDF ({paperMeta.label})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
