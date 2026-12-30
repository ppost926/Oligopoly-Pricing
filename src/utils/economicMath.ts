import {
  SimulationParams,
  FirmMetrics,
  MarketMetrics,
  GameTheoryEquilibrium,
  PayoffMatrixCell,
} from '../types/economics';

export const DEFAULT_PARAMS: SimulationParams = {
  wageRate: 22, // $/hr
  materialCost: 14, // $/unit
  energyCost: 4, // $/unit
  techEfficiency: 1.0, // A multiplier
  perUnitTax: 0,
  perUnitSubsidy: 0,
  lumpSumTax: 0,
  expectedFuturePriceDelta: 0,
  inventoryHoldProp: 0,
  numCompetitors: 2, // Oligopoly: Duopoly by default (2 dominant firms)
  otherGoodPrice: 100, // $/unit for alternative good (substitute in production)
  otherGoodBasePrice: 100,
  marketDemandIntercept: 180, // P_max
  marketDemandSlope: 0.85, // b in P = 180 - 0.85*Q (Oligopoly market slope)
  fixedCost: 450, // FC
  linearCostCoeff: 34, // Base variable cost floor
  quadraticCostCoeff: 0.72, // Specialization cost reduction
  cubicCostCoeff: 0.016, // Capacity squeeze diminishing returns
  rivalOutput: 26, // Expected rival output in duopoly
  rivalPrice: 90, // Rival price in Bertrand
  oligopolyModel: 'cournot',
};

/**
 * Calculates capacity share allocated to this product based on alternative good prices
 */
export function getProductionCapacityShare(params: SimulationParams): number {
  const basePrice = Math.max(10, params.otherGoodBasePrice || 100);
  const currentPrice = params.otherGoodPrice ?? basePrice;
  const priceRatio = (currentPrice - basePrice) / basePrice;
  const capacityShare = 1.0 - 0.45 * priceRatio;
  return Math.max(0.3, Math.min(1.6, capacityShare));
}

/**
 * Seller expectations spot-supply multiplier:
 * - Positive future price expectations cause withholding today (multiplier < 1, shifts spot supply left)
 * - Negative future price expectations accelerate spot sales today (multiplier > 1, shifts spot supply right)
 */
export function getSpotSupplyMultiplier(params: SimulationParams): number {
  const delta = params.expectedFuturePriceDelta ?? 0;
  const holdProp = Math.max(0, Math.min(0.45, params.inventoryHoldProp ?? 0));
  if (delta > 0 && holdProp > 0) {
    return Math.max(0.55, 1 - holdProp);
  }
  if (delta < 0) {
    return 1 + Math.min(0.35, (Math.abs(delta) / 100) * 0.7);
  }
  return 1.0;
}

/**
 * Effective factor cost shifter (c1 linear parameter)
 * Affected by wages, materials, energy, tech efficiency, and taxes/subsidies
 */
export function getLinearCostCoeff(params: SimulationParams): number {
  const A = Math.max(0.2, params.techEfficiency);
  const labor = (params.wageRate * 0.4) / A;
  const materials = params.materialCost / A;
  const energy = params.energyCost;
  const netTaxSubsidy = params.perUnitTax - params.perUnitSubsidy;
  return Math.max(15, labor + materials + energy + netTaxSubsidy);
}

/**
 * Calculates U-shaped Marginal Cost: MC(q) = c1 - 2*c2*q + 3*c3*q^2
 */
export function getMarginalCost(q: number, params: SimulationParams): number {
  if (q <= 0) return getLinearCostCoeff(params);
  const c1 = getLinearCostCoeff(params);
  const capShare = getProductionCapacityShare(params);
  const A = Math.max(0.2, params.techEfficiency) * capShare;

  const c2 = params.quadraticCostCoeff;
  const c3 = params.cubicCostCoeff / A;

  const mc = c1 - 2 * c2 * q + 3 * c3 * Math.pow(q, 2);
  return Math.max(5, mc);
}

