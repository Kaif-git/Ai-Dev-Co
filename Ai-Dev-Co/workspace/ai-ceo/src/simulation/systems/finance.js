// Finance manager: daily cash movement, monthly close, statements and valuation
// (GDD §5). One-off costs are charged immediately by the command layer.
import { DAYS_PER_MONTH } from '../format.js';
import { ledger } from '../helpers.js';
import { dailyCompute, dailyCosts, dailyInference, dailyMarketing, dailyOperating, dailyOverhead, dailyRevenue, modifiers, officeUpkeep, salaryTotal, valueCompany } from '../selectors.js';

/** Charge one simulated day of trading. */
export function postDaily(s) {
  const revenue = dailyRevenue(s);
  const compute = dailyCompute(s);
  const inference = dailyInference(s);
  const overhead = dailyOverhead(s);
  const marketing = dailyMarketing(s);
  const interest = s.debt * (s.debtRate || 0.008) / DAYS_PER_MONTH;
  s.cash += revenue - compute - inference - overhead - marketing - interest;
  s.monthly.revenue += revenue; s.monthly.compute += compute; s.monthly.inference += inference;
  s.monthly.marketing += marketing; s.monthly.overhead += overhead; s.monthly.interest += interest;
  return { revenue, compute, inference, overhead, marketing, interest };
}

/** Every 30 simulated days: payroll, interest, statements, board-adjacent signals. */
export function closeMonth(s) {
  const payroll = salaryTotal(s);
  s.cash -= payroll; s.monthly.payroll = payroll;
  ledger(s, 'Monthly payroll', -payroll, 'Payroll');
  if (s.debt > 0) { const interest = s.debt * (s.debtRate || 0.008); s.cash -= interest; ledger(s, 'Monthly interest payment', -interest, 'Interest'); }
  const expenses = s.monthly.compute + s.monthly.inference + s.monthly.payroll + s.monthly.overhead + s.monthly.marketing + s.monthly.interest;
  s.statements.unshift({
    month: s.day / DAYS_PER_MONTH, ...s.monthly, expenses,
    grossProfit: s.monthly.revenue - s.monthly.compute - s.monthly.inference,
    operatingProfit: s.monthly.revenue - s.monthly.compute - s.monthly.inference - s.monthly.payroll - s.monthly.overhead - s.monthly.marketing,
    profit: s.monthly.revenue - expenses,
  });
  s.statements = s.statements.slice(0, 36);
  const profitable = s.statements[0].profit > 0;
  s.counters.profitableMonths = profitable ? s.counters.profitableMonths + 1 : 0;
  s.monthly = { revenue: 0, compute: 0, inference: 0, payroll: 0, marketing: 0, overhead: 0, interest: 0 };
  if (s.day % 90 === 0) s.counters.revenueAnchor = s.statements[0].revenue;
  return s;
}

export { closeMonth as monthlyClose };
