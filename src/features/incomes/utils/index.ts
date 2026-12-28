export {
  getIncomeCategoryLabel,
  getIncomeOriginLabel,
  parseIncomeForm,
} from './form';
export type {
  BorrowedLoanPayload,
  IncomeFieldErrors,
  IncomeFormPayload,
  IncomeFormPayloadResult,
  IncomeFormParseContext,
  IncomeFormValues,
  IncomeRegistro,
  RecoveryLoanPayload,
} from './form';
export { calculateMonthlyFlows, summarizeIncomes } from './summary';
export type { IncomeSummary, MonthlyFlows } from './summary';
