import { ScenarioStep, QuizQuestion } from '../types/economics';
import { DEFAULT_PARAMS } from '../utils/economicMath';

export const SCENARIOS: ScenarioStep[] = [
  {
    id: 1,
    title: 'The Lithium & Labor Shock',
    subtitle: 'Determinant 1: Resource Costs (Input Prices)',
    determinant: 'resource_costs',
    quarter: 'Q1: Cost Escalation',
    narrative:
      'You are Chief Operating Officer of Apex Energy Dynamics. Global supply chain chokepoints have driven raw lithium and cobalt prices from $14 to $32 per unit. Simultaneously, collective bargaining agreements lifted plant wages from $22/hr to $32/hr.',
    economicBrief:
      'In microeconomic theory, factor prices directly scale the firm’s Variable Cost function. An increase in resource prices shifts the Marginal Cost (MC) curve upward and to the left. At any prevailing market price, the firm must scale back output to preserve MR = MC balance.',
    initialParams: {
      ...DEFAULT_PARAMS,
      wageRate: 22,
      materialCost: 14,
      energyCost: 4,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      wageRate: 32,
      materialCost: 32,
      energyCost: 8,
    },
    changeDescription: 'Wages rose from $22 to $32/hr; Raw materials rose from $14 to $32/unit; Energy rose to $8/unit.',
    challengeQuestion: {
      question:
        'When resource costs rise, why does the firm’s individual supply curve shift leftward rather than moving along the curve?',
      options: [
        {
          text: 'Because input costs are a non-price determinant that changes the cost of producing every single unit, shifting the entire MC function upward.',
          correct: true,
          explanation:
            'Correct! A change in the output’s own price causes a movement along a fixed supply curve. Changes in input prices alter the cost structure at every output level, shifting the curve itself.',
        },
        {
          text: 'Because consumer demand automatically drops whenever wages increase across the manufacturing sector.',
          correct: false,
          explanation:
            'Incorrect. Demand shifts reflect buyer preferences, incomes, or substitute prices, not manufacturer production costs.',
        },
        {
          text: 'Because fixed capital costs increase immediately when wage rates change.',
          correct: false,
          explanation:
            'Incorrect. Wages are variable labor costs, not fixed overhead.',
        },
      ],
    },
    learningOutcomes: [
      'Understand how labor wages and material costs enter the variable cost function.',
      'Visualize the upward shift of the Marginal Cost curve.',
      'Calculate the new optimal output q* where P = MC under elevated factor prices.',
    ],
  },
  {
    id: 2,
    title: 'The Cobot Automation Frontier',
    subtitle: 'Determinant 2: Changes in Technology',
    determinant: 'technology',
    quarter: 'Q2: Process Innovation',
    narrative:
      'Your engineering team has completed a $1.2M automated assembly overhaul. Collaborative robots ("cobots") and AI process control increase Total Factor Productivity (A) from 1.0 to 1.65, dramatically reducing labor hours and scrap rates per unit.',
    economicBrief:
      'Technological innovation lowers the input requirements per unit of production. On the cost diagram, higher productivity flattens and shifts down both Marginal Cost (MC) and Average Variable Cost (AVC). The firm can profitably supply significantly more units at any market price.',
    initialParams: {
      ...DEFAULT_PARAMS,
      techEfficiency: 1.0,
      wageRate: 28,
      materialCost: 20,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      techEfficiency: 1.65,
      wageRate: 28,
      materialCost: 20,
    },
    changeDescription: 'Technology efficiency multiplier (A) surged from 1.00 to 1.65.',
    challengeQuestion: {
      question:
        'How does a labor-augmenting technological advancement affect the firm’s Marginal Cost (MC) equation MC = c_var + (2c/A)q?',
      options: [
        {
          text: 'It increases A, thereby reducing the slope of the MC curve, meaning additional units can be produced at lower incremental cost.',
          correct: true,
          explanation:
            'Precisely. As A increases, the marginal cost curve flattens and shifts downward/rightward, expanding optimal output at any given market price.',
        },
        {
          text: 'It only affects Fixed Costs (FC), leaving Marginal Cost unchanged in the short run.',
          correct: false,
          explanation:
            'Incorrect. Technological improvements reduce variable labor and material inputs per unit, directly shifting Marginal Cost.',
        },
        {
          text: 'It shifts the market demand curve to the right.',
          correct: false,
          explanation:
            'Incorrect. Production technology alters supply conditions, not buyer willingness to pay.',
        },
      ],
    },
    learningOutcomes: [
      'Connect Total Factor Productivity (A) to the slope of Marginal Cost.',
      'Demonstrate why technological advancements expand firm and industry supply.',
      'Differentiate between process innovation (cost shifter) and product innovation (demand shifter).',
    ],
  },
  {
    id: 3,
    title: 'The Clean Omnibus Act',
    subtitle: 'Determinant 3: Taxes and Subsidies',
    determinant: 'taxes_subsidies',
    quarter: 'Q3: Regulatory Intervention',
    narrative:
      'Congress passes clean manufacturing legislation. Your company qualifies for a $14/unit clean energy production subsidy (s = $14), but must also comply with a $4/unit hazardous materials excise tax (t = $4), yielding a net $10/unit production relief.',
    economicBrief:
      'Per-unit taxes and subsidies act as direct additions to or subtractions from Marginal Cost: MC_new(q) = MC(q) + t - s. A net subsidy shifts the MC curve downwards, encouraging higher output. In contrast, fixed lump-sum taxes shift ATC upward without changing MC.',
    initialParams: {
      ...DEFAULT_PARAMS,
      perUnitTax: 0,
      perUnitSubsidy: 0,
      lumpSumTax: 0,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      perUnitTax: 4,
      perUnitSubsidy: 14,
      lumpSumTax: 0,
    },
    changeDescription: 'Subsidies: $14/unit; Excise Tax: $4/unit (Net marginal cost reduction of -$10/unit).',
    challengeQuestion: {
      question:
        'If the government replaced this $10/unit net subsidy with an annual lump-sum grant of $800, what would happen to your firm’s profit-maximizing output q* in the short run?',
      options: [
        {
          text: 'Optimal output q* would remain completely unchanged, because a lump-sum grant affects Fixed Cost (FC) but does not alter Marginal Cost (dTC/dq).',
          correct: true,
          explanation:
            'Brilliant! In intermediate micro, d(FC)/dq = 0. Since MC is unchanged and MR is unchanged, the profit-maximizing condition MR = MC yields the exact same q*!',
        },
        {
          text: 'Output q* would increase by 10 units because total revenue is higher.',
          correct: false,
          explanation:
            'Incorrect. Output decisions are determined at the margin (MR = MC). A lump-sum windfall increases economic profit, not marginal incentive.',
        },
        {
          text: 'The firm would immediately shut down.',
          correct: false,
          explanation:
            'Incorrect. An unconditional grant improves profitability and lowers the breakeven threshold.',
        },
      ],
    },
    learningOutcomes: [
      'Distinguish per-unit excise taxes and subsidies from lump-sum fiscal policies.',
      'Prove why only per-unit policies shift the short-run Marginal Cost curve.',
      'Analyze economic incidence and deadweight loss nuances.',
    ],
  },
  {
    id: 4,
    title: 'The Intertemporal Price Squeeze',
    subtitle: 'Determinant 4: Seller Expectations',
    determinant: 'expectations',
    quarter: 'Q4: Speculative Inventory',
    narrative:
      'Commodity analysts forecast that an impending geopolitical embargo will cause output prices to spike by 40% next quarter. Your marketing team recommends withholding 25% of current production from spot market sales to sell next quarter at premium pricing.',
    economicBrief:
      'When producers expect higher future prices, current supply decreases as firms hold back output for future inventory. The current supply curve shifts to the left, which temporarily elevates current market prices while curbing today’s transactional volume.',
    initialParams: {
      ...DEFAULT_PARAMS,
      expectedFuturePriceDelta: 0,
      inventoryHoldProp: 0,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      expectedFuturePriceDelta: 40,
      inventoryHoldProp: 0.25,
    },
    changeDescription: 'Future price expectation jumped +40%; 25% of current production withheld for next quarter.',
    challengeQuestion: {
      question:
        'If producers across the industry expect prices to plummet sharply next month due to an influx of imports, how will current market supply shift today?',
      options: [
        {
          text: 'Current market supply will shift rightward (increase) as sellers rush to liquidate inventories before the price collapse.',
          correct: true,
          explanation:
            'Spot on! Expecting lower future prices lowers reservation prices today, causing producers to sell as much as possible immediately, shifting current supply right.',
        },
        {
          text: 'Current market supply will shift leftward because firms dislike falling prices.',
          correct: false,
          explanation:
            'Incorrect. Delaying sales would mean selling into the lower price next month; rational firms sell now.',
        },
        {
          text: 'Supply remains static because only current input costs shift supply curves.',
          correct: false,
          explanation:
            'Incorrect. Producer expectations are one of the six primary non-price determinants of supply.',
        },
      ],
    },
    learningOutcomes: [
      'Model intertemporal supply decisions and inventory reservation prices.',
      'Explain why expected price inflation can cause immediate spot supply contractions.',
      'Differentiate firm output capacity from active market supply offered.',
    ],
  },
  {
    id: 5,
    title: 'The Patent Expiry & Rival Influx',
    subtitle: 'Determinant 5: Number of Competitors',
    determinant: 'competitors',
    quarter: 'Q5: Market Inundation',
    narrative:
      'A seminal industry design patent has expired. Over six months, the number of active manufacturers in your market jumps from 8 to 28. Market supply shifts dramatically to the right, crashing the market equilibrium price from $88 down to $52.',
    economicBrief:
      'Market supply is the horizontal summation of all individual firms’ supply curves: Q_S(P) = Σ q_i(P). An increase in the number of competitors (N) shifts market supply to the right. While individual firm cost curves remain identical, the lower market price forces each firm down its own MC curve.',
    initialParams: {
      ...DEFAULT_PARAMS,
      numCompetitors: 8,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      numCompetitors: 28,
    },
    changeDescription: 'Competitors in the industry escalated from 8 firms to 28 firms.',
    challengeQuestion: {
      question:
        'When 20 new competitors enter the market, what happens to your individual firm’s Marginal Cost curve versus the aggregate Market Supply curve?',
      options: [
        {
          text: 'Your firm’s MC curve does NOT shift at all, but the aggregate Market Supply curve shifts rightward, lowering the equilibrium price P*.',
          correct: true,
          explanation:
            'Exact! Competitor entry expands aggregate industry supply. As a price-taker, your firm faces a lower horizontal MR curve (P*), sliding down your existing MC curve.',
        },
        {
          text: 'Your firm’s MC curve shifts upward because there are more competitors buying the same components.',
          correct: false,
          explanation:
            'Incorrect. Unless this is an increasing-cost industry with significant factor price competition, the firm’s internal technology and cost function remain unchanged.',
        },
        {
          text: 'Market supply shifts to the left because each firm has a smaller market share.',
          correct: false,
          explanation:
            'Incorrect. More sellers mean greater total quantity supplied at every price: Q_S(P) increases.',
        },
      ],
    },
    learningOutcomes: [
      'Synthesize horizontal summation of firm marginal cost curves into market supply.',
      'Trace the impact of market entry on equilibrium price and individual firm production.',
      'Evaluate whether market price remains above Average Variable Cost to avoid shutdown.',
    ],
  },
  {
    id: 6,
    title: 'The Executive Capstone: The Multi-Shock Storm',
    subtitle: 'Comprehensive Synthesis: All 6 Determinants',
    determinant: 'resource_costs',
    quarter: 'Q6: Executive Synthesis',
    narrative:
      'A macroeconomic whirlwind hits your company simultaneously: Lithium and energy prices spike by 25% (Resource Costs), 6 rival firms go bankrupt (Competitors drop from 20 to 14), you integrate next-generation software (Technology A up to 1.4), a new $6/unit green subsidy is enacted (Subsidies), and analysts expect high price stability.',
    economicBrief:
      'In real-world business, the six determinants shift in unison. To find the optimal output q*, the managerial economist must incorporate all cost shifts into the new MC function, solve for the new market equilibrium price P*, and set production where MR = MC to protect shareholder value.',
    initialParams: {
      ...DEFAULT_PARAMS,
      wageRate: 24,
      materialCost: 16,
      numCompetitors: 20,
      techEfficiency: 1.1,
      perUnitSubsidy: 0,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      wageRate: 30,
      materialCost: 24,
      numCompetitors: 14,
      techEfficiency: 1.45,
      perUnitSubsidy: 6,
      expectedFuturePriceDelta: 10,
    },
    changeDescription:
      'Resource costs ↑, Competitors N: 20 → 14, Technology A: 1.1 → 1.45, Subsidy s: +$6/unit.',
    challengeQuestion: {
      question:
        'If higher resource costs shift MC upward, but tech innovation shifts MC downward, what determines whether the firm’s supply curve ultimately shifts left or right?',
      options: [
        {
          text: 'The net relative magnitude: if the cost-saving effect of technology exceeds the factor price increase, MC net-shifts downward (supply shifts right).',
          correct: true,
          explanation:
            'Spot on! Economics frequently deals with offsetting shifts. The net directional shift is determined by which effect dominates quantitatively.',
        },
        {
          text: 'Supply always shifts right because technology always overrules raw materials.',
          correct: false,
          explanation:
            'Incorrect. If material cost spikes are massive (e.g. oil crisis), costs can easily overwhelm moderate tech gains.',
        },
        {
          text: 'The government will set the price by fiat to balance the equations.',
          correct: false,
          explanation:
            'Incorrect. In market competition, prices adjust through supply and demand equilibrium.',
        },
      ],
    },
    learningOutcomes: [
      'Balance simultaneous counteracting supply determinants.',
      'Compute net Marginal Cost and verify operating profit margins.',
      'Master the Principles of Microeconomics decision framework for profit maximization.',
    ],
  },
  {
    id: 7,
    title: 'The Commercial Van Pivot',
    subtitle: 'Determinant 6: Prices of Other Goods (Substitutes in Production)',
    determinant: 'price_of_other_goods',
    quarter: 'Q7: Production Substitution',
    narrative:
      'Your modular assembly plant can produce either Electric Passenger Sedans (your primary product) or Commercial Delivery Vans on the same chassis tooling. An e-commerce delivery boom sends the market price of Commercial Vans soaring from $100 to $160.',
    economicBrief:
      'Goods that can be produced using the same factory machinery, tooling, and labor are substitutes in production. When the price of an alternative good rises, the opportunity cost of manufacturing the primary good increases. Profit-maximizing firms reallocate assembly lines to the higher-priced good, causing the supply of the primary product to SHIFT LEFT.',
    initialParams: {
      ...DEFAULT_PARAMS,
      otherGoodPrice: 100,
      otherGoodBasePrice: 100,
    },
    targetParams: {
      ...DEFAULT_PARAMS,
      otherGoodPrice: 160,
      otherGoodBasePrice: 100,
    },
    changeDescription:
      'Price of alternate good (Commercial Vans) jumped from $100 to $160/unit, pulling factory capacity away.',
    challengeQuestion: {
      question:
        'If the market price of an alternative good your factory can produce rises significantly, what happens to the supply curve of your primary product?',
      options: [
        {
          text: 'The supply curve of your primary product shifts LEFT, because the firm diverts equipment and workers to produce the more lucrative alternative.',
          correct: true,
          explanation:
            'Exactly right! In Principles of Microeconomics, alternative goods are substitutes in production. A higher alternative price raises the opportunity cost of the current good, reducing its supply (shifting the curve left).',
        },
        {
          text: 'The supply curve shifts RIGHT because total company revenues are higher.',
          correct: false,
          explanation:
            'Incorrect. While company-wide revenues might rise, factory capacity is limited. Producing more vans means fewer assembly slots for sedans.',
        },
        {
          text: 'There is only a movement along the supply curve because price changed.',
          correct: false,
          explanation:
            'Incorrect. The price of an OTHER good is a non-price determinant for the current good, causing a full shift of the supply curve.',
        },
      ],
    },
    learningOutcomes: [
      'Define substitutes in production and identify multi-product factory trade-offs.',
      'Show how the price of other goods acts as an opportunity cost shifter.',
      'Predict how cross-market price fluctuations shift the firm’s supply curve.',
    ],
  },
];

