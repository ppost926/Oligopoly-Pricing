import { SupplyDeterminant } from '../types/economics';
import { DETERMINANTS_INFO } from '../data/determinantsData';
import { OutputEffect, ShiftDirection, SupplyCurveShift } from '../data/assessmentScenarios';

export const ALL_DETERMINANTS: SupplyDeterminant[] = [
  'resource_costs',
  'technology',
  'taxes_subsidies',
  'expectations',
  'competitors',
  'price_of_other_goods',
];

export interface AssessmentAttempt {
  id: string;
  timestamp: string;
  mode: 'practice' | 'exam';
  examSessionNumber?: number;
  headline: string;
  industry: string;
  determinant: SupplyDeterminant;
  determinantName: string;
  selectedDeterminant: SupplyDeterminant;
  isDetCorrect: boolean;
  isMcCorrect: boolean;
  isAvcCorrect: boolean;
  isAtcCorrect: boolean;
  isSupplyCorrect: boolean;
  isOutputCorrect: boolean;
  correctCount: number;
  isPerfect: boolean;
  expected: {
    mc: ShiftDirection;
    avc: ShiftDirection;
    atc: ShiftDirection;
    supply: SupplyCurveShift;
    output: OutputEffect;
  };
  student: {
    mc: ShiftDirection;
    avc: ShiftDirection;
    atc: ShiftDirection;
    supply: SupplyCurveShift;
    output: OutputEffect;
  };
  keyTakeaway: string;
}

export interface DeterminantPerformance {
  determinant: SupplyDeterminant;
  name: string;
  shortName: string;
  attempts: number;
  detCorrect: number;
  detIdRate: number | null;
  perfectCount: number;
  masteryRate: number | null;
  avgDimensionsCorrect: number | null;
}

export interface DimensionPerformance {
  key: 'determinant' | 'mc' | 'avc' | 'atc' | 'supply' | 'output';
  label: string;
  correct: number;
  total: number;
  rate: number;
}

export interface StudyRecommendation {
  id: string;
  priority: 'high' | 'medium' | 'low' | 'strength';
  title: string;
  detail: string;
  focusDeterminant?: SupplyDeterminant;
}

export interface AssessmentReportSummary {
  generatedAt: string;
  totalAttempts: number;
  perfectScenarios: number;
  perfectScoreRate: number;
  overallDimensionCorrect: number;
  overallDimensionTotal: number;
  overallDimensionRate: number;
  detIdCorrectTotal: number;
  detIdRateOverall: number;
  bestStreak: number;
  determinantBreakdown: DeterminantPerformance[];
  dimensionBreakdown: DimensionPerformance[];
  recommendations: StudyRecommendation[];
  attempts: AssessmentAttempt[];
}

const DETERMINANT_STUDY_TIPS: Record<SupplyDeterminant, string> = {
  resource_costs:
    'Review how variable factor prices (wages w, raw materials m, energy e) enter TVC(q). Rising input prices shift MC, AVC, and ATC upward and shift supply left.',
  technology:
    'Focus on Total Factor Productivity (A). Technological gains raise marginal product (MP_L), lowering MC, AVC, and ATC and shifting supply right.',
  taxes_subsidies:
    'Watch for the lump-sum vs. per-unit distinction: per-unit taxes/subsidies shift MC, AVC, ATC, and supply; a lump-sum fixed fee shifts ONLY ATC upward while leaving MC, AVC, supply, and q* unchanged.',
  expectations:
    'Remember intertemporal supply: expectations of higher future prices cause firms to withhold current inventory (supply shifts LEFT, q* sold today drops) while physical factory cost curves (MC, AVC, ATC) stay completely UNCHANGED.',
  competitors:
    'Separate the market from the firm: new rival entry shifts aggregate market supply RIGHT, driving market price P* down. Each firm’s internal MC, AVC, and ATC do NOT shift; the firm moves down its MC curve to a smaller q*.',
  price_of_other_goods:
    'Apply opportunity cost in production: when an alternative good’s price rises, the firm reallocates shared capacity away from this good, raising effective MC/AVC/ATC for this good and shifting its supply LEFT.',
};

