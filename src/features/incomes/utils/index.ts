export { parseIncomeForm } from './form';
export type {
  BorrowedLoanPayload,
  IncomeFieldErrors,
  IncomeFormPayload,
  IncomeFormParseContext,
  IncomeFormPayloadResult,
  IncomeFormValues,
  IncomeRegistro,
  RecoveryLoanPayload,
} from './form';
export {
  getIncomeCategoryLabel,
  getIncomeOriginExportLabel,
  getIncomeOriginLabel,
} from './labels';
export {
  deriveIncomeCategorySnapshot,
  getIncomeCategoryOrigin,
  resolveIncomeClassification,
} from './category';
export type {
  IncomeCategorySnapshot,
  IncomeClassification,
  IncomeClassificationSource,
} from './category';
export { calculateMonthlyFlows, summarizeIncomes } from './summary';
export type { IncomeSummary, MonthlyFlows } from './summary';
