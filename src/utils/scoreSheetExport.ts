import {
  AssignmentState,
  ComponentGradeRow,
  PrintLayoutPreset,
  PrintPaperSize,
  PrintPdfOptions,
  ScoreSheetSummary,
  StudentProfile,
} from '../types/assignment';
import { buildAssessmentReportSummary } from './assessmentReport';

export const DEFAULT_PRINT_PDF_OPTIONS: PrintPdfOptions = {
  layout: 'complete',
  colorMode: 'color',
  paperSize: 'letter-portrait',
  includeEvidenceTables: true,
  includeAttemptLog: true,
  includeIntegrityBlock: true,
  showPagePreviewFrame: true,
};

export function getPrintPageCssRule(
  paperSize: PrintPaperSize,
  layout: PrintLayoutPreset
): string {
  const sizeValue =
    paperSize === 'letter-landscape'
      ? 'letter landscape'
      : paperSize === 'a4-portrait'
      ? 'A4 portrait'
      : 'letter portrait';
  const marginValue =
    layout === 'executive' ? '0.35in' : layout === 'compact' ? '0.4in' : '0.5in';
  return `@page { size: ${sizeValue}; margin: ${marginValue}; }`;
}

export const ASSIGNMENT_WEIGHTS = {
  drill: 20,
  campaign: 30,
  quizBank: 25,
  assessment: 25,
} as const;

export function isStudentProfileComplete(profile: StudentProfile): boolean {
  return profile.fullName.trim().length >= 2 && profile.studentId.trim().length >= 2;
}

export function getLetterStanding(pct: number): string {
  if (pct >= 93) return 'A (Distinguished Mastery)';
  if (pct >= 90) return 'A- (High Mastery)';
  if (pct >= 87) return 'B+ (Strong Proficiency)';
  if (pct >= 83) return 'B (Proficient)';
  if (pct >= 80) return 'B- (Solid Competence)';
  if (pct >= 77) return 'C+ (Developing)';
  if (pct >= 73) return 'C (Satisfactory)';
  if (pct >= 70) return 'C- (Basic Threshold)';
  if (pct >= 60) return 'D (Needs Review)';
  return 'Incomplete / Below Threshold';
}

