const RESTRICTED_ACCOUNTING_TERMS =
  /\b(payroll|tax|invoice|margin|accounting|salary|reserve|labor|overtime|unit cost|supplier cost)\b/i;

export function isRestrictedAccountingQuestion(question: string): boolean {
  return RESTRICTED_ACCOUNTING_TERMS.test(question);
}
