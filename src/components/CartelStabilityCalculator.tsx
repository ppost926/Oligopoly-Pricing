import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Unlock,
} from 'lucide-react';
import { SimulationParams } from '../types/economics';
import {
  DEFAULT_PARAMS,
  calculateCournotBestResponse,
  calculateGameTheoryEquilibria,
  getOligopolyMarketPrice,
  getSpotSupplyMultiplier,
  getTotalCost,
} from '../utils/economicMath';
import { InfoTooltip } from './InfoTooltip';

type PayoffSourceMode = 'model' | 'custom';
type PunishmentRegime = 'cournot' | 'bertrand' | 'aggressive_flood';

interface CartelPreset {
  id: string;
  label: string;
  summary: string;
  mode: PayoffSourceMode;
  numFirms: number;
  discountFactor: number;
  detectionProb: number;
  punishmentRegime: PunishmentRegime;
  materialCostOverride?: number;
  customPayoffs?: {
    collude: number;
    cheat: number;
    sucker: number;
    punish: number;
  };
}

const CARTEL_PRESETS: CartelPreset[] = [
  {
    id: 'duopoly_cournot',
    label: 'OPEC-Style Duopoly (N=2)',
    summary: 'Two dominant firms restrict output; Cournot-Nash reversion deters cheating only if δ ≥ δ*.',
    mode: 'model',
    numFirms: 2,
    discountFactor: 0.62,
    detectionProb: 1.0,
    punishmentRegime: 'cournot',
  },
  {
    id: 'crowded_cartel',
    label: 'Crowded Industry (N=5)',
    summary: 'More members shrink each firm’s quota and magnify cheating temptation, raising δ*.',
    mode: 'model',
    numFirms: 5,
    discountFactor: 0.62,
    detectionProb: 1.0,
    punishmentRegime: 'cournot',
  },
  {
    id: 'bertrand_deterrent',
    label: 'Bertrand Price-War Deterrent',
    summary: 'Severe price-war punishment drives Π_punish near zero, lowering δ* so collusion survives.',
    mode: 'model',
    numFirms: 3,
    discountFactor: 0.58,
    detectionProb: 1.0,
    punishmentRegime: 'bertrand',
  },
  {
    id: 'secret_discounting',
    label: 'Opaque Billing (60% Detection)',
    summary: 'When secret rebates go undetected 40% of the time, firms need far greater patience to collude.',
    mode: 'model',
    numFirms: 2,
    discountFactor: 0.62,
    detectionProb: 0.6,
    punishmentRegime: 'cournot',
  },
  {
    id: 'textbook_custom',
    label: 'Textbook Payoff Problem',
    summary: 'Standard 2×2 exam matrix (Collude = $500, Cheat = $720, Sucker = $140, Nash = $320).',
    mode: 'custom',
    numFirms: 2,
    discountFactor: 0.6,
    detectionProb: 1.0,
    punishmentRegime: 'cournot',
    customPayoffs: {
      collude: 500,
      cheat: 720,
      sucker: 140,
      punish: 320,
    },
  },
];

interface CartelStabilityCalculatorProps {
  params: SimulationParams;
}

