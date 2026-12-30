import { DeterminantInfo, SupplyDeterminant } from '../types/economics';

export const DETERMINANTS_INFO: Record<SupplyDeterminant, DeterminantInfo> = {
  resource_costs: {
    id: 'resource_costs',
    name: 'Resource Costs (Input Prices)',
    shortName: 'Input Prices',
    definition:
      'The costs of factors of production required to manufacture goods, including labor wages (w), raw materials (m), and energy/utilities (e).',
    firmImpact:
      'Higher input costs raise variable and marginal costs directly (MC shifts up/left). At any given market price, the firm produces less output.',
    marketImpact:
      'Aggregate market supply shifts left (decreases), driving up the equilibrium market price and reducing total market quantity.',
    curveShiftDirection: 'both',
    icon: 'Hammer',
  },
  technology: {
    id: 'technology',
    name: 'Changes in Technology',
    shortName: 'Technology',
    definition:
      'Advancements in production techniques, capital machinery, automation, or software that increase total factor productivity (A).',
    firmImpact:
      'Technological innovation lowers the input requirements per unit, rotating and shifting the MC and ATC curves downward/rightward.',
    marketImpact:
      'Market supply shifts right (increases), causing the equilibrium price to fall and the equilibrium market quantity to expand.',
    curveShiftDirection: 'right',
    icon: 'Cpu',
  },
  taxes_subsidies: {
    id: 'taxes_subsidies',
    name: 'Taxes and Subsidies',
    shortName: 'Taxes & Subsidies',
    definition:
      'Government fiscal policies: per-unit excise taxes (t), per-unit production subsidies (s), or fixed lump-sum regulatory fees (T).',
    firmImpact:
      'A per-unit tax shifts MC upward by exactly $t, reducing output. A per-unit subsidy shifts MC downward by $s, increasing output. A lump-sum tax alters fixed cost (ATC) but leaves MC and short-run output unchanged!',
    marketImpact:
      'Per-unit taxes shift market supply leftward; subsidies shift market supply rightward. Tax incidence is shared between buyers and sellers.',
    curveShiftDirection: 'both',
    icon: 'Receipt',
  },
  expectations: {
    id: 'expectations',
    name: 'Seller Expectations',
    shortName: 'Expectations',
    definition:
      'Producers’ forecasts regarding future market prices, macroeconomic demand, or upcoming cost conditions.',
    firmImpact:
      'Expecting significantly higher future prices incentivizes firms to withhold current inventory or delay sales, shifting current supply left. Expecting lower future prices prompts rapid liquidation, shifting current supply right.',
    marketImpact:
      'Current market supply shifts in response to intertemporal arbitrage. Higher future price expectations shift current market supply left, elevating current market price.',
    curveShiftDirection: 'both',
    icon: 'TrendingUp',
  },
  competitors: {
    id: 'competitors',
    name: 'Number of Competitors (Sellers)',
    shortName: 'Number of Sellers',
    definition:
      'The total number of competing firms (N) actively producing and offering output in the industry.',
    firmImpact:
      'Individual firm cost curves do not shift directly. However, rival entry shifts the aggregate market supply curve rightward, which depresses market equilibrium price (P*). The lower price moves the individual firm down its MC curve to a lower individual output (q*).',
    marketImpact:
      'Market supply is the horizontal summation of individual firm supply curves: Q_S(P) = Σ q_i(P). An increase in N shifts market supply rightward.',
    curveShiftDirection: 'both',
    icon: 'Users',
  },
  price_of_other_goods: {
    id: 'price_of_other_goods',
    name: 'Prices of Other Goods (Substitutes in Production)',
    shortName: 'Price of Other Goods',
    definition:
      'The market prices of alternative goods the company could manufacture using the same factory floor, machinery, tooling, and labor force.',
    firmImpact:
      'If the market price of an alternative good rises, the opportunity cost of manufacturing this good increases. The firm diverts capacity to the more lucrative product, shifting the supply of this good LEFT. If the alternative price drops, capacity returns, shifting supply RIGHT.',
    marketImpact:
      'Cross-product capacity reallocation shifts the market supply curve. Higher alternative prices reduce industry supply, raising the equilibrium price P*.',
    curveShiftDirection: 'both',
    icon: 'Shuffle',
  },
};