/**
 * Calculates U-shaped Average Variable Cost: AVC(q) = c1 - c2*q + c3*q^2
 */
export function getAverageVariableCost(q: number, params: SimulationParams): number {
  const c1 = getLinearCostCoeff(params);
  if (q <= 0) return c1;
  const capShare = getProductionCapacityShare(params);
  const A = Math.max(0.2, params.techEfficiency) * capShare;
  const c2 = params.quadraticCostCoeff;
  const c3 = params.cubicCostCoeff / A;

  return Math.max(5, c1 - c2 * q + c3 * Math.pow(q, 2));
}

/**
 * Calculates U-shaped Total Cost: TC(q) = FC + c1*q - c2*q^2 + c3*q^3
 */
export function getTotalCost(q: number, params: SimulationParams): number {
  const fixedCostTotal = params.fixedCost + params.lumpSumTax;
  if (q <= 0) return fixedCostTotal;
  const c1 = getLinearCostCoeff(params);
  const capShare = getProductionCapacityShare(params);
  const A = Math.max(0.2, params.techEfficiency) * capShare;
  const c2 = params.quadraticCostCoeff;
  const c3 = params.cubicCostCoeff / A;

  const variableCost = c1 * q - c2 * Math.pow(q, 2) + c3 * Math.pow(q, 3);
  return fixedCostTotal + Math.max(0, variableCost);
}

/**
 * Calculates U-shaped Average Total Cost: ATC(q) = FC/q + AVC(q)
 */
export function getAverageTotalCost(q: number, params: SimulationParams): number {
  if (q <= 0) return Infinity;
  const tc = getTotalCost(q, params);
  return tc / q;
}

/**
 * Computes exact minimum AVC and minimum ATC for the current cost structure
 */
export function getMinCostThresholds(params: SimulationParams): {
  minAVC: number;
  minATC: number;
} {
  const capShare = getProductionCapacityShare(params);
  const A = Math.max(0.2, params.techEfficiency) * capShare;
  const c2 = params.quadraticCostCoeff;
  const c3 = params.cubicCostCoeff / A;

  const qMinAVC = Math.max(1, c2 / (2 * Math.max(1e-6, c3)));
  const minAVC = getAverageVariableCost(qMinAVC, params);

  let minATC = Infinity;
  for (let q = 2; q <= 85; q += 0.5) {
    const atc = getAverageTotalCost(q, params);
    if (atc < minATC) {
      minATC = atc;
    }
  }

  return { minAVC, minATC };
}

/**
 * Computes quantity supplied at a given market price P along the firm's upward-sloping
 * short-run supply curve (MC above min AVC, adjusted for spot expectations multiplier).
 */