export const CartelStabilityCalculator: React.FC<CartelStabilityCalculatorProps> = ({
  params,
}) => {
  const [sourceMode, setSourceMode] = useState<PayoffSourceMode>('model');
  const [activePresetId, setActivePresetId] = useState<string>('duopoly_cournot');

  // Repeated-game & cartel structural controls
  const [numFirms, setNumFirms] = useState<number>(Math.max(2, Math.min(8, params.numCompetitors || 2)));
  const [discountFactor, setDiscountFactor] = useState<number>(0.62);
  const [detectionProb, setDetectionProb] = useState<number>(1.0);
  const [punishmentRegime, setPunishmentRegime] = useState<PunishmentRegime>('cournot');

  // Custom 2x2 payoff inputs (per-period $ profit)
  const [customCollude, setCustomCollude] = useState<number>(500);
  const [customCheat, setCustomCheat] = useState<number>(720);
  const [customSucker, setCustomSucker] = useState<number>(140);
  const [customPunish, setCustomPunish] = useState<number>(320);

  // Selected cell in 2x2 matrix for breakdown inspection
  const [selectedCell, setSelectedCell] = useState<'CC' | 'CD' | 'DC' | 'DD'>('CC');

  // Optional student self-check state
  const [guessDelta, setGuessDelta] = useState<string>('');
  const [guessVerdict, setGuessVerdict] = useState<'stable' | 'collapse' | null>(null);
  const [checkFeedback, setCheckFeedback] = useState<string | null>(null);

  const modelParams = useMemo<SimulationParams>(
    () => ({
      ...DEFAULT_PARAMS,
      ...params,
      numCompetitors: numFirms,
    }),
    [params, numFirms]
  );

  // Derive exact microeconomic cartel, cheating, sucker, and punishment payoffs
  const computedPayoffs = useMemo(() => {
    if (sourceMode === 'custom') {
      const piC = Number(customCollude) || 0;
      const piCheat = Number(customCheat) || 0;
      const piSucker = Number(customSucker) || 0;
      const piPunish = Number(customPunish) || 0;

      return {
        colludeProfit: piC,
        cheatProfit: piCheat,
        suckerProfit: piSucker,
        punishProfit: piPunish,
        colludeQ: null as number | null,
        cheatQ: null as number | null,
        punishQ: null as number | null,
        colludePrice: null as number | null,
        cheatPrice: null as number | null,
        punishPrice: null as number | null,
      };
    }

    const eq = calculateGameTheoryEquilibria(modelParams);
    const spotMult = getSpotSupplyMultiplier(modelParams);

    const qCollude = eq.cartel.firm1Quantity;
    const colludePrice = eq.cartel.marketPrice;
    const colludeProfit = Math.round(eq.cartel.firm1Profit);

    // Other (N - 1) firms stick to their collusive quota while Firm 1 deviates via best response
    const compliantRivalsQ = (numFirms - 1) * qCollude;
    const qCheat = calculateCournotBestResponse(compliantRivalsQ, modelParams);
    const cheatPrice = Number(getOligopolyMarketPrice(qCheat, compliantRivalsQ, modelParams).toFixed(2));
    const cheatProfit = Math.round(
      cheatPrice * qCheat - getTotalCost(qCheat / spotMult, modelParams)
    );
    const suckerProfit = Math.round(
      cheatPrice * qCollude - getTotalCost(qCollude / spotMult, modelParams)
    );

    let punishProfit = Math.round(eq.cournot.firm1Profit);
    let punishQ = eq.cournot.firm1Quantity;
    let punishPrice = eq.cournot.marketPrice;

    if (punishmentRegime === 'bertrand') {
      punishProfit = Math.round(eq.bertrand.firm1Profit);
      punishQ = eq.bertrand.firm1Quantity;
      punishPrice = eq.bertrand.marketPrice;
    } else if (punishmentRegime === 'aggressive_flood') {
      // Aggressive capacity flood (~1.2x Cournot output per firm)
      punishQ = Number((eq.cournot.firm1Quantity * 1.2).toFixed(1));
      punishPrice = Number(
        getOligopolyMarketPrice(punishQ, (numFirms - 1) * punishQ, modelParams).toFixed(2)
      );
      punishProfit = Math.round(
        punishPrice * punishQ - getTotalCost(punishQ / spotMult, modelParams)
      );
    }

    return {
      colludeProfit,
      cheatProfit,
      suckerProfit,
      punishProfit,
      colludeQ: qCollude,
      cheatQ: qCheat,
      punishQ,
      colludePrice,
      cheatPrice,
      punishPrice,
    };
  }, [
    sourceMode,
    customCollude,
    customCheat,
    customSucker,
    customPunish,
    modelParams,
    numFirms,
    punishmentRegime,
  ]);

  // Repeated-game Grim Trigger incentive & discount factor calculations
  const stability = useMemo(() => {
    const piC = computedPayoffs.colludeProfit;
    const piCheat = computedPayoffs.cheatProfit;
    const piSucker = computedPayoffs.suckerProfit;
    const piPunish = computedPayoffs.punishProfit;

    const cheatingGain = piCheat - piC; // Immediate 1-period temptation
    const punishmentDrop = piC - piPunish; // Per-period ongoing loss once punished
    const totalCheatSpread = piCheat - piPunish; // Denominator in standard Grim Trigger

    const isTruePrisonersDilemma = piCheat > piC && piC > piPunish && piPunish > piSucker;
    const isCheatingTempting = piCheat > piC;
    const isPunishmentCredible = piC > piPunish;

    // Exact critical discount factor delta* under Grim Trigger with detection probability p:
    // delta >= (piCheat - piC) / [ (piCheat - piC) + p * (piC - piPunish) ]
    const denom = cheatingGain + detectionProb * punishmentDrop;
    let deltaStar: number | null = null;
    if (!isCheatingTempting) {
      deltaStar = 0; // No incentive to cheat even if completely impatient
    } else if (!isPunishmentCredible || denom <= 0) {
      deltaStar = 1.01; // Cannot sustain collusion (punishment is no worse than collusion)
    } else {
      deltaStar = cheatingGain / denom;
    }

    const deltaStarStandard =
      isCheatingTempting && totalCheatSpread > 0 ? cheatingGain / totalCheatSpread : deltaStar;

    // Normalized per-period average payoffs: (1 - delta) * PV
    const calcNormCheatPayoff = (d: number) => {
      const safeD = Math.min(0.995, Math.max(0, d));
      const p = detectionProb;
      return ((1 - safeD) * piCheat + safeD * p * piPunish) / (1 - safeD * (1 - p));
    };

    const normCollude = piC;
    const normCheatAtCurrent = calcNormCheatPayoff(discountFactor);

    // Infinite-horizon Present Values at current discountFactor
    const pvCollude = piC / (1 - discountFactor);
    const pvCheat = normCheatAtCurrent / (1 - discountFactor);
    const pvGap = pvCollude - pvCheat;

    const isStable = deltaStar !== null && deltaStar <= 1 && discountFactor >= deltaStar - 1e-9;

    // Equivalent threshold interest rate r* = (1 - delta*) / delta*
    const maxInterestRatePct =
      deltaStar !== null && deltaStar > 0 && deltaStar < 1
        ? ((1 - deltaStar) / deltaStar) * 100
        : null;
    const currentInterestRatePct = ((1 - discountFactor) / discountFactor) * 100;

    return {
      piC,
      piCheat,
      piSucker,
      piPunish,
      cheatingGain,
      punishmentDrop,
      totalCheatSpread,
      isTruePrisonersDilemma,
      isCheatingTempting,
      isPunishmentCredible,
      deltaStar,
      deltaStarStandard,
      normCollude,
      normCheatAtCurrent,
      calcNormCheatPayoff,
      pvCollude,
      pvCheat,
      pvGap,
      isStable,
      maxInterestRatePct,
      currentInterestRatePct,
    };
  }, [computedPayoffs, discountFactor, detectionProb]);

  // SVG Stability Curve Geometry: Normalized Average Payoff across delta in [0, 0.95]
  const chartData = useMemo(() => {
    const width = 560;
    const height = 270;
    const pad = { top: 22, right: 24, bottom: 40, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const minD = 0.05;
    const maxD = 0.95;

    const samples: { d: number; collude: number; cheat: number }[] = [];
    for (let d = minD; d <= maxD + 1e-6; d += 0.02) {
      samples.push({
        d: Number(d.toFixed(2)),
        collude: stability.normCollude,
        cheat: stability.calcNormCheatPayoff(d),
      });
    }

    const allVals = [
      stability.piC,
      stability.piCheat,
      stability.piPunish,
      ...samples.map((s) => s.cheat),
    ];
    const rawMinY = Math.min(...allVals);
    const rawMaxY = Math.max(...allVals);
    const span = Math.max(40, rawMaxY - rawMinY);
    const minY = Math.floor((rawMinY - span * 0.14) / 20) * 20;
    const maxY = Math.ceil((rawMaxY + span * 0.14) / 20) * 20;

    const xScale = (d: number) => pad.left + ((d - minD) / (maxD - minD)) * plotW;
    const yScale = (val: number) =>
      pad.top + plotH - ((val - minY) / Math.max(1, maxY - minY)) * plotH;

    const cheatPath = samples
      .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(s.d).toFixed(1)} ${yScale(s.cheat).toFixed(1)}`)
      .join(' ');

    const yTicks: number[] = [];
    const tickCount = 4;
    for (let i = 0; i <= tickCount; i++) {
      yTicks.push(Math.round(minY + ((maxY - minY) * i) / tickCount));
    }

    return {
      width,
      height,
      pad,
      plotW,
      plotH,
      minD,
      maxD,
      minY,
      maxY,
      xScale,
      yScale,
      cheatPath,
      yTicks,
      xTicks: [0.1, 0.3, 0.5, 0.7, 0.9],
    };
  }, [stability]);

  const applyPreset = (preset: CartelPreset) => {
    setActivePresetId(preset.id);
    setSourceMode(preset.mode);
    setNumFirms(preset.numFirms);
    setDiscountFactor(preset.discountFactor);
    setDetectionProb(preset.detectionProb);
    setPunishmentRegime(preset.punishmentRegime);
    if (preset.customPayoffs) {
      setCustomCollude(preset.customPayoffs.collude);
      setCustomCheat(preset.customPayoffs.cheat);
      setCustomSucker(preset.customPayoffs.sucker);
      setCustomPunish(preset.customPayoffs.punish);
    }
    setCheckFeedback(null);
  };

  const handleChartClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * chartData.width;
    const rawD =
      chartData.minD +
      ((clickX - chartData.pad.left) / chartData.plotW) * (chartData.maxD - chartData.minD);
    const clampedD = Math.max(0.05, Math.min(0.95, Number(rawD.toFixed(2))));
    setDiscountFactor(clampedD);
  };

  const handleVerifyPractice = () => {
    if (stability.deltaStar === null) return;
    const targetDelta = Math.min(1, stability.deltaStar);
    const parsed = Number(guessDelta);
    const expectedVerdict = stability.isStable ? 'stable' : 'collapse';

    if (Number.isNaN(parsed) || guessDelta.trim() === '') {
      setCheckFeedback('Enter a numeric estimate for δ* (e.g. 0.65) before checking.');
      return;
    }

    const deltaCorrect = Math.abs(parsed - targetDelta) <= 0.025;
    const verdictCorrect = guessVerdict === expectedVerdict;

    if (deltaCorrect && verdictCorrect) {
      setCheckFeedback(
        `Correct! δ* = ${targetDelta.toFixed(3)}, and since your active δ (${discountFactor.toFixed(
          2
        )}) is ${stability.isStable ? '≥ δ*, the cartel holds.' : '< δ*, cheating dominates.'}`
      );
    } else if (!deltaCorrect && verdictCorrect) {
      setCheckFeedback(
        `Stability verdict is correct (${expectedVerdict === 'stable' ? 'Stable' : 'Collapses'}), but re-check δ*: (${stability.cheatingGain.toFixed(
          0
        )}) / (${(stability.cheatingGain + detectionProb * stability.punishmentDrop).toFixed(
          0
        )}) = ${targetDelta.toFixed(3)}.`
      );
    } else {
      setCheckFeedback(
        `Not quite: exact δ* = ${targetDelta.toFixed(3)} and at δ = ${discountFactor.toFixed(
          2
        )}, the cartel ${stability.isStable ? 'remains Stable' : 'Collapses to Nash'}.`
      );
    }
  };

  // Best-response flags for the 2x2 Payoff Matrix
  const br = useMemo(() => {
    const f1GivenCollude = stability.piCheat >= stability.piC ? 'cheat' : 'collude';
    const f1GivenCheat = stability.piPunish >= stability.piSucker ? 'cheat' : 'collude';
    const f2GivenCollude = stability.piCheat >= stability.piC ? 'cheat' : 'collude';
    const f2GivenCheat = stability.piPunish >= stability.piSucker ? 'cheat' : 'collude';

    return {
      ccNash: f1GivenCollude === 'collude' && f2GivenCollude === 'collude',
      cdNash: f1GivenCheat === 'collude' && f2GivenCollude === 'cheat',
      dcNash: f1GivenCollude === 'cheat' && f2GivenCheat === 'collude',
      ddNash: f1GivenCheat === 'cheat' && f2GivenCheat === 'cheat',
      f1GivenCollude,
      f1GivenCheat,
      f2GivenCollude,
      f2GivenCheat,
    };
  }, [stability]);

  const cellDetails: Record<
    'CC' | 'CD' | 'DC' | 'DD',
    { title: string; summary: string; p1: number; p2: number }
  > = {
    CC: {
      title: '(Collude, Collude) — Joint Monopoly Quota',
      summary:
        sourceMode === 'model'
          ? `All ${numFirms} firms restrict output to ${computedPayoffs.colludeQ} u each at P = $${computedPayoffs.colludePrice?.toFixed(
              2
            )}/u, earning $${stability.piC} per period.`
          : `Both firms honor the quota, earning $${stability.piC} each—Pareto superior to Nash.`,
      p1: stability.piC,
      p2: stability.piC,
    },
    CD: {
      title: '(Collude, Cheat) — Rival Defects Unilaterally',
      summary: `Compliant Firm 1 suffers the sucker payoff ($${stability.piSucker}) while the defecting rival expands output to capture $${stability.piCheat}.`,
      p1: stability.piSucker,
      p2: stability.piCheat,
    },
    DC: {
      title: '(Cheat, Collude) — Firm 1 Cheating Windfall',
      summary:
        sourceMode === 'model'
          ? `Firm 1 secretly expands from ${computedPayoffs.colludeQ} u to best-response ${computedPayoffs.cheatQ} u (P drops to $${computedPayoffs.cheatPrice?.toFixed(
              2
            )}), netting a +$${stability.cheatingGain} one-period windfall.`
          : `Firm 1 undercuts the cartel for a +$${stability.cheatingGain} windfall ($${stability.piCheat} vs $${stability.piC}) before punishment hits.`,
      p1: stability.piCheat,
      p2: stability.piSucker,
    },
    DD: {
      title: '(Cheat, Cheat) — Punishment / One-Shot Nash Outcome',
      summary:
        sourceMode === 'model'
          ? `Grim Trigger punishment reverts all ${numFirms} firms to ${
              punishmentRegime === 'bertrand'
                ? 'Bertrand price competition'
                : punishmentRegime === 'aggressive_flood'
                ? 'capacity-flooding output'
                : 'Cournot-Nash output'
            } (${computedPayoffs.punishQ} u at P = $${computedPayoffs.punishPrice?.toFixed(
              2
            )}), cutting profit to $${stability.piPunish}/period.`
          : `Mutual defection traps both firms in the one-shot Nash equilibrium at $${stability.piPunish} per period.`,
      p1: stability.piPunish,
      p2: stability.piPunish,
    },
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6 shadow-xs">
      {/* Header & Source Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-emerald-700">Repeated-Game Cartel Lab</span>
              <span aria-hidden="true">·</span>
              <span>Grim Trigger &amp; Critical Discount Factor (δ*)</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Cartel Stability &amp; Cheating Incentive Payoff Matrix Calculator
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setSourceMode('model')}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                sourceMode === 'model'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Microeconomic Demand &amp; Cost
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('custom')}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                sourceMode === 'custom'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom 2×2 Exam Payoffs
            </button>
          </div>

          <button
            type="button"
            onClick={() => applyPreset(CARTEL_PRESETS[0])}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Preset Case Studies */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-700">Cartel Stability Scenarios:</span>
          <span className="text-slate-500">
            {CARTEL_PRESETS.find((p) => p.id === activePresetId)?.summary ??
              'Custom repeated-game parameters active.'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CARTEL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activePresetId === preset.id
                  ? 'border-slate-900 bg-slate-900 text-white font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Educational Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone (7 cols): Payoff Matrix + Stability Readouts + Repeated-Game Plot */}
        <div className="lg:col-span-7 space-y-4">
          {/* 4 Immediate Readout KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div
              className={`rounded-xl border p-3 ${
                stability.isStable
                  ? 'border-emerald-300 bg-emerald-50/70'
                  : 'border-rose-300 bg-rose-50/70'
              }`}
            >
              <span className="text-[11px] text-slate-600 block">Repeated-Game Verdict</span>
              <span
                className={`font-bold text-sm flex items-center gap-1.5 mt-0.5 ${
                  stability.isStable ? 'text-emerald-800' : 'text-rose-800'
                }`}
              >
                {stability.isStable ? (
                  <>
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>STABLE CARTEL</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-4 w-4 shrink-0" />
                    <span>COLLAPSES</span>
                  </>
                )}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-600 block mt-0.5">
                {stability.deltaStar !== null && stability.deltaStar <= 1
                  ? `δ=${discountFactor.toFixed(2)} ${
                      stability.isStable ? '≥' : '<'
                    } δ*=${stability.deltaStar.toFixed(3)}`
                  : 'No δ < 1 sustains collusion'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] text-slate-500 block">Cheating Gain (ΔΠ)</span>
              <span className="font-mono tabular-nums text-lg font-bold text-amber-700 block">
                {stability.cheatingGain >= 0 ? '+' : '-'}$
                {Math.abs(stability.cheatingGain).toLocaleString()}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                ${stability.piCheat} − ${stability.piC} (1 period)
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] text-slate-500 block">Punishment Loss / Period</span>
              <span className="font-mono tabular-nums text-lg font-bold text-rose-700 block">
                {stability.punishmentDrop >= 0 ? '-' : '+'}$
                {Math.abs(stability.punishmentDrop).toLocaleString()}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                ${stability.piC} → ${stability.piPunish}/per
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>Critical Threshold (δ*)</span>
                <InfoTooltip
                  title="Minimum Discount Factor δ*"
                  content="The lowest patience level δ at which future punishment outweighs the one-shot windfall from cheating. Higher δ* means the cartel is harder to sustain."
                  formula="δ* = (Π_cheat − Π_collude) / (Π_cheat − Π_punish)"
                  takeaway="Collusion holds if and only if δ ≥ δ*."
                  variant="purple"
                />
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-indigo-700 block">
                {stability.deltaStar === null
                  ? '—'
                  : stability.deltaStar > 1
                  ? '> 1.00'
                  : stability.deltaStar.toFixed(3)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                {stability.maxInterestRatePct !== null
                  ? `Max r* = ${stability.maxInterestRatePct.toFixed(1)}%`
                  : 'Impossible to sustain'}
              </span>
            </div>
          </div>

          {/* Interactive 2x2 Normal-Form Payoff Matrix */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <h4 className="font-bold text-slate-900">
                2×2 Cartel vs. Cheating Payoff Matrix (Π₁, Π₂ per period)
              </h4>
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span>Underlined = Best Response</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-purple-700">Purple border = One-Shot Nash</span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-300">
              <table className="w-full text-center text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="p-3 border-r border-slate-300 text-left w-1/3">
                      <span className="block font-bold">Firm 1 \ Rival Strategy</span>
                      <span className="text-[10px] font-normal text-slate-500">
                        {sourceMode === 'model'
                          ? `${numFirms}-firm symmetric cartel`
                          : 'Custom symmetric payoffs'}
                      </span>
                    </th>
                    <th className="p-3 border-r border-slate-300 w-1/3">
                      <span className="block font-bold text-emerald-900">Collude (Quota)</span>
                      {sourceMode === 'model' && (
                        <span className="font-mono tabular-nums text-[10px] text-slate-500">
                          q₂ = {computedPayoffs.colludeQ} u each
                        </span>
                      )}
                    </th>
                    <th className="p-3 w-1/3">
                      <span className="block font-bold text-rose-900">Cheat (Defect)</span>
                      {sourceMode === 'model' && (
                        <span className="font-mono tabular-nums text-[10px] text-slate-500">
                          Expand / Undercut
                        </span>
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Row 1: Firm 1 Colludes */}
                  <tr className="border-b border-slate-300">
                    <td className="p-3 font-bold bg-slate-50 border-r border-slate-300 text-left">
                      <span className="block text-emerald-900">Collude (Quota)</span>
                      {sourceMode === 'model' && (
                        <span className="font-mono tabular-nums text-[10px] font-normal text-slate-500">
                          q₁ = {computedPayoffs.colludeQ} u
                        </span>
                      )}
                    </td>

                    {/* Cell (Collude, Collude) */}
                    <td
                      onClick={() => setSelectedCell('CC')}
                      className={`p-3.5 border-r border-slate-300 cursor-pointer transition-colors ${
                        br.ccNash
                          ? 'bg-purple-50/70 ring-2 ring-inset ring-purple-600'
                          : selectedCell === 'CC'
                          ? 'bg-emerald-50 ring-2 ring-inset ring-emerald-500'
                          : 'bg-emerald-50/40 hover:bg-emerald-50/80'
                      }`}
                    >
                      <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        (
                        <span
                          className={
                            br.f1GivenCollude === 'collude'
                              ? 'underline decoration-2 underline-offset-4 text-emerald-800'
                              : 'text-emerald-800'
                          }
                        >
                          ${stability.piC}
                        </span>
                        ,{' '}
                        <span
                          className={
                            br.f2GivenCollude === 'collude'
                              ? 'underline decoration-2 underline-offset-4 text-emerald-800'
                              : 'text-emerald-800'
                          }
                        >
                          ${stability.piC}
                        </span>
                        )
                      </div>
                      <span className="block text-[10px] font-semibold text-emerald-700 mt-1">
                        {stability.isStable ? 'Pareto Max · Sustained by δ' : 'Pareto Max · Unstable'}
                      </span>
                    </td>

                    {/* Cell (Collude, Cheat) */}
                    <td
                      onClick={() => setSelectedCell('CD')}
                      className={`p-3.5 cursor-pointer transition-colors ${
                        selectedCell === 'CD'
                          ? 'bg-slate-100 ring-2 ring-inset ring-slate-600'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        (
                        <span
                          className={
                            br.f1GivenCheat === 'collude'
                              ? 'underline decoration-2 underline-offset-4 text-rose-700'
                              : 'text-rose-700'
                          }
                        >
                          ${stability.piSucker}
                        </span>
                        ,{' '}
                        <span
                          className={
                            br.f2GivenCollude === 'cheat'
                              ? 'underline decoration-2 underline-offset-4 text-amber-700'
                              : 'text-amber-700'
                          }
                        >
                          ${stability.piCheat}
                        </span>
                        )
                      </div>
                      <span className="block text-[10px] text-slate-500 mt-1">
                        Sucker vs. Defector Windfall
                      </span>
                    </td>
                  </tr>

                  {/* Row 2: Firm 1 Cheats */}
                  <tr>
                    <td className="p-3 font-bold bg-slate-50 border-r border-slate-300 text-left">
                      <span className="block text-rose-900">Cheat (Defect)</span>
                      {sourceMode === 'model' && (
                        <span className="font-mono tabular-nums text-[10px] font-normal text-slate-500">
                          q₁ = {computedPayoffs.cheatQ} u
                        </span>
                      )}
                    </td>

                    {/* Cell (Cheat, Collude) */}
                    <td
                      onClick={() => setSelectedCell('DC')}
                      className={`p-3.5 border-r border-slate-300 cursor-pointer transition-colors ${
                        selectedCell === 'DC'
                          ? 'bg-amber-50 ring-2 ring-inset ring-amber-600'
                          : 'bg-white hover:bg-amber-50/40'
                      }`}
                    >
                      <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        (
                        <span
                          className={
                            br.f1GivenCollude === 'cheat'
                              ? 'underline decoration-2 underline-offset-4 text-amber-700'
                              : 'text-amber-700'
                          }
                        >
                          ${stability.piCheat}
                        </span>
                        ,{' '}
                        <span
                          className={
                            br.f2GivenCheat === 'collude'
                              ? 'underline decoration-2 underline-offset-4 text-rose-700'
                              : 'text-rose-700'
                          }
                        >
                          ${stability.piSucker}
                        </span>
                        )
                      </div>
                      <span className="block text-[10px] font-semibold text-amber-700 mt-1">
                        Cheating Gain: {stability.cheatingGain >= 0 ? '+' : '-'}$
                        {Math.abs(stability.cheatingGain)}
                      </span>
                    </td>

                    {/* Cell (Cheat, Cheat) */}
                    <td
                      onClick={() => setSelectedCell('DD')}
                      className={`p-3.5 cursor-pointer transition-colors ${
                        br.ddNash
                          ? 'bg-purple-50/80 ring-2 ring-inset ring-purple-600'
                          : selectedCell === 'DD'
                          ? 'bg-slate-100 ring-2 ring-inset ring-slate-600'
                          : 'bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        (
                        <span
                          className={
                            br.f1GivenCheat === 'cheat'
                              ? 'underline decoration-2 underline-offset-4 text-purple-900'
                              : 'text-purple-900'
                          }
                        >
                          ${stability.piPunish}
                        </span>
                        ,{' '}
                        <span
                          className={
                            br.f2GivenCheat === 'cheat'
                              ? 'underline decoration-2 underline-offset-4 text-purple-900'
                              : 'text-purple-900'
                          }
                        >
                          ${stability.piPunish}
                        </span>
                        )
                      </div>
                      <span className="block text-[10px] font-bold text-purple-800 mt-1 uppercase tracking-wider">
                        {br.ddNash ? 'One-Shot Nash · Trigger Penalty' : 'Mutual Defection'}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Selected Cell Breakdown */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-slate-900">{cellDetails[selectedCell].title}</strong>
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  Π₁ = ${cellDetails[selectedCell].p1} · Π₂ = ${cellDetails[selectedCell].p2}
                </span>
              </div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                {cellDetails[selectedCell].summary}
              </p>
            </div>
          </div>

          {/* Interactive SVG Chart: Collusion vs. Cheating Average Discounted Payoff across delta */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-slate-900 block">
                  Repeated-Game Stability Curve: Normalized Payoff vs. Discount Factor (δ)
                </span>
                <span className="text-[11px] text-slate-500">
                  Click anywhere on the plot to test a discount factor δ. Cartel holds where green ≥ red.
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <span className="h-0.5 w-4 bg-emerald-600 inline-block" />
                  <span>Collude (1−δ)PV</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
                  <span className="h-0.5 w-4 bg-rose-600 inline-block" />
                  <span>Cheat + Trigger (1−δ)PV</span>
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${chartData.width} ${chartData.height}`}
              onClick={handleChartClick}
              className="w-full h-auto cursor-crosshair select-none"
              role="img"
              aria-label="Normalized discounted payoff comparison between colluding and cheating across discount factors"
            >
              {/* Shaded Stability / Collapse Zones */}
              {stability.deltaStar !== null && stability.deltaStar > chartData.minD && stability.deltaStar < chartData.maxD ? (
                <>
                  <rect
                    x={chartData.pad.left}
                    y={chartData.pad.top}
                    width={Math.max(0, chartData.xScale(stability.deltaStar) - chartData.pad.left)}
                    height={chartData.plotH}
                    fill="#fff1f2"
                    opacity="0.65"
                  />
                  <rect
                    x={chartData.xScale(stability.deltaStar)}
                    y={chartData.pad.top}
                    width={Math.max(
                      0,
                      chartData.pad.left + chartData.plotW - chartData.xScale(stability.deltaStar)
                    )}
                    height={chartData.plotH}
                    fill="#ecfdf5"
                    opacity="0.65"
                  />
                </>
              ) : null}

              {/* Grid Lines */}
              {chartData.yTicks.map((yt) => (
                <g key={`cy-${yt}`}>
                  <line
                    x1={chartData.pad.left}
                    y1={chartData.yScale(yt)}
                    x2={chartData.width - chartData.pad.right}
                    y2={chartData.yScale(yt)}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={chartData.pad.left - 8}
                    y={chartData.yScale(yt) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="ui-monospace, monospace"
                  >
                    ${yt}
                  </text>
                </g>
              ))}

              {chartData.xTicks.map((xt) => (
                <g key={`cx-${xt}`}>
                  <line
                    x1={chartData.xScale(xt)}
                    y1={chartData.pad.top}
                    x2={chartData.xScale(xt)}
                    y2={chartData.height - chartData.pad.bottom}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                  <text
                    x={chartData.xScale(xt)}
                    y={chartData.height - chartData.pad.bottom + 15}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="ui-monospace, monospace"
                  >
                    {xt.toFixed(1)}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line
                x1={chartData.pad.left}
                y1={chartData.pad.top}
                x2={chartData.pad.left}
                y2={chartData.height - chartData.pad.bottom}
                stroke="#475569"
                strokeWidth="1.5"
              />
              <line
                x1={chartData.pad.left}
                y1={chartData.height - chartData.pad.bottom}
                x2={chartData.width - chartData.pad.right}
                y2={chartData.height - chartData.pad.bottom}
                stroke="#475569"
                strokeWidth="1.5"
              />

              <text
                x={15}
                y={chartData.pad.top + chartData.plotH / 2}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#334155"
                transform={`rotate(-90 15 ${chartData.pad.top + chartData.plotH / 2})`}
              >
                Avg Discounted Profit ($/period)
              </text>
              <text
                x={chartData.pad.left + chartData.plotW / 2}
                y={chartData.height - 8}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#334155"
              >
                Discount Factor (δ) — Firm Patience
              </text>

              {/* Horizontal Collusion Payoff Line */}
              <line
                x1={chartData.pad.left}
                y1={chartData.yScale(stability.normCollude)}
                x2={chartData.width - chartData.pad.right}
                y2={chartData.yScale(stability.normCollude)}
                stroke="#059669"
                strokeWidth="2.8"
              />

              {/* Cheating + Trigger Payoff Curve */}
              <path
                d={chartData.cheatPath}
                fill="none"
                stroke="#e11d48"
                strokeWidth="2.8"
              />

              {/* Critical Threshold Vertical Line delta* */}
              {stability.deltaStar !== null &&
                stability.deltaStar >= chartData.minD &&
                stability.deltaStar <= chartData.maxD && (
                  <g>
                    <line
                      x1={chartData.xScale(stability.deltaStar)}
                      y1={chartData.pad.top}
                      x2={chartData.xScale(stability.deltaStar)}
                      y2={chartData.height - chartData.pad.bottom}
                      stroke="#4f46e5"
                      strokeWidth="1.8"
                      strokeDasharray="5 4"
                    />
                    <circle
                      cx={chartData.xScale(stability.deltaStar)}
                      cy={chartData.yScale(stability.normCollude)}
                      r="5"
                      fill="#4f46e5"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={Math.min(
                        chartData.width - chartData.pad.right - 36,
                        chartData.xScale(stability.deltaStar) + 6
                      )}
                      y={chartData.pad.top + 13}
                      fontSize="10.5"
                      fontWeight="800"
                      fill="#3730a3"
                      fontFamily="ui-monospace, monospace"
                    >
                      δ* = {stability.deltaStar.toFixed(3)}
                    </text>
                  </g>
                )}

              {/* Active Discount Factor Marker */}
              <line
                x1={chartData.xScale(Math.min(chartData.maxD, Math.max(chartData.minD, discountFactor)))}
                y1={chartData.pad.top}
                x2={chartData.xScale(Math.min(chartData.maxD, Math.max(chartData.minD, discountFactor)))}
                y2={chartData.height - chartData.pad.bottom}
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              <circle
                cx={chartData.xScale(Math.min(chartData.maxD, Math.max(chartData.minD, discountFactor)))}
                cy={chartData.yScale(stability.normCollude)}
                r="4.5"
                fill="#059669"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={chartData.xScale(Math.min(chartData.maxD, Math.max(chartData.minD, discountFactor)))}
                cy={chartData.yScale(stability.normCheatAtCurrent)}
                r="4.5"
                fill="#e11d48"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </svg>

            {/* Infinite Horizon Present Value Totals */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="rounded-lg bg-emerald-50/70 p-2.5 border border-emerald-200/70">
                <span className="text-[10px] text-emerald-800 block font-semibold">
                  PV(Always Collude)
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-900 text-sm">
                  ${Math.round(stability.pvCollude).toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg bg-rose-50/70 p-2.5 border border-rose-200/70">
                <span className="text-[10px] text-rose-800 block font-semibold">
                  PV(Cheat + Trigger)
                </span>
                <span className="font-mono tabular-nums font-bold text-rose-900 text-sm">
                  ${Math.round(stability.pvCheat).toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-200">
                <span className="text-[10px] text-slate-600 block font-semibold">
                  Net Collusion Surplus
                </span>
                <span
                  className={`font-mono tabular-nums font-bold text-sm ${
                    stability.pvGap >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {stability.pvGap >= 0 ? '+' : '-'}${Math.abs(Math.round(stability.pvGap)).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Zone (5 cols): Sliders, Custom Inputs & Grim Trigger Algebra */}
        <div className="lg:col-span-5 space-y-4">
          {/* Primary Game Parameters */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-emerald-700" />
                <span className="text-sm font-bold text-slate-900">
                  1. Cartel &amp; Repeated-Game Controls
                </span>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                Implied r = {stability.currentInterestRatePct.toFixed(1)}%
              </span>
            </div>

            {/* Discount Factor Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cartel-delta" className="font-semibold text-slate-800">
                  Discount Factor (δ = 1 / (1 + r))
                </label>
                <span className="font-mono tabular-nums font-bold text-indigo-700">
                  δ = {discountFactor.toFixed(2)}
                </span>
              </div>
              <input
                id="cartel-delta"
                type="range"
                min={0.05}
                max={0.95}
                step={0.01}
                value={discountFactor}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setDiscountFactor(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>0.05 (Myopic)</span>
                <span>δ* = {stability.deltaStar !== null && stability.deltaStar <= 1 ? stability.deltaStar.toFixed(2) : 'N/A'}</span>
                <span>0.95 (Very Patient)</span>
              </div>
            </div>

            {/* Monitoring / Detection Probability Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cartel-detect" className="font-semibold text-slate-800">
                  Cheating Detection Probability (p)
                </label>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {Math.round(detectionProb * 100)}% per period
                </span>
              </div>
              <input
                id="cartel-detect"
                type="range"
                min={0.2}
                max={1.0}
                step={0.05}
                value={detectionProb}
                onChange={(e) => {
                  setActivePresetId('custom');
                  setDetectionProb(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-amber-600"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>20% Secret Rebates</span>
                <span>100% Instant Detection</span>
              </div>
            </div>

            {/* Model-Specific Controls: Cartel Size N & Punishment Regime */}
            {sourceMode === 'model' ? (
              <>
                <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="cartel-firms" className="font-semibold text-slate-800">
                      Number of Cartel Members (N)
                    </label>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      {numFirms} firms
                    </span>
                  </div>
                  <input
                    id="cartel-firms"
                    type="range"
                    min={2}
                    max={8}
                    step={1}
                    value={numFirms}
                    onChange={(e) => {
                      setActivePresetId('custom');
                      setNumFirms(Number(e.target.value));
                    }}
                    className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>2 (Duopoly)</span>
                    <span>5</span>
                    <span>8 (Crowded)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-800">
                    Grim Trigger Punishment Regime (Π_punish)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePresetId('custom');
                        setPunishmentRegime('cournot');
                      }}
                      className={`rounded-lg border px-2 py-2 font-semibold cursor-pointer transition-colors ${
                        punishmentRegime === 'cournot'
                          ? 'border-purple-600 bg-purple-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Cournot-Nash
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePresetId('custom');
                        setPunishmentRegime('bertrand');
                      }}
                      className={`rounded-lg border px-2 py-2 font-semibold cursor-pointer transition-colors ${
                        punishmentRegime === 'bertrand'
                          ? 'border-purple-600 bg-purple-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Bertrand War
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePresetId('custom');
                        setPunishmentRegime('aggressive_flood');
                      }}
                      className={`rounded-lg border px-2 py-2 font-semibold cursor-pointer transition-colors ${
                        punishmentRegime === 'aggressive_flood'
                          ? 'border-purple-600 bg-purple-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Quota Flood
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Custom Payoff Matrix Inputs */
              <div className="space-y-3 pt-2 border-t border-slate-200/80">
                <span className="block text-xs font-semibold text-slate-800">
                  Enter Symmetric 2×2 Payoffs ($ per period):
                </span>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-emerald-800 block">
                      Collude Profit (Π_c)
                    </span>
                    <input
                      type="number"
                      value={customCollude}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setCustomCollude(Number(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-amber-800 block">
                      Cheat Windfall (Π_cheat)
                    </span>
                    <input
                      type="number"
                      value={customCheat}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setCustomCheat(Number(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-rose-800 block">
                      Sucker Payoff (Π_sucker)
                    </span>
                    <input
                      type="number"
                      value={customSucker}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setCustomSucker(Number(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-purple-800 block">
                      Punishment Nash (Π_punish)
                    </span>
                    <input
                      type="number"
                      value={customPunish}
                      onChange={(e) => {
                        setActivePresetId('custom');
                        setCustomPunish(Number(e.target.value));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900"
                    />
                  </label>
                </div>

                {!stability.isTruePrisonersDilemma && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <span>
                      Classic Prisoner&apos;s Dilemma ordering requires{' '}
                      <code className="font-mono">Π_cheat &gt; Π_c &gt; Π_punish &gt; Π_sucker</code>.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step-by-Step Grim Trigger Algebraic Derivation */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-indigo-600" />
                <span>2. Step-by-Step Grim Trigger Calculation</span>
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono tabular-nums text-[11px] space-y-1.5 text-slate-800">
              <div>
                <span className="text-slate-500">1) Cheating Gain = </span>
                Π_cheat − Π_c = {stability.piCheat} − {stability.piC} ={' '}
                <strong className="text-amber-700">${stability.cheatingGain}</strong>
              </div>
              <div>
                <span className="text-slate-500">2) Period Penalty = </span>
                Π_c − Π_punish = {stability.piC} − {stability.piPunish} ={' '}
                <strong className="text-rose-700">${stability.punishmentDrop}</strong>
              </div>
              <div>
                <span className="text-slate-500">3) Incentive Condition: </span>
                PV(Collude) ≥ PV(Cheat)
              </div>
              <div className="pt-1 border-t border-slate-200 text-indigo-950">
                {detectionProb === 1 ? (
                  <>
                    δ* = ({stability.cheatingGain}) / ({stability.piCheat} − {stability.piPunish}) ={' '}
                    <strong>
                      {stability.deltaStar !== null && stability.deltaStar <= 1
                        ? stability.deltaStar.toFixed(3)
                        : '> 1 (Unstable)'}
                    </strong>
                  </>
                ) : (
                  <>
                    δ* = ({stability.cheatingGain}) / [{stability.cheatingGain} +{' '}
                    {detectionProb.toFixed(2)}×({stability.punishmentDrop})] ={' '}
                    <strong>
                      {stability.deltaStar !== null && stability.deltaStar <= 1
                        ? stability.deltaStar.toFixed(3)
                        : '> 1 (Unstable)'}
                    </strong>
                  </>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              {stability.isStable
                ? `Because δ (${discountFactor.toFixed(
                    2
                  )}) meets or exceeds δ* (${stability.deltaStar?.toFixed(
                    3
                  )}), losing $${stability.punishmentDrop}/period forever outweighs a one-time +$${
                    stability.cheatingGain
                  } gain.`
                : `Because δ (${discountFactor.toFixed(2)}) falls below δ* (${
                    stability.deltaStar !== null && stability.deltaStar <= 1
                      ? stability.deltaStar.toFixed(3)
                      : '> 1.00'
                  }), short-term cheating profits outweigh future trigger losses and the cartel unravels.`}
            </p>
          </div>

          {/* Interactive Student Quick-Check */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5 text-xs">
            <span className="font-bold text-indigo-950 block">
              3. Quick Self-Check (Test Your Calculation)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-600 block">Your calculated δ*:</span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 0.55"
                  value={guessDelta}
                  onChange={(e) => setGuessDelta(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-xs"
                />
              </label>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-600 block">
                  At δ = {discountFactor.toFixed(2)}, cartel is:
                </span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setGuessVerdict('stable')}
                    className={`rounded-lg border py-1.5 font-semibold cursor-pointer ${
                      guessVerdict === 'stable'
                        ? 'border-emerald-700 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Stable
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuessVerdict('collapse')}
                    className={`rounded-lg border py-1.5 font-semibold cursor-pointer ${
                      guessVerdict === 'collapse'
                        ? 'border-rose-700 bg-rose-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Collapses
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleVerifyPractice}
              className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Verify δ* &amp; Stability Answer
            </button>

            {checkFeedback && (
              <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-800 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
                <span>{checkFeedback}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