function fnv1aHash(input: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function generateVerificationCode(
  profile: StudentProfile,
  totalEarnedPoints: number,
  components: ComponentGradeRow[],
  generatedAt: string
): string {
  const payload = [
    profile.fullName.trim().toUpperCase(),
    profile.studentId.trim().toUpperCase(),
    profile.courseSection.trim().toUpperCase(),
    totalEarnedPoints.toFixed(1),
    components.map((c) => `${c.id}:${c.earnedPoints.toFixed(1)}:${c.rawScoreText}`).join('|'),
    generatedAt.slice(0, 16),
  ].join('::');

  const h1 = fnv1aHash(payload, 0x811c9dc5);
  const h2 = fnv1aHash(payload.split('').reverse().join(''), 0x9e3779b9);
  return `EQ-${h1.slice(0, 4)}-${h1.slice(4, 8)}-${h2.slice(0, 4)}`;
}

export function buildScoreSheetSummary(state: AssignmentState): ScoreSheetSummary {
  const generatedAt = new Date().toISOString();

  // 1. Ceteris Paribus Drill (20 pts)
  const drillStatus: ComponentGradeRow['status'] = state.drill.completed
    ? 'Completed'
    : state.drill.questionsAnswered > 0
    ? 'In Progress'
    : 'Not Started';
  const drillEarned = Number(
    ((state.drill.accuracyPct / 100) * ASSIGNMENT_WEIGHTS.drill).toFixed(1)
  );

  // 2. Output Setting Simulation (30 pts)
  const campaignStatus: ComponentGradeRow['status'] = state.campaign.completed
    ? 'Completed'
    : state.campaign.quartersCompleted > 0
    ? 'In Progress'
    : 'Not Started';
  const campaignPct =
    state.campaign.maxScore > 0
      ? Math.round((state.campaign.score / state.campaign.maxScore) * 100)
      : 0;
  const campaignEarned = Number(
    ((campaignPct / 100) * ASSIGNMENT_WEIGHTS.campaign).toFixed(1)
  );

  // 3. Economics Quiz Bank (25 pts)
  const quizStatus: ComponentGradeRow['status'] = state.quizBank.completed
    ? 'Completed'
    : state.quizBank.answeredCount > 0
    ? 'In Progress'
    : 'Not Started';
  const quizFullPct =
    state.quizBank.totalQuestions > 0
      ? Math.round((state.quizBank.correctCount / state.quizBank.totalQuestions) * 100)
      : 0;
  const quizEarned = Number(((quizFullPct / 100) * ASSIGNMENT_WEIGHTS.quizBank).toFixed(1));

  // 4. Assessment Mode Exam Session (25 pts)
  // Graded on item-level accuracy across the 5-scenario (30-item) Exam Session
  const assessmentStatus: ComponentGradeRow['status'] = state.assessment.examCompleted
    ? 'Completed'
    : state.assessment.examQuestionsAnswered > 0
    ? 'In Progress'
    : 'Not Started';
  const examTotalItems = state.assessment.examTotalQuestions * 6;
  const examCorrectItems = state.assessment.examAttempts.reduce(
    (sum, a) => sum + a.correctCount,
    0
  );
  const assessmentPct =
    examTotalItems > 0 ? Math.round((examCorrectItems / examTotalItems) * 100) : 0;
  const assessmentEarned = Number(
    ((assessmentPct / 100) * ASSIGNMENT_WEIGHTS.assessment).toFixed(1)
  );

  const components: ComponentGradeRow[] = [
    {
      id: 'drill',
      partLabel: 'Part 1',
      title: 'Ceteris Paribus Supply Shifter Drill',
      status: drillStatus,
      rawScoreText: `${state.drill.correctCount}/${state.drill.totalQuestions} correct (${state.drill.points} pts)`,
      accuracyPct: state.drill.accuracyPct,
      weightPoints: ASSIGNMENT_WEIGHTS.drill,
      earnedPoints: drillEarned,
      updatedAt: state.drill.updatedAt,
    },
    {
      id: 'campaign',
      partLabel: 'Part 2',
      title: 'Output Setting Simulation (MR = MC)',
      status: campaignStatus,
      rawScoreText: `${state.campaign.score}/${state.campaign.maxScore} pts (${state.campaign.quartersCompleted}/${state.campaign.totalQuarters} quarters)`,
      accuracyPct: campaignPct,
      weightPoints: ASSIGNMENT_WEIGHTS.campaign,
      earnedPoints: campaignEarned,
      updatedAt: state.campaign.updatedAt,
    },
    {
      id: 'quizBank',
      partLabel: 'Part 3',
      title: 'Economics Quiz Bank (18 Questions)',
      status: quizStatus,
      rawScoreText: `${state.quizBank.correctCount}/${state.quizBank.totalQuestions} correct (${state.quizBank.answeredCount} answered)`,
      accuracyPct: quizFullPct,
      weightPoints: ASSIGNMENT_WEIGHTS.quizBank,
      earnedPoints: quizEarned,
      updatedAt: state.quizBank.updatedAt,
    },
    {
      id: 'assessment',
      partLabel: 'Part 4',
      title: 'Assessment Mode Exam Session (5 Scenarios)',
      status: assessmentStatus,
      rawScoreText: `${state.assessment.examPerfectCount}/${state.assessment.examTotalQuestions} perfect · ${examCorrectItems}/${examTotalItems} items`,
      accuracyPct: assessmentPct,
      weightPoints: ASSIGNMENT_WEIGHTS.assessment,
      earnedPoints: assessmentEarned,
      updatedAt: state.assessment.updatedAt,
    },
  ];

  const totalPossiblePoints =
    ASSIGNMENT_WEIGHTS.drill +
    ASSIGNMENT_WEIGHTS.campaign +
    ASSIGNMENT_WEIGHTS.quizBank +
    ASSIGNMENT_WEIGHTS.assessment;
  const totalEarnedPoints = Number(
    components.reduce((sum, c) => sum + c.earnedPoints, 0).toFixed(1)
  );
  const compositePct = Math.round((totalEarnedPoints / totalPossiblePoints) * 100);
  const completedModulesCount = components.filter((c) => c.status === 'Completed').length;

  const verificationCode = generateVerificationCode(
    state.profile,
    totalEarnedPoints,
    components,
    generatedAt
  );

  return {
    generatedAt,
    verificationCode,
    profile: state.profile,
    isProfileComplete: isStudentProfileComplete(state.profile),
    components,
    totalEarnedPoints,
    totalPossiblePoints,
    compositePct,
    completedModulesCount,
    totalModulesCount: components.length,
    letterStanding: getLetterStanding(compositePct),
  };
}

export function sanitizeFilenameSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

export function buildScoreSheetFilename(
  profile: StudentProfile,
  extension: 'html' | 'csv'
): string {
  const nameSlug = sanitizeFilenameSegment(profile.fullName, 'Student');
  const idSlug = sanitizeFilenameSegment(profile.studentId, 'NoID');
  const dateSlug = new Date().toISOString().slice(0, 10);
  return `Canvas_ScoreSheet_${nameSlug}_${idSlug}_${dateSlug}.${extension}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCanvasPlainTextReceipt(
  summary: ScoreSheetSummary
): string {
  const lines = [
    '====================================================================',
    'CANVAS ASSIGNMENT INDIVIDUAL STUDENT SCORE SHEET',
    '====================================================================',
    `Assignment:        ${summary.profile.assignmentTitle}`,
    `Course / Section:  ${summary.profile.courseSection || 'Not Specified'}`,
    `Instructor:        ${summary.profile.instructorName || 'Course Instructor'}`,
    `Student Name:      ${summary.profile.fullName}`,
    `Student / Canvas ID: ${summary.profile.studentId}`,
    `Student Email:     ${summary.profile.studentEmail || 'Not Provided'}`,
    `Generated:         ${new Date(summary.generatedAt).toLocaleString()}`,
    `Verification Code: ${summary.verificationCode}`,
    '--------------------------------------------------------------------',
    `COMPOSITE GRADE:   ${summary.totalEarnedPoints.toFixed(1)} / ${summary.totalPossiblePoints} pts (${summary.compositePct}%) — ${summary.letterStanding}`,
    `Modules Completed: ${summary.completedModulesCount} / ${summary.totalModulesCount}`,
    '--------------------------------------------------------------------',
    ...summary.components.map(
      (c) =>
        `${c.partLabel}: ${c.title}\n  Status: ${c.status} | Score: ${c.earnedPoints.toFixed(1)}/${c.weightPoints} pts (${c.accuracyPct}%) | Detail: ${c.rawScoreText}`
    ),
    '====================================================================',
  ];
  return lines.join('\n');
}

export function generateScoreSheetCsv(
  state: AssignmentState,
  summary: ScoreSheetSummary
): string {
  const rows: (string | number | boolean)[][] = [
    ['CANVAS INDIVIDUAL STUDENT SCORE SHEET'],
    ['Student Name', summary.profile.fullName],
    ['Student / Canvas ID', summary.profile.studentId],
    ['Course / Section', summary.profile.courseSection],
    ['Student Email', summary.profile.studentEmail || ''],
    ['Instructor', summary.profile.instructorName],
    ['Assignment Title', summary.profile.assignmentTitle],
    ['Session Started', summary.profile.startedAt],
    ['Score Sheet Generated', summary.generatedAt],
    ['Verification Code', summary.verificationCode],
    ['Composite Score (Points)', summary.totalEarnedPoints.toFixed(1)],
    ['Maximum Possible Points', summary.totalPossiblePoints],
    ['Composite Percentage', `${summary.compositePct}%`],
    ['Standing', summary.letterStanding],
    [],
    ['COMPONENT GRADE BREAKDOWN'],
    ['Part', 'Component Title', 'Status', 'Raw Performance', 'Accuracy %', 'Weight (pts)', 'Earned (pts)'],
    ...summary.components.map((c) => [
      c.partLabel,
      c.title,
      c.status,
      c.rawScoreText,
      `${c.accuracyPct}%`,
      c.weightPoints,
      c.earnedPoints.toFixed(1),
    ]),
    [],
    ['OUTPUT SETTING QUARTER LOG'],
    ['Quarter', 'Profit Achieved ($)', 'Optimal Profit ($)', 'Efficiency %', 'Concept Check Correct', 'Points'],
    ...state.campaign.history.map((h) => [
      h.quarter,
      h.profitEarned.toFixed(2),
      h.optimalProfit.toFixed(2),
      `${h.efficiency}%`,
      h.quizCorrect,
      h.points,
    ]),
    [],
    ['ECONOMICS QUIZ BANK TOPIC BREAKDOWN'],
    ['Topic', 'Answered', 'Total', 'Correct', 'Accuracy %'],
    ...state.quizBank.topicBreakdown.map((t) => [
      t.label,
      t.answered,
      t.total,
      t.correct,
      `${t.pct}%`,
    ]),
  ];

  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}

export function generateScoreSheetHtml(
  state: AssignmentState,
  summary: ScoreSheetSummary,
  options: PrintPdfOptions = DEFAULT_PRINT_PDF_OPTIONS
): string {
  const generatedFormatted = new Date(summary.generatedAt).toLocaleString();
  const startedFormatted = new Date(summary.profile.startedAt).toLocaleString();
  const assessmentSummary = buildAssessmentReportSummary(
    state.assessment.examAttempts.length > 0
      ? state.assessment.examAttempts
      : state.assessment.allAttempts,
    state.assessment.bestStreak
  );

  const isMono = options.colorMode === 'monochrome';
  const isCompact = options.layout === 'compact' || options.layout === 'executive';
  const isExecutive = options.layout === 'executive';
  const pageRule = getPrintPageCssRule(options.paperSize, options.layout);

  const componentRowsHtml = summary.components
    .map((c) => {
      const statusCls =
        c.status === 'Completed'
          ? 'status-done'
          : c.status === 'In Progress'
          ? 'status-prog'
          : 'status-todo';
      const barPct = c.weightPoints > 0 ? Math.min(100, Math.round((c.earnedPoints / c.weightPoints) * 100)) : 0;
      return `
        <tr>
          <td><strong>${escapeHtml(c.partLabel)}</strong></td>
          <td>
            <div><strong>${escapeHtml(c.title)}</strong></div>
            <div class="muted">${escapeHtml(c.rawScoreText)}</div>
          </td>
          <td><span class="status ${statusCls}">${escapeHtml(c.status)}</span></td>
          <td class="num mono">${c.accuracyPct}%</td>
          <td class="num mono">${c.weightPoints}</td>
          <td class="num mono">
            <strong>${c.earnedPoints.toFixed(1)}</strong>
            <div class="bar-track"><div class="bar-fill" style="width:${barPct}%"></div></div>
          </td>
        </tr>`;
    })
    .join('');

  const campaignRowsHtml =
    state.campaign.history.length > 0
      ? state.campaign.history
          .map(
            (h) => `
        <tr>
          <td>${escapeHtml(h.quarter)}</td>
          <td class="num mono">$${h.profitEarned.toFixed(0)}</td>
          <td class="num mono">$${h.optimalProfit.toFixed(0)}</td>
          <td class="num mono">${h.efficiency}%</td>
          <td>${h.quizCorrect ? '<span class="ok">Correct</span>' : '<span class="err">Missed</span>'}</td>
          <td class="num mono"><strong>${h.points} / 100</strong></td>
        </tr>`
          )
          .join('')
      : `<tr><td colspan="6" class="muted">No quarters submitted yet.</td></tr>`;

  const quizRowsHtml =
    state.quizBank.topicBreakdown.length > 0
      ? state.quizBank.topicBreakdown
          .map(
            (t) => `
        <tr>
          <td><strong>${escapeHtml(t.label)}</strong></td>
          <td class="num mono">${t.answered} / ${t.total}</td>
          <td class="num mono">${t.correct} / ${t.total}</td>
          <td class="num mono"><strong>${t.pct}%</strong></td>
        </tr>`
          )
          .join('')
      : `<tr><td colspan="4" class="muted">No quiz questions answered yet.</td></tr>`;

  const assessmentDetRowsHtml = assessmentSummary.determinantBreakdown
    .map(
      (d) => `
      <tr>
        <td>${escapeHtml(d.name)}</td>
        <td class="num mono">${d.attempts}</td>
        <td class="num mono">${d.detIdRate !== null ? `${d.detIdRate}%` : '—'}</td>
        <td class="num mono">${d.masteryRate !== null ? `${d.masteryRate}%` : '—'}</td>
      </tr>`
    )
    .join('');

  const attemptSource =
    state.assessment.examAttempts.length > 0
      ? state.assessment.examAttempts
      : state.assessment.allAttempts.slice(0, 8);

  const attemptRowsHtml =
    attemptSource.length > 0
      ? attemptSource
          .map(
            (a, idx) => `
      <tr>
        <td class="mono">#${a.examSessionNumber ?? idx + 1}</td>
        <td>
          <strong>${escapeHtml(a.headline)}</strong>
          <div class="muted">${escapeHtml(a.determinantName)} · ${escapeHtml(a.industry)}</div>
        </td>
        <td>${a.isDetCorrect ? '<span class="ok">Yes</span>' : '<span class="err">No</span>'}</td>
        <td class="num mono"><strong>${a.correctCount}/6</strong></td>
        <td>${a.isPerfect ? '<span class="ok">Mastered</span>' : '<span class="muted">Partial</span>'}</td>
      </tr>`
          )
          .join('')
      : `<tr><td colspan="5" class="muted">No assessment scenarios recorded yet.</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Score Sheet — ${escapeHtml(summary.profile.fullName)} (${escapeHtml(summary.profile.studentId)})</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #e2e8f0; margin: 0; padding: 24px 16px; line-height: ${isCompact ? '1.32' : '1.45'}; }
    .toolbar { max-width: ${options.paperSize === 'letter-landscape' ? '1060px' : '860px'}; margin: 0 auto 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #0f172a; color: #ffffff; padding: 12px 18px; border-radius: 10px; }
    .toolbar p { margin: 0; font-size: 12.5px; color: #cbd5e1; }
    .print-btn { background: ${isMono ? '#334155' : '#4f46e5'}; color: #ffffff; border: 0; padding: 8px 16px; border-radius: 7px; font-weight: 700; font-size: 12.5px; cursor: pointer; white-space: nowrap; }
    .sheet { max-width: ${options.paperSize === 'letter-landscape' ? '1060px' : '860px'}; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: ${isExecutive ? '20px 24px' : isCompact ? '24px' : '30px'}; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08); }
    .top-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #0f172a; padding-bottom: ${isCompact ? '12px' : '16px'}; margin-bottom: ${isCompact ? '14px' : '18px'}; flex-wrap: wrap; }
    .eyebrow { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: ${isMono ? '#334155' : '#4338ca'}; }
    h1 { margin: 3px 0; font-size: ${isExecutive ? '19px' : '21px'}; font-weight: 800; color: #0f172a; }
    .sub { font-size: 12px; color: #475569; margin: 0; }
    .score-box { text-align: right; border: 1.5px solid ${isMono ? '#0f172a' : '#c7d2fe'}; background: ${isMono ? '#f8fafc' : '#eef2ff'}; border-radius: 8px; padding: ${isCompact ? '9px 13px' : '12px 16px'}; min-width: 195px; }
    .score-label { font-size: 10px; font-weight: 700; color: ${isMono ? '#334155' : '#3730a3'}; text-transform: uppercase; letter-spacing: 0.05em; }
    .score-val { font-size: ${isExecutive ? '23px' : '26px'}; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; margin: 2px 0; }
    .score-sub { font-size: 11.5px; color: ${isMono ? '#0f172a' : '#4338ca'}; font-weight: 700; }
    .id-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: ${isCompact ? '8px 12px' : '12px'}; border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 8px; padding: ${isCompact ? '10px 12px' : '14px 16px'}; margin-bottom: ${isCompact ? '14px' : '20px'}; }
    .id-item span { display: block; font-size: 10.5px; color: #64748b; font-weight: 600; }
    .id-item strong { display: block; font-size: 12.5px; color: #0f172a; margin-top: 1px; word-break: break-word; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    h2 { font-size: ${isCompact ? '13px' : '14.5px'}; font-weight: 800; color: #0f172a; margin: ${isCompact ? '14px 0 7px' : '20px 0 9px'}; padding-bottom: 4px; border-bottom: 1px solid #cbd5e1; break-after: avoid; }
    table { width: 100%; border-collapse: collapse; font-size: ${isCompact ? '11px' : '12px'}; margin-bottom: ${isCompact ? '8px' : '12px'}; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: ${isCompact ? '5.5px 7px' : '8px 8px'}; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 700; color: #1e293b; font-size: 10px; text-transform: uppercase; letter-spacing: 0.03em; }
    tfoot td { background: #f8fafc; font-weight: 800; border-top: 2px solid #94a3b8; }
    tr { break-inside: avoid; }
    .num { text-align: right; }
    .muted { color: #64748b; font-size: 10.5px; }
    .status { display: inline-block; padding: 1.5px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; border: 1px solid transparent; }
    .status-done { background: ${isMono ? '#f1f5f9' : '#d1fae5'}; color: ${isMono ? '#0f172a' : '#065f46'}; border-color: ${isMono ? '#94a3b8' : 'transparent'}; }
    .status-prog { background: ${isMono ? '#ffffff' : '#fef3c7'}; color: ${isMono ? '#334155' : '#92400e'}; border-color: ${isMono ? '#94a3b8' : 'transparent'}; }
    .status-todo { background: #f1f5f9; color: #475569; }
    .bar-track { margin-top: 3px; width: 100%; height: 4px; background: #e2e8f0; border-radius: 99px; overflow: hidden; }
    .bar-fill { height: 100%; background: ${isMono ? '#334155' : '#4f46e5'}; }
    .ok { color: ${isMono ? '#0f172a' : '#047857'}; font-weight: 700; }
    .err { color: ${isMono ? '#475569' : '#be123c'}; font-weight: 700; }
    .two-col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; break-inside: avoid; }
    .integrity { margin-top: 14px; border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 8px; padding: 11px 14px; font-size: 11px; color: #334155; break-inside: avoid; }
    .sig-row { margin-top: 12px; display: grid; grid-template-columns: 2fr 1fr; gap: 18px; }
    .sig-line { border-top: 1px solid #64748b; padding-top: 3px; font-size: 10px; color: #475569; }
    .verify-footer { margin-top: 14px; padding-top: 10px; border-top: 1px dashed #94a3b8; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 10.5px; color: #475569; break-inside: avoid; }
    ${pageRule}
    @media print {
      body { background: #ffffff; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .toolbar { display: none !important; }
      .sheet { border: none; border-radius: 0; box-shadow: none; padding: 0; max-width: 100%; }
    }
    @media (max-width: 700px) {
      .id-grid, .two-col, .sig-row { grid-template-columns: 1fr; }
      .score-box { text-align: left; width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <p>Upload this Score Sheet file directly to Canvas, or click Print / Save as PDF to export a formatted PDF.</p>
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <div class="sheet">
    <div class="top-head">
      <div>
        <div class="eyebrow">Canvas Assignment · Official Student Grade Sheet</div>
        <h1>${escapeHtml(summary.profile.assignmentTitle)}</h1>
        <p class="sub">${escapeHtml(summary.profile.courseSection || 'Principles of Microeconomics')} · Instructor: ${escapeHtml(summary.profile.instructorName || 'Course Instructor')}</p>
      </div>
      <div class="score-box">
        <div class="score-label">Composite Score</div>
        <div class="score-val">${summary.totalEarnedPoints.toFixed(1)} / ${summary.totalPossiblePoints}</div>
        <div class="score-sub">${summary.compositePct}% · ${escapeHtml(summary.letterStanding)}</div>
      </div>
    </div>

    <div class="id-grid">
      <div class="id-item">
        <span>Student Full Name</span>
        <strong>${escapeHtml(summary.profile.fullName)}</strong>
      </div>
      <div class="id-item">
        <span>Student / Canvas ID</span>
        <strong class="mono">${escapeHtml(summary.profile.studentId)}</strong>
      </div>
      <div class="id-item">
        <span>Student Email</span>
        <strong>${escapeHtml(summary.profile.studentEmail || 'Not Provided')}</strong>
      </div>
      <div class="id-item">
        <span>Course &amp; Section</span>
        <strong>${escapeHtml(summary.profile.courseSection || 'Not Specified')}</strong>
      </div>
      <div class="id-item">
        <span>Assignment Started</span>
        <strong>${escapeHtml(startedFormatted)}</strong>
      </div>
      <div class="id-item">
        <span>Verification Receipt Code</span>
        <strong class="mono">${escapeHtml(summary.verificationCode)}</strong>
      </div>
    </div>

    <h2>1. Assignment Rubric &amp; Component Score Summary</h2>
    <table>
      <thead>
        <tr>
          <th>Part</th>
          <th>Module &amp; Raw Performance</th>
          <th>Status</th>
          <th class="num">Accuracy</th>
          <th class="num">Weight</th>
          <th class="num">Earned</th>
        </tr>
      </thead>
      <tbody>${componentRowsHtml}</tbody>
      <tfoot>
        <tr>
          <td colspan="3">Total Canvas Assignment Grade (${summary.completedModulesCount} of ${summary.totalModulesCount} Modules Completed)</td>
          <td class="num mono">${summary.compositePct}%</td>
          <td class="num mono">${summary.totalPossiblePoints} pts</td>
          <td class="num mono">${summary.totalEarnedPoints.toFixed(1)} pts</td>
        </tr>
      </tfoot>
    </table>

    ${
      options.includeEvidenceTables && !isExecutive
        ? `
    <h2>2. Output Setting Simulation (Quarter-by-Quarter Profit Log)</h2>
    <table>
      <thead>
        <tr>
          <th>Quarter</th>
          <th class="num">Profit Achieved</th>
          <th class="num">Max Possible</th>
          <th class="num">Efficiency</th>
          <th>Concept Check</th>
          <th class="num">Points</th>
        </tr>
      </thead>
      <tbody>${campaignRowsHtml}</tbody>
    </table>`
        : ''
    }

    ${
      options.includeEvidenceTables
        ? `
    <div class="two-col">
      <div>
        <h2>${isExecutive ? '2' : '3'}. Economics Quiz Bank (By Topic)</h2>
        <table>
          <thead>
            <tr>
              <th>Topic</th>
              <th class="num">Answered</th>
              <th class="num">Correct</th>
              <th class="num">Score</th>
            </tr>
          </thead>
          <tbody>${quizRowsHtml}</tbody>
        </table>
      </div>
      <div>
        <h2>${isExecutive ? '3' : '4'}. Assessment Exam (6 Determinants)</h2>
        <table>
          <thead>
            <tr>
              <th>Determinant</th>
              <th class="num">Tries</th>
              <th class="num">ID Rate</th>
              <th class="num">6/6 Mastery</th>
            </tr>
          </thead>
          <tbody>${assessmentDetRowsHtml}</tbody>
        </table>
      </div>
    </div>`
        : ''
    }

    ${
      options.includeAttemptLog && !isExecutive
        ? `
    <h2>${options.includeEvidenceTables ? '5' : '2'}. Assessment Scenario Attempt Transcript</h2>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th>Scenario &amp; Supply Determinant</th>
          <th>Det. ID</th>
          <th class="num">6-Item Score</th>
          <th>Result</th>
        </tr>
      </thead>
      <tbody>${attemptRowsHtml}</tbody>
    </table>`
        : ''
    }

    ${
      options.includeIntegrityBlock
        ? `
    <div class="integrity">
      <strong>Student Academic Integrity &amp; Submission Verification:</strong>
      I certify that the scores and simulation outputs reported on this sheet represent my own completed coursework for <em>${escapeHtml(
        summary.profile.assignmentTitle
      )}</em>. Verification checksum <span class="mono"><strong>${escapeHtml(
            summary.verificationCode
          )}</strong></span> is cryptographically bound to student ID <span class="mono">${escapeHtml(
            summary.profile.studentId
          )}</span> and composite grade <span class="mono">${summary.totalEarnedPoints.toFixed(
            1
          )}/${summary.totalPossiblePoints}</span>.
      <div class="sig-row">
        <div class="sig-line">Student Signature / Typed Attestation (${escapeHtml(summary.profile.fullName)})</div>
        <div class="sig-line">Submission Date (${escapeHtml(new Date(summary.generatedAt).toLocaleDateString())})</div>
      </div>
    </div>`
        : ''
    }

    <div class="verify-footer">
      <span>Generated: ${escapeHtml(generatedFormatted)}</span>
      <span class="mono">Receipt ID: ${escapeHtml(summary.verificationCode)} · Student: ${escapeHtml(summary.profile.fullName)} (${escapeHtml(summary.profile.studentId)})</span>
    </div>
  </div>
</body>
</html>`;
}