export function buildAssessmentReportSummary(
  attempts: AssessmentAttempt[],
  bestStreak: number
): AssessmentReportSummary {
  const totalAttempts = attempts.length;
  const perfectScenarios = attempts.filter((a) => a.isPerfect).length;
  const overallDimensionCorrect = attempts.reduce((sum, a) => sum + a.correctCount, 0);
  const overallDimensionTotal = totalAttempts * 6;
  const detIdCorrectTotal = attempts.filter((a) => a.isDetCorrect).length;

  const determinantBreakdown: DeterminantPerformance[] = ALL_DETERMINANTS.map((det) => {
    const matching = attempts.filter((a) => a.determinant === det);
    const count = matching.length;
    const detCorrect = matching.filter((a) => a.isDetCorrect).length;
    const perfectCount = matching.filter((a) => a.isPerfect).length;
    const dimSum = matching.reduce((sum, a) => sum + a.correctCount, 0);

    return {
      determinant: det,
      name: DETERMINANTS_INFO[det].name,
      shortName: DETERMINANTS_INFO[det].shortName,
      attempts: count,
      detCorrect,
      detIdRate: count > 0 ? Math.round((detCorrect / count) * 100) : null,
      perfectCount,
      masteryRate: count > 0 ? Math.round((perfectCount / count) * 100) : null,
      avgDimensionsCorrect: count > 0 ? Number((dimSum / count).toFixed(1)) : null,
    };
  });

  const dimensionBreakdown: DimensionPerformance[] = [
    {
      key: 'determinant',
      label: 'Determinant Identification',
      correct: detIdCorrectTotal,
      total: totalAttempts,
      rate: totalAttempts > 0 ? Math.round((detIdCorrectTotal / totalAttempts) * 100) : 0,
    },
    {
      key: 'mc',
      label: 'Marginal Cost (MC) Shift',
      correct: attempts.filter((a) => a.isMcCorrect).length,
      total: totalAttempts,
      rate:
        totalAttempts > 0
          ? Math.round((attempts.filter((a) => a.isMcCorrect).length / totalAttempts) * 100)
          : 0,
    },
    {
      key: 'avc',
      label: 'Average Variable Cost (AVC) Shift',
      correct: attempts.filter((a) => a.isAvcCorrect).length,
      total: totalAttempts,
      rate:
        totalAttempts > 0
          ? Math.round((attempts.filter((a) => a.isAvcCorrect).length / totalAttempts) * 100)
          : 0,
    },
    {
      key: 'atc',
      label: 'Average Total Cost (ATC) Shift',
      correct: attempts.filter((a) => a.isAtcCorrect).length,
      total: totalAttempts,
      rate:
        totalAttempts > 0
          ? Math.round((attempts.filter((a) => a.isAtcCorrect).length / totalAttempts) * 100)
          : 0,
    },
    {
      key: 'supply',
      label: 'Supply Curve Direction',
      correct: attempts.filter((a) => a.isSupplyCorrect).length,
      total: totalAttempts,
      rate:
        totalAttempts > 0
          ? Math.round((attempts.filter((a) => a.isSupplyCorrect).length / totalAttempts) * 100)
          : 0,
    },
    {
      key: 'output',
      label: 'Optimal Output (q*) Effect',
      correct: attempts.filter((a) => a.isOutputCorrect).length,
      total: totalAttempts,
      rate:
        totalAttempts > 0
          ? Math.round((attempts.filter((a) => a.isOutputCorrect).length / totalAttempts) * 100)
          : 0,
    },
  ];

  const recommendations: StudyRecommendation[] = [];

  if (totalAttempts === 0) {
    recommendations.push({
      id: 'no-data',
      priority: 'low',
      title: 'Complete Diagnostic Scenarios to Unlock Personalized Coaching',
      detail:
        'Submit at least one Assessment Mode scenario (in Practice or Exam Session) to generate determinant accuracy rates and targeted study recommendations.',
    });
  } else {
    // 1. Determinant-specific weak spots (low determinant ID or low full mastery)
    determinantBreakdown.forEach((d) => {
      if (d.attempts > 0 && d.detIdRate !== null && d.masteryRate !== null) {
        if (d.detIdRate < 75 || d.masteryRate < 75) {
          recommendations.push({
            id: `det-weak-${d.determinant}`,
            priority: d.detIdRate < 60 || d.masteryRate < 50 ? 'high' : 'medium',
            title: `Reinforce ${d.shortName} (ID: ${d.detIdRate}%, Full Mastery: ${d.masteryRate}%)`,
            detail: DETERMINANT_STUDY_TIPS[d.determinant],
            focusDeterminant: d.determinant,
          });
        }
      }
    });

    // 2. Weakest curve-shift dimension insight
    const weakDims = dimensionBreakdown.filter((dim) => dim.total > 0 && dim.rate < 75);
    weakDims.sort((a, b) => a.rate - b.rate);
    if (weakDims.length > 0) {
      const weakest = weakDims[0];
      const dimAdvice: Record<DimensionPerformance['key'], string> = {
        determinant:
          'Look closely at the economic shock box before answering: identify whether the shock hits input prices, productivity A, government taxes/subsidies, future price forecasts, rival firm count N, or substitute production goods.',
        mc: 'Remember dTC/dq = MC. Only changes in variable input efficiency, per-unit taxes/subsidies, or capacity opportunity cost shift MC; fixed fees, rival entry, and future price forecasts leave factory MC unshifted.',
        avc: 'AVC = TVC/q moves in tandem with MC for variable shocks, but stays unchanged when only fixed costs (like lump-sum taxes) change.',
        atc: 'ATC = AFC + AVC captures BOTH variable shocks and fixed-cost shocks (such as lump-sum license fees), so verify fixed cost impacts carefully.',
        supply:
          'Firm short-run supply equals MC above min(AVC) when production costs shift, whereas expectations and competitor entry shift market supply directly even with fixed factory cost curves.',
        output:
          'Determine optimal q* from MR = MC: if MC shifts up (or market price falls from rival entry), q* decreases; if MC shifts down, q* increases; if only fixed costs shift, q* stays unchanged.',
      };

      recommendations.push({
        id: `dim-weak-${weakest.key}`,
        priority: weakest.rate < 60 ? 'high' : 'medium',
        title: `Diagnostic Focus: ${weakest.label} (${weakest.rate}% accuracy)`,
        detail: dimAdvice[weakest.key],
      });
    }

    // 3. Unpracticed determinants coverage gap
    const unpracticed = determinantBreakdown.filter((d) => d.attempts === 0);
    if (unpracticed.length > 0) {
      recommendations.push({
        id: 'coverage-gap',
        priority: 'low',
        title: `Untested Determinants (${unpracticed.length} of 6 remaining)`,
        detail: `Use the Scenario Focus filter bar to practice: ${unpracticed
          .map((u) => u.shortName)
          .join(', ')}.`,
      });
    }

    // 4. Strengths
    const strengths = determinantBreakdown.filter(
      (d) => d.attempts > 0 && (d.detIdRate ?? 0) >= 80 && (d.masteryRate ?? 0) >= 80
    );
    if (strengths.length > 0) {
      recommendations.push({
        id: 'strengths',
        priority: 'strength',
        title: `Verified Mastery: ${strengths.map((s) => s.shortName).join(', ')}`,
        detail:
          'You consistently identify both the active determinant and all resulting MC, AVC, ATC, Supply, and output shifts in these categories.',
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    totalAttempts,
    perfectScenarios,
    perfectScoreRate: totalAttempts > 0 ? Math.round((perfectScenarios / totalAttempts) * 100) : 0,
    overallDimensionCorrect,
    overallDimensionTotal,
    overallDimensionRate:
      overallDimensionTotal > 0
        ? Math.round((overallDimensionCorrect / overallDimensionTotal) * 100)
        : 0,
    detIdCorrectTotal,
    detIdRateOverall: totalAttempts > 0 ? Math.round((detIdCorrectTotal / totalAttempts) * 100) : 0,
    bestStreak,
    determinantBreakdown,
    dimensionBreakdown,
    recommendations,
    attempts,
  };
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

export interface ReportStudentInfo {
  fullName?: string;
  studentId?: string;
  courseSection?: string;
}

export function generateReportHtml(
  summary: AssessmentReportSummary,
  scopeLabel: string,
  studentInfo?: ReportStudentInfo
): string {
  const formattedDate = new Date(summary.generatedAt).toLocaleString();
  const studentLine =
    studentInfo?.fullName || studentInfo?.studentId
      ? `Student: ${escapeHtml(studentInfo.fullName || 'Not Entered')} (ID: ${escapeHtml(
          studentInfo.studentId || 'Not Entered'
        )})${studentInfo.courseSection ? ` · ${escapeHtml(studentInfo.courseSection)}` : ''}`
      : '';

  const detRows = summary.determinantBreakdown
    .map((d) => {
      const idRateText = d.detIdRate !== null ? `${d.detIdRate}% (${d.detCorrect}/${d.attempts})` : 'Not tested';
      const masteryText =
        d.masteryRate !== null ? `${d.masteryRate}% (${d.perfectCount}/${d.attempts})` : '—';
      const avgDimText = d.avgDimensionsCorrect !== null ? `${d.avgDimensionsCorrect} / 6` : '—';
      const barWidth = d.detIdRate ?? 0;
      const barColor =
        d.detIdRate === null
          ? '#cbd5e1'
          : d.detIdRate >= 80
          ? '#10b981'
          : d.detIdRate >= 60
          ? '#f59e0b'
          : '#f43f5e';

      return `
        <tr>
          <td><strong>${escapeHtml(d.name)}</strong></td>
          <td class="num">${d.attempts}</td>
          <td>
            <div class="bar-wrap">
              <div class="bar-track"><div class="bar-fill" style="width:${barWidth}%;background:${barColor};"></div></div>
              <span class="mono">${escapeHtml(idRateText)}</span>
            </div>
          </td>
          <td class="num mono">${escapeHtml(masteryText)}</td>
          <td class="num mono">${escapeHtml(avgDimText)}</td>
        </tr>`;
    })
    .join('');

  const dimCards = summary.dimensionBreakdown
    .map(
      (dim) => `
      <div class="dim-card">
        <div class="dim-label">${escapeHtml(dim.label)}</div>
        <div class="dim-val">${dim.rate}%</div>
        <div class="dim-sub">${dim.correct} / ${dim.total} correct</div>
      </div>`
    )
    .join('');

  const recItems = summary.recommendations
    .map((rec) => {
      const badgeMap: Record<StudyRecommendation['priority'], { label: string; cls: string }> = {
        high: { label: 'HIGH PRIORITY', cls: 'badge-high' },
        medium: { label: 'FOCUS AREA', cls: 'badge-med' },
        low: { label: 'COVERAGE', cls: 'badge-low' },
        strength: { label: 'STRENGTH', cls: 'badge-str' },
      };
      const badge = badgeMap[rec.priority];
      return `
        <div class="rec-card rec-${rec.priority}">
          <div class="rec-head">
            <span class="badge ${badge.cls}">${badge.label}</span>
            <strong>${escapeHtml(rec.title)}</strong>
          </div>
          <p>${escapeHtml(rec.detail)}</p>
        </div>`;
    })
    .join('');

  const attemptRows = summary.attempts
    .map(
      (a, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td><span class="tag">${a.mode === 'exam' ? 'Exam' : 'Practice'}</span></td>
        <td>
          <div><strong>${escapeHtml(a.headline)}</strong></div>
          <div class="muted">${escapeHtml(a.industry)} · Expected: ${escapeHtml(a.determinantName)}</div>
        </td>
        <td>${a.isDetCorrect ? '<span class="ok">Correct</span>' : `<span class="err">Selected: ${escapeHtml(DETERMINANTS_INFO[a.selectedDeterminant].shortName)}</span>`}</td>
        <td class="num mono">${a.correctCount} / 6</td>
        <td class="muted">${escapeHtml(a.keyTakeaway)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Principles of Microeconomics — Assessment Performance Report</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px 20px; line-height: 1.5; }
    .container { max-width: 960px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 18px; margin-bottom: 24px; gap: 16px; flex-wrap: wrap; }
    .eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4338ca; }
    h1 { margin: 4px 0 6px; font-size: 24px; font-weight: 800; color: #0f172a; }
    .meta { font-size: 12px; color: #64748b; }
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 26px; }
    .kpi { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 12px; padding: 14px; }
    .kpi-label { font-size: 11px; color: #64748b; font-weight: 600; }
    .kpi-value { font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .kpi-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    h2 { font-size: 16px; font-weight: 800; color: #0f172a; margin: 26px 0 12px; border-left: 4px solid #4338ca; padding-left: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 10px 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 700; color: #334155; font-size: 11px; text-transform: uppercase; }
    .num { text-align: right; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .bar-wrap { display: flex; align-items: center; gap: 8px; }
    .bar-track { width: 96px; height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden; flex-shrink: 0; }
    .bar-fill { height: 100%; border-radius: 999px; }
    .dims { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .dim-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #ffffff; }
    .dim-label { font-size: 11px; font-weight: 600; color: #475569; }
    .dim-val { font-size: 20px; font-weight: 800; color: #312e81; margin-top: 2px; }
    .dim-sub { font-size: 11px; color: #64748b; }
    .rec-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; background: #f8fafc; }
    .rec-high { border-color: #fecdd3; background: #fff1f2; }
    .rec-medium { border-color: #fde68a; background: #fffbeb; }
    .rec-strength { border-color: #a7f3d0; background: #ecfdf5; }
    .rec-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-size: 13px; }
    .rec-card p { margin: 0; font-size: 12px; color: #334155; }
    .badge { font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 4px; letter-spacing: 0.04em; }
    .badge-high { background: #ffe4e6; color: #9f1239; }
    .badge-med { background: #fef3c7; color: #92400e; }
    .badge-low { background: #e2e8f0; color: #334155; }
    .badge-str { background: #d1fae5; color: #065f46; }
    .tag { display: inline-block; padding: 2px 6px; border-radius: 4px; background: #eef2ff; color: #3730a3; font-weight: 700; font-size: 10px; }
    .ok { color: #047857; font-weight: 700; }
    .err { color: #be123c; font-weight: 700; }
    .muted { color: #64748b; font-size: 11px; }
    @media print { body { background: #ffffff; padding: 0; } .container { border: none; padding: 12px; } }
    @media (max-width: 700px) { .kpis, .dims { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="eyebrow">Principles of Microeconomics · Assessment Mode</div>
        <h1>Student Diagnostic Performance Report</h1>
        <div class="meta">Scope: ${escapeHtml(scopeLabel)} · Generated: ${escapeHtml(formattedDate)}</div>
        ${studentLine ? `<div class="meta" style="margin-top:4px;font-weight:700;color:#0f172a;">${studentLine}</div>` : ''}
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <div class="kpi-label">Perfect Scenario Score</div>
        <div class="kpi-value">${summary.perfectScoreRate}%</div>
        <div class="kpi-sub">${summary.perfectScenarios} of ${summary.totalAttempts} scenarios (6/6)</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Determinant ID Rate</div>
        <div class="kpi-value">${summary.detIdRateOverall}%</div>
        <div class="kpi-sub">${summary.detIdCorrectTotal} of ${summary.totalAttempts} correctly identified</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Diagnostic Item Accuracy</div>
        <div class="kpi-value">${summary.overallDimensionRate}%</div>
        <div class="kpi-sub">${summary.overallDimensionCorrect} of ${summary.overallDimensionTotal} items</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Best Perfect Streak</div>
        <div class="kpi-value">${summary.bestStreak}</div>
        <div class="kpi-sub">Consecutive 6/6 scenarios</div>
      </div>
    </div>

    <h2>Correct Determinant Identification Rates (The 6 Determinants of Supply)</h2>
    <table>
      <thead>
        <tr>
          <th>Supply Determinant</th>
          <th class="num">Attempts</th>
          <th>Determinant ID Rate</th>
          <th class="num">Full 6/6 Mastery</th>
          <th class="num">Avg Score</th>
        </tr>
      </thead>
      <tbody>${detRows}</tbody>
    </table>

    <h2>6-Dimension Curve Shift Accuracy</h2>
    <div class="dims">${dimCards}</div>

    <h2>Personalized Study Recommendations</h2>
    <div>${recItems}</div>

    ${
      summary.attempts.length > 0
        ? `<h2>Scenario-by-Scenario Diagnostic Log</h2>
    <table>
      <thead>
        <tr>
          <th class="num">#</th>
          <th>Mode</th>
          <th>Scenario &amp; True Determinant</th>
          <th>Determinant ID</th>
          <th class="num">Score</th>
          <th>Key Takeaway</th>
        </tr>
      </thead>
      <tbody>${attemptRows}</tbody>
    </table>`
        : ''
    }
  </div>
</body>
</html>`;
}

export function generateReportCsv(
  summary: AssessmentReportSummary,
  studentInfo?: ReportStudentInfo
): string {
  const studentHeaderRows =
    studentInfo?.fullName || studentInfo?.studentId
      ? [
          ['Student Name', studentInfo.fullName || ''].map(escapeCsvCell).join(','),
          ['Student / Canvas ID', studentInfo.studentId || ''].map(escapeCsvCell).join(','),
          ['Course / Section', studentInfo.courseSection || ''].map(escapeCsvCell).join(','),
          '',
        ]
      : [];

  const header = [
    'Attempt #',
    'Timestamp',
    'Mode',
    'Scenario Headline',
    'Industry',
    'Expected Determinant',
    'Selected Determinant',
    'Determinant Correct',
    'MC Correct',
    'AVC Correct',
    'ATC Correct',
    'Supply Shift Correct',
    'Optimal Output Correct',
    'Score (out of 6)',
    'Perfect Scenario',
  ];

  const rows = summary.attempts.map((a, idx) =>
    [
      idx + 1,
      a.timestamp,
      a.mode,
      a.headline,
      a.industry,
      a.determinantName,
      DETERMINANTS_INFO[a.selectedDeterminant].name,
      a.isDetCorrect,
      a.isMcCorrect,
      a.isAvcCorrect,
      a.isAtcCorrect,
      a.isSupplyCorrect,
      a.isOutputCorrect,
      a.correctCount,
      a.isPerfect,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const summaryRows = [
    '',
    'SUMMARY METRICS',
    `Total Scenarios,${summary.totalAttempts}`,
    `Perfect Scenarios (6/6),${summary.perfectScenarios}`,
    `Perfect Score Rate,${summary.perfectScoreRate}%`,
    `Overall Determinant Identification Rate,${summary.detIdRateOverall}%`,
    `Overall Diagnostic Item Accuracy,${summary.overallDimensionRate}%`,
    '',
    'DETERMINANT IDENTIFICATION RATES',
    'Determinant,Attempts,Determinant Correct,Determinant ID Rate,Full Mastery Rate',
    ...summary.determinantBreakdown.map((d) =>
      [
        d.name,
        d.attempts,
        d.detCorrect,
        d.detIdRate !== null ? `${d.detIdRate}%` : 'N/A',
        d.masteryRate !== null ? `${d.masteryRate}%` : 'N/A',
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  return [...studentHeaderRows, header.map(escapeCsvCell).join(','), ...rows, ...summaryRows].join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
