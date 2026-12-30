import { SupplyDeterminant, SimulationParams } from '../types/economics';
import { DEFAULT_PARAMS } from '../utils/economicMath';

export type ShiftDirection = 'up' | 'down' | 'none';
export type SupplyCurveShift = 'left' | 'right' | 'none';
export type OutputEffect = 'increase' | 'decrease' | 'unchanged';

export interface AssessmentScenario {
  id: string;
  determinant: SupplyDeterminant;
  determinantName: string;
  industry: string;
  companyName?: string;
  productName?: string;
  company?: string;
  product?: string;
  headline: string;
  narrative: string;
  shockDescription: string;
  
  // Ground truth
  correctMcShift: ShiftDirection;
  correctAvcShift: ShiftDirection;
  correctAtcShift: ShiftDirection;
  correctSupplyShift: SupplyCurveShift;
  correctOutputEffect: OutputEffect;
  
  explanation: {
    mcReason: string;
    avcReason: string;
    atcReason: string;
    supplyReason: string;
    mathBreakdown: string;
    keyTakeaway: string;
  };
  
  baselineParams: SimulationParams;
  shockedParams: SimulationParams;
}

// Procedural Scenario Generators across all 6 determinants
const SCENARIO_TEMPLATES = [
  // Determinant 1: Resource Costs (Input Prices)
  {
    determinant: 'resource_costs' as SupplyDeterminant,
    determinantName: 'Resource Costs (Input Prices)',
    industry: 'Automotive & Clean Tech',
    company: 'Apex Battery Systems',
    product: 'Lithium-ion Traction Cells',
    type: 'raw_material_hike',
    generate: (): AssessmentScenario => {
      const hikePct = Math.floor(Math.random() * 30) + 30; // 30-60%
      const base = { ...DEFAULT_PARAMS };
      const shocked = {
        ...base,
        materialCost: Number((base.materialCost * (1 + hikePct / 100)).toFixed(1)),
      };
      return {
        id: `rc-mat-${Date.now()}-${Math.random()}`,
        determinant: 'resource_costs',
        determinantName: 'Resource Costs (Input Prices)',
        industry: 'Automotive & Clean Tech',
        company: 'Apex Battery Systems',
        product: 'Lithium-ion Traction Cells',
        headline: `Global Lithium Supply Bottleneck: Raw Material Costs Surge ${hikePct}%`,
        narrative: `Due to political instability and strict export quotas in major salt flat mining regions, the spot price of battery-grade lithium carbonate has surged by ${hikePct}%. Lithium is an essential variable input required in every battery pack manufactured on the assembly line.`,
        shockDescription: `Direct material input prices increase from $${base.materialCost} to $${shocked.materialCost} per unit.`,
        correctMcShift: 'up',
        correctAvcShift: 'up',
        correctAtcShift: 'up',
        correctSupplyShift: 'left',
        correctOutputEffect: 'decrease',
        explanation: {
          mcReason: 'Raw materials are a variable input. Producing an additional battery now costs more in materials, directly increasing the derivative of total variable cost (dTVC/dq = MC). MC shifts UPWARD.',
          avcReason: 'Total variable costs rise at all positive output quantities while output remains the same, shifting AVC = TVC/q UPWARD.',
          atcReason: 'Since ATC = AFC + AVC and AVC increased while fixed costs are unchanged, ATC shifts UPWARD.',
          supplyReason: 'Because the firm\'s short-run individual supply curve is its MC curve above min(AVC), an upward shift in MC is identical to a LEFTWARD decrease in supply.',
          mathBreakdown: `MC_new(q) = MC_old(q) + Δ(material). At the prevailing market price, MR = MC occurs at a lower quantity q₁* < q₀*.`,
          keyTakeaway: 'An increase in variable resource costs shifts MC, AVC, and ATC all upward, decreasing optimal firm output.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },
  {
    determinant: 'resource_costs' as SupplyDeterminant,
    determinantName: 'Resource Costs (Input Prices)',
    industry: 'Advanced Manufacturing',
    company: 'Vanguard Precision Robotics',
    product: 'Industrial Servo Motors',
    type: 'wage_drop_energy_drop',
    generate: (): AssessmentScenario => {
      const dropPct = Math.floor(Math.random() * 20) + 25; // 25-45%
      const base = { ...DEFAULT_PARAMS, wageRate: 26, energyCost: 6 };
      const shocked = {
        ...base,
        wageRate: 18,
        energyCost: Number((base.energyCost * (1 - dropPct / 100)).toFixed(1)),
      };
      return {
        id: `rc-energy-${Date.now()}-${Math.random()}`,
        determinant: 'resource_costs',
        determinantName: 'Resource Costs (Input Prices)',
        industry: 'Advanced Manufacturing',
        company: 'Vanguard Precision Robotics',
        product: 'Industrial Servo Motors',
        headline: `Renewable Energy Microgrid Operational: Utility Power & Assembly Costs Fall ${dropPct}%`,
        narrative: `The firm completes installation of a geothermal and solar microgrid combined with favorable new industrial power rates, slashing factory energy operating costs by ${dropPct}% and reducing factory floor labor costs.`,
        shockDescription: `Electricity operating costs drop from $${base.energyCost} to $${shocked.energyCost}/unit, and assembly labor rates decrease.`,
        correctMcShift: 'down',
        correctAvcShift: 'down',
        correctAtcShift: 'down',
        correctSupplyShift: 'right',
        correctOutputEffect: 'increase',
        explanation: {
          mcReason: 'Energy and labor are variable inputs. Generating an incremental unit requires less expenditure on electricity and labor, shifting MC DOWNWARD.',
          avcReason: 'Variable expenses per unit produced drop across all production runs, shifting AVC DOWNWARD.',
          atcReason: 'With variable costs lower and fixed equipment unchanged, ATC = TC/q shifts DOWNWARD.',
          supplyReason: 'Lower marginal cost means the firm can profitably supply more units at any given market price, shifting supply RIGHTWARD.',
          mathBreakdown: `MC decreases: at the prevailing market price P, P = MC intersects at a higher optimal quantity q₁* > q₀*.`,
          keyTakeaway: 'A reduction in variable resource costs shifts MC, AVC, and ATC downward, increasing optimal firm supply.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },

  // Determinant 2: Changes in Technology
  {
    determinant: 'technology' as SupplyDeterminant,
    determinantName: 'Changes in Technology',
    industry: 'Semiconductor Fabrication',
    company: 'SilicoTech Microdevices',
    product: 'Photonic Logic Wafers',
    type: 'tech_breakthrough',
    generate: (): AssessmentScenario => {
      const base = { ...DEFAULT_PARAMS, techEfficiency: 1.0 };
      const shocked = { ...base, techEfficiency: 1.7 };
      return {
        id: `tech-advance-${Date.now()}-${Math.random()}`,
        determinant: 'technology',
        determinantName: 'Changes in Technology',
        industry: 'Semiconductor Fabrication',
        company: 'SilicoTech Microdevices',
        product: 'Photonic Logic Wafers',
        headline: 'Breakthrough EUV Lithography Process Boosts Wafer Yields by 70%',
        narrative: 'SilicoTech engineers successfully integrate an extreme ultraviolet (EUV) multi-patterning innovation. The new process cuts chip defect rates by more than half, enabling each labor hour and machine cycle to yield 70% more functional microchips.',
        shockDescription: 'Total factor productivity / technology efficiency coefficient (A) jumps from 1.0 to 1.7.',
        correctMcShift: 'down',
        correctAvcShift: 'down',
        correctAtcShift: 'down',
        correctSupplyShift: 'right',
        correctOutputEffect: 'increase',
        explanation: {
          mcReason: 'Technological improvement increases the marginal product of labor and capital (MP_L and MP_K). Because MC = w / MP_L, an increase in productivity shifts MC DOWNWARD.',
          avcReason: 'Fewer input resources are required to produce each unit of output, shifting AVC DOWNWARD.',
          atcReason: 'Both total variable cost and total cost per unit decline, shifting ATC DOWNWARD.',
          supplyReason: 'The firm is willing and able to produce a greater quantity at every price point, shifting its supply curve RIGHTWARD.',
          mathBreakdown: `Production function Q = A · f(K, L). When A increases from 1.0 to 1.7, MC(q) = c₁(A) - 2c₂q + 3(c₃/A)q² shifts downward and flattens.`,
          keyTakeaway: 'Positive technological progress enhances input efficiency, driving MC, AVC, and ATC downward and expanding supply.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },

  // Determinant 3: Taxes and Subsidies (Crucial Per-Unit vs Lump-Sum distinction!)
  {
    determinant: 'taxes_subsidies' as SupplyDeterminant,
    determinantName: 'Taxes & Subsidies',
    industry: 'Environmental & Chemicals',
    company: 'EcoPolymer Industries',
    product: 'Bio-Degradable Solvents',
    type: 'per_unit_tax',
    generate: (): AssessmentScenario => {
      const taxAmt = Math.floor(Math.random() * 8) + 10; // $10-$17 / unit
      const base = { ...DEFAULT_PARAMS, perUnitTax: 0 };
      const shocked = { ...base, perUnitTax: taxAmt };
      return {
        id: `tax-unit-${Date.now()}-${Math.random()}`,
        determinant: 'taxes_subsidies',
        determinantName: 'Taxes & Subsidies',
        industry: 'Environmental & Chemicals',
        company: 'EcoPolymer Industries',
        product: 'Bio-Degradable Solvents',
        headline: `Environmental Protection Agency Imposes $${taxAmt}/Unit Excise Tax on Chemical Output`,
        narrative: `To discourage hazardous byproduct generation, federal regulators enact an excise tax of exactly $${taxAmt} on every individual drum of solvent manufactured. The tax must be paid directly for each unit produced.`,
        shockDescription: `Per-unit tax (t) increases from $0 to $${taxAmt} per unit.`,
        correctMcShift: 'up',
        correctAvcShift: 'up',
        correctAtcShift: 'up',
        correctSupplyShift: 'left',
        correctOutputEffect: 'decrease',
        explanation: {
          mcReason: 'A per-unit tax directly increases the marginal cost of producing each additional unit: MC_new = MC_old + t. MC shifts UPWARD by exactly the tax amount $t.',
          avcReason: 'Variable costs now include the per-unit tax: AVC_new = AVC_old + t. AVC shifts UPWARD by $t.',
          atcReason: 'Since both MC and AVC increase by $t, ATC_new = ATC_old + t shifts UPWARD by $t.',
          supplyReason: 'Because the firm\'s supply curve is the MC curve above min(AVC), an upward shift in MC corresponds to a LEFTWARD decrease in supply.',
          mathBreakdown: `Profit maximization: MR = MC + t. To satisfy MR = MC_new, the firm must curtail output to where marginal revenue covers the higher cost. Optimal output q* decreases.`,
          keyTakeaway: 'A per-unit tax increases variable costs, shifting MC, AVC, and ATC all upward and decreasing supply.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },
  {
    determinant: 'taxes_subsidies' as SupplyDeterminant,
    determinantName: 'Taxes & Subsidies',
    industry: 'Heavy Equipment & Aerospace',
    company: 'Titan Heavy Forging Co.',
    product: 'Titanium Airframe Bulkheads',
    type: 'lump_sum_tax',
    generate: (): AssessmentScenario => {
      const fee = Math.floor(Math.random() * 200) + 350; // $350-$550
      const base = { ...DEFAULT_PARAMS, lumpSumTax: 0 };
      const shocked = { ...base, lumpSumTax: fee };
      return {
        id: `tax-lump-${Date.now()}-${Math.random()}`,
        determinant: 'taxes_subsidies',
        determinantName: 'Taxes & Subsidies',
        industry: 'Heavy Equipment & Aerospace',
        company: 'Titan Heavy Forging Co.',
        product: 'Titanium Airframe Bulkheads',
        headline: `State Enacts Annual Fixed Municipal Operating License Fee of $${fee}k`,
        narrative: `The state legislature passes a mandatory annual facility operating license fee of $${fee},000 per year. The company must pay this flat amount regardless of whether it manufactures 1 bulkhead, 1,000 bulkheads, or 0 bulkheads.`,
        shockDescription: `Fixed Lump-Sum Tax (T) rises from $0 to $${fee}k. Variable costs and production processes remain unchanged.`,
        correctMcShift: 'none',
        correctAvcShift: 'none',
        correctAtcShift: 'up',
        correctSupplyShift: 'none',
        correctOutputEffect: 'unchanged',
        explanation: {
          mcReason: 'CRITICAL PRINCIPLE: Marginal Cost is the derivative of Total Cost with respect to quantity (dTC/dq). Since a lump-sum fee is a FIXED cost, d(Fixed Cost)/dq = 0! MC DOES NOT SHIFT.',
          avcReason: 'Average Variable Cost only measures variable expenses (TVC/q). The lump-sum tax adds zero dollars to variable inputs. AVC DOES NOT SHIFT.',
          atcReason: 'Average Total Cost is (FC + T)/q + AVC. Because fixed costs are higher, ATC shifts UPWARD, reducing economic profits (or causing losses).',
          supplyReason: 'The short-run firm supply curve is determined solely by the MC curve above min(AVC). Since neither MC nor AVC shifted, the firm\'s short-run supply curve DOES NOT SHIFT.',
          mathBreakdown: `First-order condition for profit max: dΠ/dq = MR - MC = 0. Notice the constant lump-sum fee T drops out under differentiation! Therefore, q* remains EXACTLY UNCHANGED in the short run.`,
          keyTakeaway: 'A lump-sum tax increases Fixed Cost and ATC, but leaves MC, AVC, short-run supply, and optimal output q* COMPLETELY UNCHANGED.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },
  {
    determinant: 'taxes_subsidies' as SupplyDeterminant,
    determinantName: 'Taxes & Subsidies',
    industry: 'Renewable Power',
    company: 'Solaria Photovoltaics',
    product: 'Perovskite Solar Laminates',
    type: 'production_subsidy',
    generate: (): AssessmentScenario => {
      const subsidyAmt = Math.floor(Math.random() * 8) + 12; // $12-$19 / unit
      const base = { ...DEFAULT_PARAMS, perUnitSubsidy: 0 };
      const shocked = { ...base, perUnitSubsidy: subsidyAmt };
      return {
        id: `sub-unit-${Date.now()}-${Math.random()}`,
        determinant: 'taxes_subsidies',
        determinantName: 'Taxes & Subsidies',
        industry: 'Renewable Power',
        company: 'Solaria Photovoltaics',
        product: 'Perovskite Solar Laminates',
        headline: `Federal Clean Energy Act Awards $${subsidyAmt}/Unit Production Subsidy`,
        narrative: `Under new clean energy legislation, the federal government gives Solaria a direct production tax credit/subsidy of $${subsidyAmt} for every square meter of solar laminate produced and shipped to commercial projects.`,
        shockDescription: `Per-unit production subsidy (s) increases from $0 to $${subsidyAmt} per unit.`,
        correctMcShift: 'down',
        correctAvcShift: 'down',
        correctAtcShift: 'down',
        correctSupplyShift: 'right',
        correctOutputEffect: 'increase',
        explanation: {
          mcReason: 'A production subsidy acts as a negative per-unit tax. The firm effectively spends $s less to produce each additional unit: MC_new = MC_old - s. MC shifts DOWNWARD.',
          avcReason: 'Variable cost per unit falls by $s: AVC_new = AVC_old - s. AVC shifts DOWNWARD.',
          atcReason: 'Total cost per unit produced falls by $s: ATC_new = ATC_old - s. ATC shifts DOWNWARD.',
          supplyReason: 'With lower marginal costs at every output level, the firm supplies more units at any given price. Supply shifts RIGHTWARD.',
          mathBreakdown: `Condition: MR = MC - s. The intersection with prevailing price occurs at a higher output level q₁* > q₀*.`,
          keyTakeaway: 'A per-unit production subsidy lowers variable costs, shifting MC, AVC, and ATC downward, increasing output.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },

  // Determinant 4: Seller Expectations
  {
    determinant: 'expectations' as SupplyDeterminant,
    determinantName: 'Seller Expectations',
    industry: 'Precious Metals & Electronics',
    company: 'Aura Refining & Bullion',
    product: 'Industrial Silver Ingots',
    type: 'future_price_surge',
    generate: (): AssessmentScenario => {
      const base = { ...DEFAULT_PARAMS, expectedFuturePriceDelta: 0, inventoryHoldProp: 0 };
      const shocked = { ...base, expectedFuturePriceDelta: 40, inventoryHoldProp: 0.35 };
      return {
        id: `exp-surge-${Date.now()}-${Math.random()}`,
        determinant: 'expectations',
        determinantName: 'Seller Expectations',
        industry: 'Precious Metals & Electronics',
        company: 'Aura Refining & Bullion',
        product: 'Industrial Silver Ingots',
        headline: 'Forecast Predicts 40% Silver Price Spike Next Quarter Due to Solar Demand',
        narrative: 'Global macroeconomic commodity forecasters announce that unprecedented industrial demand for solar panels will trigger severe silver shortages next quarter, driving prices up by 40%. The firm decides to hold 35% of current ingot output in vault storage for future sale.',
        shockDescription: 'Expected future price increase of +40% leads to 35% speculative inventory withholding today.',
        correctMcShift: 'none',
        correctAvcShift: 'none',
        correctAtcShift: 'none',
        correctSupplyShift: 'left',
        correctOutputEffect: 'decrease',
        explanation: {
          mcReason: 'Physical production cost functions do NOT shift! Producing an ingot in the factory today requires the exact same physical labor, chemical reagent, and electricity inputs as yesterday. MC DOES NOT SHIFT.',
          avcReason: 'Variable costs of factory production are unchanged: AVC DOES NOT SHIFT.',
          atcReason: 'Fixed and variable costs of producing output are unchanged: ATC DOES NOT SHIFT.',
          supplyReason: 'Even though production costs are unchanged, the opportunity cost of selling TODAY has skyrocketed! Sellers prefer to store inventory in vaults to sell tomorrow, shifting current market supply LEFTWARD.',
          mathBreakdown: `Supply Q_s(P) = (1 - holdProp) · q(P). With holding proportion = 0.35, current market quantity offered at prevailing price drops by 35%.`,
          keyTakeaway: 'Expectations of higher future prices cause sellers to withhold inventory today, shifting current supply leftward without changing physical production cost curves.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },

  // Determinant 5: Number of Competitors
  {
    determinant: 'competitors' as SupplyDeterminant,
    determinantName: 'Number of Competitors',
    industry: 'Pharmaceuticals & Generics',
    company: 'Medix Therapeutics',
    product: 'Cardiovascular ACE Inhibitors',
    type: 'patent_cliff_entry',
    generate: (): AssessmentScenario => {
      const base = { ...DEFAULT_PARAMS, numCompetitors: 2 };
      const shocked = { ...base, numCompetitors: 18 };
      return {
        id: `comp-entry-${Date.now()}-${Math.random()}`,
        determinant: 'competitors',
        determinantName: 'Number of Competitors',
        industry: 'Pharmaceuticals & Generics',
        company: 'Medix Therapeutics',
        product: 'Cardiovascular ACE Inhibitors',
        headline: 'Blockbuster Patent Expires: 16 Generic Competitors Enter the Marketplace',
        narrative: 'The key formulation patent for ACE inhibitor tablets lapses into the public domain. Overnight, 16 new generic drug manufacturing firms obtain FDA certification and launch competing production facilities.',
        shockDescription: 'Number of competing market sellers (N) increases from 2 to 18 firms.',
        correctMcShift: 'none',
        correctAvcShift: 'none',
        correctAtcShift: 'none',
        correctSupplyShift: 'right',
        correctOutputEffect: 'decrease',
        explanation: {
          mcReason: 'Competitor entry changes the number of sellers in the aggregate market, but does NOT alter Medix\'s internal factory cost curves! Medix\'s MC, AVC, and ATC curves DO NOT SHIFT.',
          avcReason: 'Variable cost of tablet synthesis inside Medix\'s facility is unchanged: AVC DOES NOT SHIFT.',
          atcReason: 'Total internal production costs per unit are unchanged: ATC DOES NOT SHIFT.',
          supplyReason: 'Market supply is the horizontal summation of all individual firm supplies: S_market(P) = Σ qᵢ(P). More firms entering shifts aggregate MARKET SUPPLY to the RIGHT.',
          mathBreakdown: `Market supply shifts right, which drives market equilibrium price P* down. As price falls, the individual firm slides DOWN along its unchanged MC curve (movement along curve), reducing its individual output q*!`,
          keyTakeaway: 'Competitor entry shifts aggregate MARKET supply rightward, but individual firm cost curves do not shift. The individual firm produces less because market price drops.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },

  // Determinant 6: Price of Other Goods (Substitutes in Production)
  {
    determinant: 'price_of_other_goods' as SupplyDeterminant,
    determinantName: 'Price of Other Goods (Substitutes in Production)',
    industry: 'Commercial Agriculture & Biofuels',
    company: 'Midwest Agrogrowth Farms',
    product: 'Feed Corn Crop',
    type: 'alt_good_boom',
    generate: (): AssessmentScenario => {
      const altPrice = Math.floor(Math.random() * 30) + 145; // $145-$175
      const base = { ...DEFAULT_PARAMS, otherGoodPrice: 100, otherGoodBasePrice: 100 };
      const shocked = { ...base, otherGoodPrice: altPrice };
      return {
        id: `alt-boom-${Date.now()}-${Math.random()}`,
        determinant: 'price_of_other_goods',
        determinantName: 'Price of Other Goods (Substitutes in Production)',
        industry: 'Commercial Agriculture & Biofuels',
        company: 'Midwest Agrogrowth Farms',
        product: 'Feed Corn Crop',
        headline: `Global Soybean Shortage: Soybean Market Price Jumps from $100 to $${altPrice}/Bushel`,
        narrative: `Soybeans and feed corn are substitutes in production: they compete for the same tractor equipment, fertile acreage, and harvesting combines. Because soybean prices have jumped to $${altPrice}, the farm reallocates 45% of its planting acreage and machinery away from corn to cultivate soybeans instead.`,
        shockDescription: `Price of substitute good in production rises to $${altPrice}/bushel. Corn dedicated capacity is curtailed.`,
        correctMcShift: 'up',
        correctAvcShift: 'up',
        correctAtcShift: 'up',
        correctSupplyShift: 'left',
        correctOutputEffect: 'decrease',
        explanation: {
          mcReason: 'Because valuable farmland and combines are diverted to soybeans, producing each additional bushel of corn now incurs a higher opportunity cost and tighter equipment bottlenecks. The effective MC of producing corn shifts UPWARD.',
          avcReason: 'With reduced scale and tighter capacity dedicated to corn, variable costs per bushel increase: AVC shifts UPWARD.',
          atcReason: 'Fixed farm overhead is now spread over a smaller corn operation, shifting ATC UPWARD.',
          supplyReason: 'Producers shift production toward the more lucrative alternative good, decreasing the supply of corn. Supply of corn shifts LEFTWARD.',
          mathBreakdown: `Higher alternative good price P_other raises the opportunity cost of producing Good A. Capacity share dedicated to Good A falls, driving MC_A upward and shifting S_A leftward.`,
          keyTakeaway: 'When the price of a substitute in production rises, firms shift resources into that alternative good, decreasing supply and raising marginal cost for the original good.',
        },
        baselineParams: base,
        shockedParams: shocked,
      };
    },
  },
];

/**
 * Generates a randomized scenario.
 * Can filter by determinant or pick completely at random.
 */
export function generateRandomScenario(filterDeterminant?: SupplyDeterminant): AssessmentScenario {
  let pool = SCENARIO_TEMPLATES;
  if (filterDeterminant) {
    const filtered = SCENARIO_TEMPLATES.filter((t) => t.determinant === filterDeterminant);
    if (filtered.length > 0) pool = filtered;
  }
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex].generate();
}
