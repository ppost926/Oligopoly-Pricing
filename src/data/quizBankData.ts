import { AppTabId } from '../components/IntroPage';

export type QuizTopic =
  | 'supply_shifters'
  | 'market_equilibria'
  | 'cost_shutdown'
  | 'oligopoly_equilibria';

export type QuizDifficulty = 'Foundational' | 'Applied' | 'Challenge';

export interface QuizQuestion {
  id: string;
  topic: QuizTopic;
  topicLabel: string;
  difficulty: QuizDifficulty;
  prompt: string;
  contextFormula?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  keyRule: string;
  relatedTab: Exclude<AppTabId, 'intro'>;
  relatedTabLabel: string;
}

export const QUIZ_TOPIC_LABELS: Record<QuizTopic, string> = {
  supply_shifters: 'Supply Shifters',
  market_equilibria: 'Market Equilibria',
  cost_shutdown: 'Costs & Shutdown',
  oligopoly_equilibria: 'Oligopoly Equilibria',
};

export const ECONOMICS_QUIZ_BANK: QuizQuestion[] = [
  // 1. Supply Shifters (6 Determinants)
  {
    id: 'qb-shifter-1',
    topic: 'supply_shifters',
    topicLabel: 'Supply Shifters',
    difficulty: 'Foundational',
    prompt:
      'A sudden strike raises hourly manufacturing wages (w) across an industry while product price initially stays fixed. Which cost and supply change occurs?',
    contextFormula: 'c₁ = (w · 0.4) / A + m / A + e',
    options: [
      'MC shifts upward, causing market supply to shift leftward.',
      'Quantity supplied moves upward along the existing supply curve.',
      'Fixed cost rises, leaving MC and short-run output unchanged.',
      'Market supply shifts rightward as firms hire more overtime labor.',
    ],
    correctIndex: 0,
    explanation:
      'Wages are a variable input price (Resource Costs). Higher wages raise the linear variable cost coefficient c₁, shifting MC, AVC, and ATC upward and shifting aggregate market supply leftward.',
    keyRule: 'Higher Variable Input Price → MC ↑ → Supply Shifts Left',
    relatedTab: 'resource_timeline',
    relatedTabLabel: 'Open Resource Costs',
  },
  {
    id: 'qb-shifter-2',
    topic: 'supply_shifters',
    topicLabel: 'Supply Shifters',
    difficulty: 'Foundational',
    prompt:
      'When the market price of a firm’s own product rises—holding input prices, technology, and all other non-price determinants constant (ceteris paribus)—how does the firm respond?',
    options: [
      'The entire supply curve shifts rightward.',
      'The firm moves upward along its existing MC / supply curve to a higher quantity supplied.',
      'The marginal cost curve shifts downward to accommodate higher demand.',
      'The firm’s shutdown threshold min(AVC) rises proportionally.',
    ],
    correctIndex: 1,
    explanation:
      'A change in the good’s own price never shifts the supply curve. Instead, higher price makes higher-MC units profitable, producing a movement upward along the existing supply curve.',
    keyRule: 'Own-Price Change → Movement Along Supply Curve (ΔQs, not ΔS)',
    relatedTab: 'drill',
    relatedTabLabel: 'Practice Ceteris Paribus Drill',
  },
  {
    id: 'qb-shifter-3',
    topic: 'supply_shifters',
    topicLabel: 'Supply Shifters',
    difficulty: 'Applied',
    prompt:
      'A manufacturing plant adopts automated CNC robotics that raises total factor productivity (A) from 1.0 to 1.4. What happens to the firm’s cost curves and market supply?',
    contextFormula: 'MC(q) = c₁ - 2c₂·q + 3(c₃ / A)·q²',
    options: [
      'MC and ATC shift upward because capital depreciation is a variable cost.',
      'MC rotates downward/rightward, expanding supply and lowering equilibrium price.',
      'Only AVC shifts downward; MC remains completely unchanged.',
      'Market supply shifts leftward due to temporary worker retraining.',
    ],
    correctIndex: 1,
    explanation:
      'Higher technology efficiency A reduces both per-unit linear input requirements (c₁) and cubic capacity congestion (c₃/A). This shifts MC and ATC downward/rightward and shifts market supply rightward.',
    keyRule: 'Productivity Tech Gain (A ↑) → MC ↓ → Supply Shifts Right',
    relatedTab: 'sandbox',
    relatedTabLabel: 'Test in Interactive Lab',
  },
  {
    id: 'qb-shifter-4',
    topic: 'supply_shifters',
    topicLabel: 'Supply Shifters',
    difficulty: 'Challenge',
    prompt:
      'Suppose the government replaces a $10 per-unit excise tax (t) with a flat annual $400 lump-sum operating license fee (T). Assuming the firm remains open, how do short-run MC and profit-maximizing output q* change?',
    contextFormula: 'TC(q) = (FC + T) + (VC(q) + t·q)',
    options: [
      'MC rises because total taxes paid by the firm increased.',
      'MC drops by $10/unit and short-run optimal output q* increases; ATC still reflects the lump-sum fee.',
      'Neither MC nor ATC changes when shifting from a per-unit tax to a lump-sum fee.',
      'Optimal output q* decreases because higher fixed costs force firms to produce less.',
    ],
    correctIndex: 1,
    explanation:
      'Removing the $10 per-unit tax eliminates t from marginal cost (MC falls by $10/unit), expanding q* where MR = MC. The lump-sum fee enters fixed cost (FC + T), raising ATC without changing dTC/dq = MC.',
    keyRule: 'd(FC)/dq = 0: Lump-Sum Fees Shift ATC Only, Not MC',
    relatedTab: 'policy',
    relatedTabLabel: 'Explore Government Policies',
  },
  {
    id: 'qb-shifter-5',
    topic: 'supply_shifters',
    topicLabel: 'Supply Shifters',
    difficulty: 'Applied',
    prompt:
      'A multi-product electronics factory can assemble either Solar Inverters or EV Chargers using the same assembly lines. If the market price of EV Chargers surges by 40%, what happens to the current supply of Solar Inverters?',
    options: [
      'Solar Inverter supply shifts rightward due to economies of scope.',
      'Solar Inverter supply shifts leftward because the opportunity cost of using plant capacity for inverters increased.',
      'Quantity supplied of Solar Inverters moves upward along its supply curve.',
      'Solar Inverter supply stays fixed unless inverter production technology changes.',
    ],
    correctIndex: 1,
    explanation:
      'EV Chargers and Solar Inverters are substitutes in production (Determinant 6: Prices of Other Goods). When EV Chargers become more profitable, firms reallocate shared factory capacity toward chargers, shifting inverter supply left.',
    keyRule: 'Higher Price of Production Substitute → Supply of Current Good Shifts Left',
    relatedTab: 'codex',
    relatedTabLabel: 'Review Supply Codex',
  },
  {
    id: 'qb-shifter-6',
    topic: 'supply_shifters',
    topicLabel: 'Supply Shifters',
    difficulty: 'Applied',
    prompt:
      'Grain storage operators expect wheat prices to jump 35% next quarter due to predicted drought conditions. Assuming grain can be stored cheaply, how does current-quarter market supply respond?',
    options: [
      'Current supply shifts leftward as sellers withhold inventory for higher future margins.',
      'Current supply shifts rightward as producers dump inventory immediately.',
      'Demand falls today while current supply stays unchanged.',
      'Equilibrium price today must fall because future supply will drop.',
    ],
    correctIndex: 0,
    explanation:
      'Under Seller Expectations (Determinant 4), expecting higher future prices raises the opportunity cost of selling today. Firms withhold storable output, shifting current market supply leftward and nudging current price up.',
    keyRule: 'Higher Expected Future Price → Withhold Stock → Current Supply Shifts Left',
    relatedTab: 'sandbox',
    relatedTabLabel: 'Test Expectations Slider',
  },

  // 2. Market Equilibria & Comparative Statics
  {
    id: 'qb-eq-1',
    topic: 'market_equilibria',
    topicLabel: 'Market Equilibria',
    difficulty: 'Foundational',
    prompt:
      'In a competitive market, demand is given by P = 120 - 2Q and supply by P = 20 + 3Q. What are the equilibrium price (P*) and quantity (Q*)?',
    contextFormula: 'Demand: P = 120 - 2Q  |  Supply: P = 20 + 3Q',
    options: [
      'Q* = 20 units, P* = $80',
      'Q* = 25 units, P* = $70',
      'Q* = 28 units, P* = $104',
      'Q* = 16 units, P* = $68',
    ],
    correctIndex: 0,
    explanation:
      'Set inverse demand equal to inverse supply: 120 - 2Q = 20 + 3Q → 100 = 5Q → Q* = 20 units. Substituting Q* = 20 back into either curve yields P* = 120 - 2(20) = $80.',
    keyRule: 'Market Clearing: Set P_D(Q*) = P_S(Q*)',
    relatedTab: 'sandbox',
    relatedTabLabel: 'Inspect Market Equilibrium Graph',
  },
  {
    id: 'qb-eq-2',
    topic: 'market_equilibria',
    topicLabel: 'Market Equilibria',
    difficulty: 'Foundational',
    prompt:
      'At the current posted price of $45, quantity demanded is 90 units while quantity supplied is 55 units. Which disequilibrium condition exists and how will price adjust?',
    options: [
      'A surplus of 35 units; sellers will discount prices downward toward equilibrium.',
      'A shortage of 35 units; buyers will bid prices upward toward equilibrium.',
      'A shortage of 145 units; supply will shift rightward automatically.',
      'Market clearing equilibrium because $45 is positive.',
    ],
    correctIndex: 1,
    explanation:
      'When Qd (90) exceeds Qs (55), there is excess demand (a shortage) of 90 - 55 = 35 units. Unsatisfied buyers bid price upward, incentivizing producers to expand quantity supplied and buyers to reduce quantity demanded until Qd = Qs.',
    keyRule: 'Qd > Qs → Shortage → Upward Price Pressure',
    relatedTab: 'sandbox',
    relatedTabLabel: 'Explore Market Graph',
  },
  {
    id: 'qb-eq-3',
    topic: 'market_equilibria',
    topicLabel: 'Market Equilibria',
    difficulty: 'Applied',
    prompt:
      'Eight new competing firms enter an industry (Number of Competitors N increases), lowering market equilibrium price P*. What happens to the aggregate market supply curve versus an existing firm’s individual MC curve?',
    contextFormula: 'Q_S(P) = Σ q_i(P) across N firms',
    options: [
      'Aggregate market supply shifts right; each incumbent’s MC curve also shifts downward.',
      'Aggregate market supply shifts right; an incumbent’s MC curve does not shift, so the firm slides down its MC curve to a lower individual q*.',
      'Both aggregate market supply and incumbent MC curves shift left.',
      'Equilibrium price rises because more competitors increase marketing overhead.',
    ],
    correctIndex: 1,
    explanation:
      'Adding sellers (N ↑) sums more individual supply curves horizontally, shifting market supply right and pushing P* down. Since an incumbent’s own cost parameters did not change, its MC curve stays fixed and it moves down along it.',
    keyRule: 'Entry (N ↑) → Market S Shifts Right → P* ↓ → Incumbent Moves Down MC',
    relatedTab: 'codex',
    relatedTabLabel: 'Check Competitors in Codex',
  },
  {
    id: 'qb-eq-4',
    topic: 'market_equilibria',
    topicLabel: 'Market Equilibria',
    difficulty: 'Challenge',
    prompt:
      'Two shocks hit the lithium battery market simultaneously: consumer EV demand surges (Demand shifts right) AND mining bottlenecks spike raw material prices (Supply shifts left). What can you conclude with certainty about the new equilibrium?',
    options: [
      'Equilibrium price P* rises, while the direction of equilibrium quantity Q* is ambiguous.',
      'Equilibrium quantity Q* rises, while equilibrium price P* is ambiguous.',
      'Both equilibrium price P* and quantity Q* definitely increase.',
      'Equilibrium price P* falls, while quantity Q* stays strictly constant.',
    ],
    correctIndex: 0,
    explanation:
      'Both higher demand and lower supply push price upward, so P* unambiguously rises. However, higher demand pushes Q* up while lower supply pushes Q* down, leaving the net change in Q* dependent on the relative shift magnitudes.',
    keyRule: 'Demand Right + Supply Left → P* Definitely Rises, ΔQ* Ambiguous',
    relatedTab: 'sandbox',
    relatedTabLabel: 'Simulate Dual Shocks in Lab',
  },
  {
    id: 'qb-eq-5',
    topic: 'market_equilibria',
    topicLabel: 'Market Equilibria',
    difficulty: 'Applied',
    prompt:
      'If market price rises from $50 to $70 (midpoint P = $60) and firm quantity supplied expands from 30 to 45 units (midpoint Q = 37.5), what is the Midpoint Price Elasticity of Supply (PES) and classification?',
    contextFormula: 'PES = [(Q₂ - Q₁) / avg(Q)] / [(P₂ - P₁) / avg(P)]',
    options: [
      'PES = 0.83 (Inelastic)',
      'PES = 1.00 (Unit Elastic)',
      'PES = 1.20 (Elastic)',
      'PES = 1.50 (Elastic)',
    ],
    correctIndex: 2,
    explanation:
      '%ΔQ = (45 - 30) / 37.5 = 0.40 (+40%). %ΔP = (70 - 50) / 60 = 0.3333 (+33.33%). Dividing 0.40 / 0.3333 gives PES = 1.20. Because PES > 1, supply is Elastic over this range.',
    keyRule: 'PES > 1 → Elastic Supply (%ΔQs > %ΔP)',
    relatedTab: 'sandbox',
    relatedTabLabel: 'Verify in PES Calculator',
  },

  // 3. Firm Costs & Shutdown Equilibria
  {
    id: 'qb-cost-1',
    topic: 'cost_shutdown',
    topicLabel: 'Costs & Shutdown',
    difficulty: 'Foundational',
    prompt:
      'A firm currently produces q = 30 units where Marginal Revenue is $64 and Marginal Cost is $52. Assuming P ≥ min(AVC), what action increases operating profit?',
    options: [
      'Decrease output because MR exceeds MC.',
      'Increase output until Marginal Cost rises to match Marginal Revenue (MR = MC).',
      'Shut down immediately because MC is below MR.',
      'Keep output at 30 units because average fixed cost is minimized there.',
    ],
    correctIndex: 1,
    explanation:
      'Whenever MR > MC, each additional unit adds more to revenue than to cost (positive marginal profit of $12 on the 31st unit). Expanding output raises total profit until rising MC equals MR.',
    keyRule: 'If MR > MC → Expand Output until MR = MC',
    relatedTab: 'campaign',
    relatedTabLabel: 'Practice in Output Setting',
  },
  {
    id: 'qb-cost-2',
    topic: 'cost_shutdown',
    topicLabel: 'Costs & Shutdown',
    difficulty: 'Applied',
    prompt:
      'At optimal output q* = 24, a firm faces market price P = $38, Average Total Cost ATC = $49, and Average Variable Cost AVC = $35 (with min AVC = $33). What should the firm do in the short run?',
    contextFormula: 'Short-Run Operating Rule: Compare P vs. min(AVC) and min(ATC)',
    options: [
      'Shut down (q = 0) because P < ATC produces a net accounting loss.',
      'Operate at q* = 24 because P ($38) covers AVC ($35) and contributes $3/unit toward Fixed Cost.',
      'Expand output indefinitely until ATC falls below $33.',
      'Raise Fixed Cost so ATC crosses price.',
    ],
    correctIndex: 1,
    explanation:
      'Because P ($38) > min(AVC) ($33) and exceeds AVC ($35), operating generates $3/unit above variable costs to pay down unavoidable Fixed Costs. Shutting down would forfeit that contribution and incur the full Fixed Cost loss.',
    keyRule: 'min(AVC) ≤ P < min(ATC) → Operate at a Loss (Loss < Fixed Cost)',
    relatedTab: 'resource_timeline',
    relatedTabLabel: 'Check Shutdown Calculator',
  },
  {
    id: 'qb-cost-3',
    topic: 'cost_shutdown',
    topicLabel: 'Costs & Shutdown',
    difficulty: 'Challenge',
    prompt:
      'An industry-wide regulatory filing shows a firm’s minimum AVC is $41 at q = 22. If market price plunges to $36/unit, what is the firm’s optimal short-run profit-maximizing (loss-minimizing) quantity?',
    options: [
      'q = 22 units, because AVC is minimized there.',
      'q = 0 units (Shut down), capping losses strictly at Fixed Cost.',
      'Whatever quantity equates MR = MC regardless of AVC.',
      'Double production so Average Fixed Cost spreads out.',
    ],
    correctIndex: 1,
    explanation:
      'When market price drops below minimum Average Variable Cost (P < min AVC), every unit sold adds more variable cost than revenue, enlarging the loss beyond Fixed Cost. Setting q = 0 is optimal.',
    keyRule: 'P < min(AVC) → Optimal Short-Run Output is q = 0 (Shutdown)',
    relatedTab: 'resource_timeline',
    relatedTabLabel: 'Test in Resource Costs',
  },

  // 4. Oligopoly & Game Theory Equilibria
  {
    id: 'qb-oligo-1',
    topic: 'oligopoly_equilibria',
    topicLabel: 'Oligopoly Equilibria',
    difficulty: 'Applied',
    prompt:
      'In a simultaneous Cournot duopoly, Firm 2 raises its production commitment (q₂ ↑). Because outputs are strategic substitutes, how does Firm 1’s best-response output R₁(q₂) adjust?',
    contextFormula: 'q₁ = R₁(q₂) = (Pmax - MC - b · q₂) / (2b)',
    options: [
      'Firm 1 increases q₁ proportionally to defend market share.',
      'Firm 1 reduces q₁ along its downward-sloping reaction curve because higher rival output lowers residual demand and MR.',
      'Firm 1’s optimal output stays invariant to rival capacity.',
      'Both firms reach the joint monopoly cartel output automatically.',
    ],
    correctIndex: 1,
    explanation:
      'Higher rival supply q₂ lowers market price at every quantity, shifting Firm 1’s residual demand and MR curves inward. Firm 1’s profit-maximizing reaction curve R₁(q₂) therefore slopes downward.',
    keyRule: 'Cournot Strategic Substitutes: Rival Output ↑ → Best Response q₁ ↓',
    relatedTab: 'game_theory',
    relatedTabLabel: 'Open Cournot Reaction Graph',
  },
  {
    id: 'qb-oligo-2',
    topic: 'oligopoly_equilibria',
    topicLabel: 'Oligopoly Equilibria',
    difficulty: 'Applied',
    prompt:
      'In a Stackelberg sequential game, how does the Market Leader earn higher profit than in simultaneous Cournot competition?',
    options: [
      'The Leader waits to observe the Follower’s quantity before investing.',
      'The Leader irreversibly commits to a larger output first, anticipating the Follower will accommodate by scaling back along R₂(q₁).',
      'The Leader sets price strictly equal to Marginal Cost (P = MC).',
      'Both firms secretly collude to split total monopoly output 50/50.',
    ],
    correctIndex: 1,
    explanation:
      'Through backward induction, the Stackelberg Leader incorporates the Follower’s reaction function R₂(q₁) into its own profit maximization. A credible high-capacity commitment crowds out the Follower and raises Leader profit.',
    keyRule: 'Stackelberg First-Mover Advantage: q_Leader* > q_Cournot* > q_Follower*',
    relatedTab: 'game_theory',
    relatedTabLabel: 'Simulate Stackelberg Model',
  },
  {
    id: 'qb-oligo-3',
    topic: 'oligopoly_equilibria',
    topicLabel: 'Oligopoly Equilibria',
    difficulty: 'Foundational',
    prompt:
      'What outcome does the classic Bertrand Paradox predict when two firms with identical constant marginal cost (MC) sell a perfectly homogeneous product and compete simultaneously on price?',
    contextFormula: 'Bertrand Equilibrium: P₁* = P₂* = MC',
    options: [
      'Both firms charge the joint monopoly price and split profits equally.',
      'Price undercutting drives both firms to set P = MC, yielding zero economic profit.',
      'The larger firm sets price above MC while the smaller firm shuts down.',
      'Price stabilizes halfway between monopoly price and Cournot price.',
    ],
    correctIndex: 1,
    explanation:
      'With identical goods and zero capacity limits, any firm charging slightly less captures 100% of market demand. Mutual undercutting stops only at P = MC, replicating the perfectly competitive price with just two firms.',
    keyRule: 'Homogeneous Bertrand Duopoly → P* = MC, Economic Profit = $0',
    relatedTab: 'game_theory',
    relatedTabLabel: 'Test Bertrand Price War',
  },
  {
    id: 'qb-oligo-4',
    topic: 'oligopoly_equilibria',
    topicLabel: 'Oligopoly Equilibria',
    difficulty: 'Challenge',
    prompt:
      'In a one-shot Cartel Prisoner’s Dilemma payoff matrix, why do both oligopolists fail to sustain the Pareto-optimal Collude/Collude outcome?',
    options: [
      'Colluding yields lower joint profit than competing.',
      'Cheating (undercutting/overproducing) strictly improves a firm’s individual payoff regardless of whether its rival colludes or cheats, making Defection a dominant strategy.',
      'Nash equilibrium is defined as maximizing combined industry profit.',
      'Firms cannot calculate marginal cost in a 2×2 matrix.',
    ],
    correctIndex: 1,
    explanation:
      'If your rival holds the cartel price, secretly undercutting steals market share for a windfall profit; if your rival cheats, matching the cut prevents zero sales. Because Cheat is a best response to every rival action, (Cheat, Cheat) is the unique Nash Equilibrium.',
    keyRule: 'Dominant Strategy to Defect → Individual Rationality Breaks Cartels',
    relatedTab: 'game_theory',
    relatedTabLabel: 'Inspect Payoff Matrix Lab',
  },
];