export const DRILL_QUESTIONS: QuizQuestion[] = [
  {
    id: 'drill-1',
    headline: 'Copper & Silicon Scarcity Strikes Electronics Sector',
    scenario:
      'A severe global shortage triples the spot price of copper wiring and semiconductor wafers for drone manufacturers.',
    determinant: 'resource_costs',
    shiftDirection: 'shifts_left',
    mcDirection: 'shifts_up',
    outputEffect: 'decreases',
    explanation:
      'Copper and silicon are key variable inputs. Rising resource costs shift the Marginal Cost curve upward, causing the supply curve to shift LEFT (decrease). Optimal output falls at any given price.',
  },
  {
    id: 'drill-2',
    headline: 'Robotic 3D Printing Speeds Airframe Assembly by 40%',
    scenario:
      'A breakthrough in automated laser-sintering technology allows aircraft parts to be manufactured with 40% less labor and zero material scrap.',
    determinant: 'technology',
    shiftDirection: 'shifts_right',
    mcDirection: 'shifts_down',
    outputEffect: 'increases',
    explanation:
      'Technological progress increases total factor productivity, reducing marginal cost per unit. The MC curve shifts down/right, shifting the supply curve to the RIGHT (increase).',
  },
  {
    id: 'drill-3',
    headline: 'State Enacts $8 Per-Barrel Pollution Excise Tax',
    scenario:
      'State legislators enact a mandatory $8 per-unit emissions surcharge on all chemical manufacturing plants.',
    determinant: 'taxes_subsidies',
    shiftDirection: 'shifts_left',
    mcDirection: 'shifts_up',
    outputEffect: 'decreases',
    explanation:
      'A per-unit excise tax adds directly to variable and marginal costs: MC_new = MC + t. This shifts the supply curve UP/LEFT by exactly $8 per unit.',
  },
  {
    id: 'drill-4',
    headline: 'Wheat Farmers Anticipate War-Driven Price Surge Next Season',
    scenario:
      'Due to geopolitical warnings, commercial agricultural firms anticipate wheat prices will double six months from now.',
    determinant: 'expectations',
    shiftDirection: 'shifts_left',
    mcDirection: 'unchanged',
    outputEffect: 'decreases',
    explanation:
      'Expecting significantly higher future prices leads grain producers to hold back current harvest in storage silos. Current market supply shifts LEFT.',
  },
  {
    id: 'drill-5',
    headline: 'Deregulation Clears Path for 15 New Solar Installers',
    scenario:
      'Licensing red tape is dismantled, resulting in 15 new competing solar installation firms entering the regional market.',
    determinant: 'competitors',
    shiftDirection: 'shifts_right',
    mcDirection: 'unchanged',
    outputEffect: 'increases',
    explanation:
      'Market supply is the horizontal summation of firm supplies. An increase in the number of competitors (N) shifts aggregate market supply to the RIGHT.',
  },
  {
    id: 'drill-6',
    headline: 'Consumer Demand Jumps, Raising Market Price from $50 to $70',
    scenario:
      'A viral health trend causes consumer demand for oat milk to surge, pushing the market price from $50 to $70.',
    determinant: 'price_change',
    shiftDirection: 'movement_along',
    mcDirection: 'unchanged',
    outputEffect: 'increases',
    explanation:
      'TRAP QUESTION! A change in the product’s OWN price does NOT shift the supply curve; it causes a MOVEMENT ALONG the existing supply curve (an increase in quantity supplied).',
  },
  {
    id: 'drill-7',
    headline: 'Department of Energy Grants $15/Unit Clean Battery Subsidy',
    scenario:
      'Battery producers receive a $15 per-unit direct credit from the federal government for every lithium pack produced.',
    determinant: 'taxes_subsidies',
    shiftDirection: 'shifts_right',
    mcDirection: 'shifts_down',
    outputEffect: 'increases',
    explanation:
      'A per-unit production subsidy reduces marginal cost: MC_new = MC - s. This shifts the firm and market supply curves DOWN/RIGHT by $15.',
  },
  {
    id: 'drill-8',
    headline: 'City Imposes $10,000 Annual Business License Fee',
    scenario:
      'The municipality imposes a mandatory annual fixed licensing fee of $10,000 on all microbreweries, regardless of production volume.',
    determinant: 'taxes_subsidies',
    shiftDirection: 'movement_along', // Does NOT shift short-run supply!
    mcDirection: 'unchanged',
    outputEffect: 'ambiguous',
    explanation:
      'ESSENTIAL PRINCIPLES OF MICROECONOMICS PRINCIPLE: A lump-sum tax increases Fixed Cost (FC) and Average Total Cost (ATC), but does NOT affect Marginal Cost (dTC/dq = 0). Therefore, the short-run supply curve does NOT shift!',
  },
  {
    id: 'drill-9',
    headline: 'Minimum Wage Ordinance Raises Factory Floor Pay by 25%',
    scenario:
      'Regional legislation mandates an increase in hourly manufacturing wages from $16/hr to $20/hr.',
    determinant: 'resource_costs',
    shiftDirection: 'shifts_left',
    mcDirection: 'shifts_up',
    outputEffect: 'decreases',
    explanation:
      'Labor is a primary variable resource cost. Higher hourly wages increase the variable cost of each unit, shifting the Marginal Cost and Supply curves LEFT.',
  },
  {
    id: 'drill-10',
    headline: 'Smartphone Maker Expects Next-Gen Model Release to Crash Current Values',
    scenario:
      'A manufacturer knows a revolutionary competitor flagship will launch next week, which will make their current inventory hard to sell.',
    determinant: 'expectations',
    shiftDirection: 'shifts_right',
    mcDirection: 'unchanged',
    outputEffect: 'increases',
    explanation:
      'Expecting future prices to fall dramatically induces firms to discount and offload current inventories immediately. Current market supply shifts RIGHT.',
  },
  {
    id: 'drill-11',
    headline: 'Commercial Van Prices Surge 45% on Delivery Fleet Expansion',
    scenario:
      'An auto assembly plant can manufacture either Passenger Sedans or Delivery Vans. A nationwide surge in e-commerce pushes van market prices up 45%.',
    determinant: 'price_of_other_goods',
    shiftDirection: 'shifts_left',
    mcDirection: 'shifts_up',
    outputEffect: 'decreases',
    explanation:
      'Commercial Vans are substitutes in production. When their price surges, the opportunity cost of producing passenger sedans rises. The company shifts factory lines toward vans, shifting the sedan supply curve to the LEFT.',
  },
  {
    id: 'drill-12',
    headline: 'Global Oat Prices Crash, Prompting Farmers to Shift Acreage to Barley',
    scenario:
      'Farmers can plant either oats or barley on the same arable fields. A global surplus causes oat prices to drop 30%.',
    determinant: 'price_of_other_goods',
    shiftDirection: 'shifts_right',
    mcDirection: 'shifts_down',
    outputEffect: 'increases',
    explanation:
      'When the market price of an alternative good (oats) crashes, producing it becomes unattractive. Farmers reallocate soil and tractors to barley, shifting the barley supply curve to the RIGHT.',
  },
];
