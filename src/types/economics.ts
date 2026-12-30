export type SupplyDeterminant =
  | 'resource_costs'
  | 'technology'
  | 'taxes_subsidies'
  | 'expectations'
  | 'competitors'
  | 'price_of_other_goods';

export interface DeterminantInfo {
  id: SupplyDeterminant;
  name: string;
  shortName: string;
  definition: string;
  firmImpact: string;
  marketImpact: string;
  curveShiftDirection: 'left' | 'right' | 'both';
  icon: string;
}

export type OligopolyModel = 'cournot' | 'bertrand' | 'stackelberg' | 'cartel' | 'payoff_matrix';

export interface GameTheoryEquilibrium {
  model: OligopolyModel;
  name: string;
  firm1Quantity: number;
  firm2Quantity: number;
  marketQuantity: number;
  marketPrice: number;
  firm1Profit: number;
  firm2Profit: number;
  consumerSurplus: number;
  deadweightLoss: number;
  description: string;
}

export interface PayoffMatrixCell {
  firm1Action: 'high_price' | 'low_price';
  firm2Action: 'high_price' | 'low_price';
  firm1Payoff: number;
  firm2Payoff: number;
  isNash: boolean;
  label: string;
}

export interface SimulationParams {
  // 1. Resource Costs (input prices)
  wageRate: number; // $ / hr (default ~22)
  materialCost: number; // $ / unit (default ~14)
  energyCost: number; // $ / unit (default ~4)
  
  // 2. Changes in Technology
  techEfficiency: number; // A multiplier: 0.5 to 2.2 (default 1.0)
  
  // 3. Taxes and Subsidies
  perUnitTax: number; // $ / unit (default 0)
  perUnitSubsidy: number; // $ / unit (default 0)
  lumpSumTax: number; // $ fixed cost (default 0)
  
  // 4. Seller Expectations
  expectedFuturePriceDelta: number; // % change expected next period (-50% to +50%)
  inventoryHoldProp: number; // proportion of current capacity withheld for future (0 to 0.4)
  
  // 5. Number of Competitors (Oligopoly: 2 to 6 dominant firms)
  numCompetitors: number; // total dominant firms in industry (default 2 for duopoly, up to 6)

  // 6. Price of Other Goods (Substitutes in Production)
  otherGoodPrice: number; // Price of alternative good company can produce with same plant (default 100)
  otherGoodBasePrice: number; // Baseline reference price of alternative good (default 100)

  // Market Demand parameters (P = A - b*Q)
  marketDemandIntercept: number; // Max willingness to pay (e.g., 180)
  marketDemandSlope: number; // Slope b in P = A - b*Q (e.g., 0.12)
  
  // U-Shaped Cost Curve Parameters (TC = FC + c1*q - c2*q^2 + c3*q^3)
  fixedCost: number; // FC overhead (default 450)
  linearCostCoeff: number; // c1 (base linear marginal cost parameter)
  quadraticCostCoeff: number; // c2 (diminishing cost benefit from specialization)
  cubicCostCoeff: number; // c3 (diminishing returns capacity squeeze)

  // Oligopoly Rival Strategy Parameters
  rivalOutput: number; // Strategic output chosen by rival firm(s)
  rivalPrice: number; // Strategic price chosen by rival firm(s) in Bertrand competition
  oligopolyModel: OligopolyModel;
}

export interface ResourcePeriod {
  quarter: string;
  title: string;
  description: string;
  eventHint: string;
  wageRate: number;
  materialCost: number;
  energyCost: number;
  otherGoodPrice?: number;
}

export interface PolicyScenario {
  id: string;
  title: string;
  policyType: 'per_unit_tax' | 'lump_sum_tax' | 'subsidy' | 'mixed';
  headline: string;
  description: string;
  economicIntuition: string;
  perUnitTax: number;
  perUnitSubsidy: number;
  lumpSumTax: number;
  targetPriceOverride?: number;
}

export interface FirmMetrics {
  q: number; // chosen output
  qOptimal: number; // profit-maximizing output
  marketPrice: number; // equilibrium or prevailing price
  totalRevenue: number;
  fixedCostTotal: number;
  variableCostTotal: number;
  totalCost: number;
  marginalCost: number;
  averageVariableCost: number;
  averageTotalCost: number;
  profit: number;
  optimalProfit: number;
  isShutDownRecommended: boolean; // if P < min(AVC)
  isOperatingAtLoss: boolean; // if min(AVC) <= P < min(ATC)
  isEconomicProfit: boolean; // if P > min(ATC)
}

export interface MarketMetrics {
  equilibriumPrice: number;
  equilibriumMarketQuantity: number;
  firmEquilibriumQuantity: number;
  consumerSurplus: number;
  totalMarketSupply: number;
}

export interface ScenarioStep {
  id: number;
  title: string;
  subtitle: string;
  determinant: SupplyDeterminant;
  quarter: string;
  narrative: string;
  economicBrief: string;
  initialParams: SimulationParams;
  targetParams: SimulationParams;
  changeDescription: string;
  challengeQuestion: {
    question: string;
    options: {
      text: string;
      correct: boolean;
      explanation: string;
    }[];
  };
  learningOutcomes: string[];
}

export interface QuizQuestion {
  id: string;
  scenario: string;
  headline: string;
  determinant: SupplyDeterminant | 'price_change';
  shiftDirection: 'shifts_left' | 'shifts_right' | 'movement_along';
  mcDirection: 'shifts_up' | 'shifts_down' | 'unchanged';
  outputEffect: 'decreases' | 'increases' | 'ambiguous';
  explanation: string;
}