export function getSupplyQuantityAtPrice(
  price: number,
  params: SimulationParams,
  scope: 'firm' | 'market' = 'firm'
): number {
  const spotMult = getSpotSupplyMultiplier(params);
  const { minAVC } = getMinCostThresholds(params);
  const shutdownPrice = minAVC / spotMult;

  if (price < shutdownPrice) {
    return 0;
  }

  const capShare = getProductionCapacityShare(params);
  const A = Math.max(0.2, params.techEfficiency) * capShare;
  const c2 = params.quadraticCostCoeff;
  const c3 = params.cubicCostCoeff / A;
  const qShut = Math.max(1, c2 / (2 * Math.max(1e-6, c3)));

  let low = qShut;
  let high = 160;
  for (let i = 0; i < 36; i++) {
    const mid = 0.5 * (low + high);
    const mcPrice = getMarginalCost(mid, params) / spotMult;
    if (mcPrice < price) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const firmQ = 0.5 * (low + high) * spotMult;
  const N = scope === 'market' ? Math.max(1, Math.round(params.numCompetitors || 1)) : 1;
  return Number((firmQ * N).toFixed(2));
}

export interface PesCalculationResult {
  pes: number | null;
  isInfinite: boolean;
  pctChangeQ: number | null;
  pctChangeP: number | null;
  deltaQ: number;
  deltaP: number;
  avgQ: number;
  avgP: number;
  classification:
    | 'Perfectly Inelastic'
    | 'Inelastic'
    | 'Unit Elastic'
    | 'Elastic'
    | 'Perfectly Elastic'
    | 'Shutdown / Undefined';
}

/**
 * Calculates Midpoint (Arc) Price Elasticity of Supply between (P1, Q1) and (P2, Q2).
 */
export function calculatePriceElasticityOfSupply(
  p1: number,
  q1: number,
  p2: number,
  q2: number
): PesCalculationResult {
  const deltaQ = q2 - q1;
  const deltaP = p2 - p1;
  const avgQ = (q1 + q2) / 2;
  const avgP = (p1 + p2) / 2;

  if (avgQ <= 0 || avgP <= 0) {
    return {
      pes: null,
      isInfinite: false,
      pctChangeQ: null,
      pctChangeP: null,
      deltaQ,
      deltaP,
      avgQ,
      avgP,
      classification: 'Shutdown / Undefined',
    };
  }

  const pctChangeQ = (deltaQ / avgQ) * 100;
  const pctChangeP = (deltaP / avgP) * 100;

  if (Math.abs(deltaP) < 1e-9) {
    if (Math.abs(deltaQ) < 1e-9) {
      return {
        pes: null,
        isInfinite: false,
        pctChangeQ: 0,
        pctChangeP: 0,
        deltaQ,
        deltaP,
        avgQ,
        avgP,
        classification: 'Shutdown / Undefined',
      };
    }
    return {
      pes: Infinity,
      isInfinite: true,
      pctChangeQ,
      pctChangeP: 0,
      deltaQ,
      deltaP,
      avgQ,
      avgP,
      classification: 'Perfectly Elastic',
    };
  }

  const pes = pctChangeQ / pctChangeP;
  const absPes = Math.abs(pes);

  let classification: PesCalculationResult['classification'] = 'Unit Elastic';
  if (absPes < 1e-4) {
    classification = 'Perfectly Inelastic';
  } else if (absPes < 0.95) {
    classification = 'Inelastic';
  } else if (absPes <= 1.05) {
    classification = 'Unit Elastic';
  } else {
    classification = 'Elastic';
  }

  return {
    pes: Number(pes.toFixed(2)),
    isInfinite: false,
    pctChangeQ: Number(pctChangeQ.toFixed(2)),
    pctChangeP: Number(pctChangeP.toFixed(2)),
    deltaQ: Number(deltaQ.toFixed(2)),
    deltaP: Number(deltaP.toFixed(2)),
    avgQ: Number(avgQ.toFixed(2)),
    avgP: Number(avgP.toFixed(2)),
    classification,
  };
}

/**
 * In an Oligopoly, market price depends on TOTAL industry output: P(Q) = A - b*(q_firm + Q_rivals)
 */
export function getOligopolyMarketPrice(
  firmQ: number,
  rivalQ: number,
  params: SimulationParams
): number {
  const Pmax = params.marketDemandIntercept;
  const b = params.marketDemandSlope;
  const totalQ = firmQ + rivalQ;
  return Math.max(10, Pmax - b * totalQ);
}

/**
 * Best Response function in Cournot Oligopoly:
 * Given total rival output Q_rivals, finds firm's profit-maximizing spot output q1 where MR(q1 | Q_rivals) = MC(q1)
 */
export function calculateCournotBestResponse(rivalQ: number, params: SimulationParams): number {
  const Pmax = params.marketDemandIntercept;
  const b = params.marketDemandSlope;
  const spotMult = getSpotSupplyMultiplier(params);

  let bestQ = 0;
  let maxProfit = -Infinity;
  for (let q = 0; q <= 75; q += 0.5) {
    const price = Math.max(0, Pmax - b * (q + rivalQ));
    const tr = price * q;
    const effectiveProductionQ = q / spotMult;
    const tc = getTotalCost(effectiveProductionQ, params);
    const profit = tr - tc;
    if (profit > maxProfit) {
      maxProfit = profit;
      bestQ = q;
    }
  }
  return Number(bestQ.toFixed(1));
}

/**
 * Solves for all Game Theory Oligopoly Equilibria:
 * Cournot-Nash (supports N firms), Stackelberg, Bertrand, and Cartel/Collusion
 */
export function calculateGameTheoryEquilibria(params: SimulationParams): {
  cournot: GameTheoryEquilibrium;
  stackelberg: GameTheoryEquilibrium;
  bertrand: GameTheoryEquilibrium;
  cartel: GameTheoryEquilibrium;
} {
  const Pmax = params.marketDemandIntercept;
  const b = params.marketDemandSlope;
  const N = Math.max(1, Math.round(params.numCompetitors || 2));
  const spotMult = getSpotSupplyMultiplier(params);
  const { minAVC } = getMinCostThresholds(params);

  // 1. Cournot-Nash Equilibrium (Simultaneous Quantity Competition across N symmetric firms)
  let qCournot = 28;
  for (let iter = 0; iter < 40; iter++) {
    const rivalsQ = (N - 1) * qCournot;
    const br = calculateCournotBestResponse(rivalsQ, params);
    qCournot = 0.5 * qCournot + 0.5 * br;
  }
  qCournot = Number(qCournot.toFixed(1));
  const qCournot1 = qCournot;
  const qCournot2 = qCournot;
  const qCournotTot = N * qCournot;
  const pCournot = Math.max(10, Pmax - b * qCournotTot);
  const profCournot1 = pCournot * qCournot1 - getTotalCost(qCournot1 / spotMult, params);
  const profCournot2 = profCournot1;
  const csCournot = 0.5 * Math.max(0, Pmax - pCournot) * qCournotTot;

  // 2. Stackelberg Equilibrium (Sequential Quantity Competition: Leader vs N-1 Followers)
  let bestLeaderQ = 20;
  let maxLeaderProfit = -Infinity;
  let bestFollowerQ = 20;

  for (let qL = 5; qL <= 65; qL += 0.5) {
    // Solve symmetric follower best response to leader + other followers
    let qF = 20;
    for (let iter = 0; iter < 15; iter++) {
      const otherFollowersQ = Math.max(0, N - 2) * qF;
      const brF = calculateCournotBestResponse(qL + otherFollowersQ, params);
      qF = 0.5 * qF + 0.5 * brF;
    }
    const totalFollowersQ = Math.max(1, N - 1) * qF;
    const price = Math.max(10, Pmax - b * (qL + totalFollowersQ));
    const profitL = price * qL - getTotalCost(qL / spotMult, params);
    if (profitL > maxLeaderProfit) {
      maxLeaderProfit = profitL;
      bestLeaderQ = qL;
      bestFollowerQ = qF;
    }
  }
  const qStackTot = bestLeaderQ + Math.max(1, N - 1) * bestFollowerQ;
  const pStack = Math.max(10, Pmax - b * qStackTot);
  const profStackFollower = pStack * bestFollowerQ - getTotalCost(bestFollowerQ / spotMult, params);
  const csStack = 0.5 * Math.max(0, Pmax - pStack) * qStackTot;

  // 3. Bertrand Equilibrium (Simultaneous Price Competition)
  const pBertrand = Math.max(minAVC, Number((getMarginalCost(35 / spotMult, params) * 1.05).toFixed(2)));
  const qBertrandTot = Math.max(0, (Pmax - pBertrand) / b);
  const qBertrand1 = qBertrandTot / N;
  const qBertrand2 = qBertrandTot / N;
  const profBertrand1 = pBertrand * qBertrand1 - getTotalCost(qBertrand1 / spotMult, params);
  const profBertrand2 = profBertrand1;
  const csBertrand = 0.5 * Math.max(0, Pmax - pBertrand) * qBertrandTot;

  // 4. Cartel / Collusion (Joint Monopoly Profit Maximization)
  let bestCartelQ = 10;
  let maxCartelProfit = -Infinity;
  for (let qTot = 10; qTot <= 90; qTot += 0.5) {
    const price = Math.max(10, Pmax - b * qTot);
    const firmQ = qTot / N;
    const jointProfit = N * (price * firmQ - getTotalCost(firmQ / spotMult, params));
    if (jointProfit > maxCartelProfit) {
      maxCartelProfit = jointProfit;
      bestCartelQ = qTot;
    }
  }
  const pCartel = Math.max(10, Pmax - b * bestCartelQ);
  const qCartel1 = bestCartelQ / N;
  const qCartel2 = bestCartelQ / N;
  const profCartel1 = maxCartelProfit / N;
  const profCartel2 = maxCartelProfit / N;
  const csCartel = 0.5 * Math.max(0, Pmax - pCartel) * bestCartelQ;

  return {
    cournot: {
      model: 'cournot',
      name: 'Cournot-Nash Equilibrium',
      firm1Quantity: Number(qCournot1.toFixed(1)),
      firm2Quantity: Number(qCournot2.toFixed(1)),
      marketQuantity: Number(qCournotTot.toFixed(1)),
      marketPrice: Number(pCournot.toFixed(2)),
      firm1Profit: Number(profCournot1.toFixed(1)),
      firm2Profit: Number(profCournot2.toFixed(1)),
      consumerSurplus: Number(csCournot.toFixed(1)),
      deadweightLoss: Number(
        Math.max(0, 0.5 * (pCournot - pBertrand) * (qBertrandTot - qCournotTot)).toFixed(1)
      ),
      description:
        'Firms choose output simultaneously. Each firm produces where Marginal Revenue equals Marginal Cost, taking rival output as given.',
    },
    stackelberg: {
      model: 'stackelberg',
      name: 'Stackelberg Leader-Follower',
      firm1Quantity: Number(bestLeaderQ.toFixed(1)),
      firm2Quantity: Number(bestFollowerQ.toFixed(1)),
      marketQuantity: Number(qStackTot.toFixed(1)),
      marketPrice: Number(pStack.toFixed(2)),
      firm1Profit: Number(maxLeaderProfit.toFixed(1)),
      firm2Profit: Number(profStackFollower.toFixed(1)),
      consumerSurplus: Number(csStack.toFixed(1)),
      deadweightLoss: Number(
        Math.max(0, 0.5 * (pStack - pBertrand) * (qBertrandTot - qStackTot)).toFixed(1)
      ),
      description:
        'Leader moves first and commits to high output. Follower reacts via best-response function. Leader achieves First-Mover Advantage with higher profits.',
    },
    bertrand: {
      model: 'bertrand',
      name: 'Bertrand Price Competition',
      firm1Quantity: Number(qBertrand1.toFixed(1)),
      firm2Quantity: Number(qBertrand2.toFixed(1)),
      marketQuantity: Number(qBertrandTot.toFixed(1)),
      marketPrice: Number(pBertrand.toFixed(2)),
      firm1Profit: Number(profBertrand1.toFixed(1)),
      firm2Profit: Number(profBertrand2.toFixed(1)),
      consumerSurplus: Number(csBertrand.toFixed(1)),
      deadweightLoss: 0,
      description:
        'Firms compete on price. Aggressive undercutting drives price down near Marginal Cost ("Bertrand Paradox"), maximizing consumer welfare.',
    },
    cartel: {
      model: 'cartel',
      name: 'Collusive Cartel (Monopoly Restriction)',
      firm1Quantity: Number(qCartel1.toFixed(1)),
      firm2Quantity: Number(qCartel2.toFixed(1)),
      marketQuantity: Number(bestCartelQ.toFixed(1)),
      marketPrice: Number(pCartel.toFixed(2)),
      firm1Profit: Number(profCartel1.toFixed(1)),
      firm2Profit: Number(profCartel2.toFixed(1)),
      consumerSurplus: Number(csCartel.toFixed(1)),
      deadweightLoss: Number(
        Math.max(0, 0.5 * (pCartel - pBertrand) * (qBertrandTot - bestCartelQ)).toFixed(1)
      ),
      description:
        'Firms illegally or tacitly collude to restrict market output to the joint-monopoly level, achieving maximum profits but creating huge deadweight loss.',
    },
  };
}

/**
 * Generates the 2x2 Prisoner's Dilemma Payoff Matrix for Oligopolistic Price Collusion vs Cheating
 */
export function generatePriceGamePayoffMatrix(params: SimulationParams): PayoffMatrixCell[] {
  const equilibria = calculateGameTheoryEquilibria(params);
  const cartelProfit = Math.round(equilibria.cartel.firm1Profit);
  const cournotProfit = Math.round(equilibria.cournot.firm1Profit);

  const cheatWindfall = Math.round(cartelProfit * 1.38);
  const suckerPayoff = Math.round(cournotProfit * 0.45);

  return [
    {
      firm1Action: 'high_price',
      firm2Action: 'high_price',
      firm1Payoff: cartelProfit,
      firm2Payoff: cartelProfit,
      isNash: false,
      label: 'Collusion (Cartel Agreement)',
    },
    {
      firm1Action: 'high_price',
      firm2Action: 'low_price',
      firm1Payoff: suckerPayoff,
      firm2Payoff: cheatWindfall,
      isNash: false,
      label: 'Firm 1 Exploited / Firm 2 Cheats',
    },
    {
      firm1Action: 'low_price',
      firm2Action: 'high_price',
      firm1Payoff: cheatWindfall,
      firm2Payoff: suckerPayoff,
      isNash: false,
      label: 'Firm 1 Cheats / Firm 2 Exploited',
    },
    {
      firm1Action: 'low_price',
      firm2Action: 'low_price',
      firm1Payoff: cournotProfit,
      firm2Payoff: cournotProfit,
      isNash: true,
      label: 'Nash Equilibrium (Mutual Price Competition)',
    },
  ];
}

/**
 * Solves aggregate market metrics under Oligopoly
 */
export function calculateMarketEquilibrium(params: SimulationParams): MarketMetrics {
  const equilibria = calculateGameTheoryEquilibria(params);
  const activeEq =
    params.oligopolyModel === 'stackelberg'
      ? equilibria.stackelberg
      : params.oligopolyModel === 'bertrand'
      ? equilibria.bertrand
      : params.oligopolyModel === 'cartel'
      ? equilibria.cartel
      : equilibria.cournot;

  return {
    equilibriumPrice: activeEq.marketPrice,
    equilibriumMarketQuantity: activeEq.marketQuantity,
    firmEquilibriumQuantity: activeEq.firm1Quantity,
    consumerSurplus: activeEq.consumerSurplus,
    totalMarketSupply: activeEq.marketQuantity,
  };
}

/**
 * Returns total rival output at the active oligopoly equilibrium so firm residual demand,
 * marginal revenue, and optimal output remain mathematically consistent across all components.
 */
export function getEffectiveRivalOutput(params: SimulationParams): number {
  const market = calculateMarketEquilibrium(params);
  return Math.max(0, Number((market.equilibriumMarketQuantity - market.firmEquilibriumQuantity).toFixed(1)));
}

/**
 * Calculates Oligopoly Firm Metrics (given firm's output q and equilibrium rival output)
 */
export function calculateFirmMetrics(
  q: number,
  params: SimulationParams,
  _marketPriceOverride?: number
): FirmMetrics {
  const effectiveRivalQ = getEffectiveRivalOutput(params);
  const spotMult = getSpotSupplyMultiplier(params);
  const P = getOligopolyMarketPrice(q, effectiveRivalQ, params);

  const effectiveProdQ = q / spotMult;
  const tc = getTotalCost(effectiveProdQ, params);
  const mc = getMarginalCost(effectiveProdQ, params) / spotMult;
  const avc = getAverageVariableCost(effectiveProdQ, params) / spotMult;
  const atc = q > 0 ? tc / q : Infinity;
  const fc = params.fixedCost + params.lumpSumTax;
  const vc = Math.max(0, tc - fc);

  const totalRevenue = P * q;
  const profit = totalRevenue - tc;

  // Best response output qOptimal given equilibrium rival output
  const qOptimal = calculateCournotBestResponse(effectiveRivalQ, params);
  const optPrice = getOligopolyMarketPrice(qOptimal, effectiveRivalQ, params);
  const optimalProfit = Number(
    (optPrice * qOptimal - getTotalCost(qOptimal / spotMult, params)).toFixed(1)
  );

  // Accurate U-shaped min AVC & min ATC thresholds
  const { minAVC, minATC } = getMinCostThresholds(params);

  const isShutDownRecommended = P < minAVC;
  const isOperatingAtLoss = P >= minAVC && P < minATC;
  const isEconomicProfit = P > minATC;

  return {
    q: Number(q.toFixed(1)),
    qOptimal,
    marketPrice: Number(P.toFixed(2)),
    totalRevenue: Number(totalRevenue.toFixed(1)),
    fixedCostTotal: Number(fc.toFixed(1)),
    variableCostTotal: Number(vc.toFixed(1)),
    totalCost: Number(tc.toFixed(1)),
    marginalCost: Number(mc.toFixed(2)),
    averageVariableCost: Number(avc.toFixed(2)),
    averageTotalCost: Number(atc.toFixed(2)),
    profit: Number(profit.toFixed(1)),
    optimalProfit,
    isShutDownRecommended,
    isOperatingAtLoss,
    isEconomicProfit,
  };
}

/**
 * Generates discrete U-shaped curve points for SVG graphing of MC, ATC, AVC, and MR
 */
export function generateFirmCurvePoints(
  params: SimulationParams,
  _marketPrice: number,
  maxQ = 75,
  step = 1.5,
  rivalQOverride?: number
) {
  const points: {
    q: number;
    mc: number;
    atc: number;
    avc: number;
    mr: number;
  }[] = [];

  const Pmax = params.marketDemandIntercept;
  const b = params.marketDemandSlope;
  const rivalQ = rivalQOverride ?? getEffectiveRivalOutput(params);
  const spotMult = getSpotSupplyMultiplier(params);

  for (let q = 1; q <= maxQ; q += step) {
    const effQ = q / spotMult;
    const mc = getMarginalCost(effQ, params) / spotMult;
    const avc = getAverageVariableCost(effQ, params) / spotMult;
    const atc = getTotalCost(effQ, params) / q;
    const residualMR = Math.max(0, Pmax - b * rivalQ - 2 * b * q);

    points.push({
      q,
      mc: Number(mc.toFixed(2)),
      atc: Number(atc.toFixed(2)),
      avc: Number(avc.toFixed(2)),
      mr: Number(residualMR.toFixed(2)),
    });
  }

  return points;
}

/**
 * Generates points for Market Graph
 */
export function generateMarketCurvePoints(
  params: SimulationParams,
  baselineParams?: SimulationParams,
  maxQ = 160,
  step = 3
) {
  const points: {
    q: number;
    demand: number;
    supply: number;
    baselineSupply?: number;
  }[] = [];

  const Pmax = params.marketDemandIntercept;
  const b = params.marketDemandSlope;
  const spotMult = getSpotSupplyMultiplier(params);

  for (let q = 0; q <= maxQ; q += step) {
    const demand = Math.max(0, Pmax - b * q);
    const firmQ = q / (Math.max(1, params.numCompetitors) * spotMult);
    const supply = getMarginalCost(firmQ, params) / spotMult;

    const item: (typeof points)[0] = {
      q,
      demand: Number(demand.toFixed(2)),
      supply: Number(supply.toFixed(2)),
    };

    if (baselineParams) {
      const bSpotMult = getSpotSupplyMultiplier(baselineParams);
      const bFirmQ = q / (Math.max(1, baselineParams.numCompetitors) * bSpotMult);
      item.baselineSupply = Number((getMarginalCost(bFirmQ, baselineParams) / bSpotMult).toFixed(2));
    }
    points.push(item);
  }

  return points;
}
