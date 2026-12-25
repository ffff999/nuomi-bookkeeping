/**
 * Integer-cents currency utilities to prevent JS floating-point drift.
 */

export function yuanToCents(value: string | number): number {
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function formatCents(cents: number, options?: { trimZero?: boolean }): string {
  const abs = Math.abs(cents);
  const fixed = (abs / 100).toFixed(2);
  const formatted = options?.trimZero ? fixed.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') : fixed;
  return cents < 0 ? `-${formatted}` : formatted;
}

export function formatCentsWithComma(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absYuan = Math.abs(cents) / 100;
  return (
    sign +
    absYuan.toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/**
 * Safely evaluates simple addition/subtraction calculator expressions (e.g. "18.5+6-2").
 * Never uses eval(). Returns cents or null if invalid.
 */
export function evaluateExpressionToCents(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, '');
  if (!cleaned) return 0;
  if (!/^[0-9.+-]+$/.test(cleaned)) return null;

  // Tokenize by + and -
  const tokens = cleaned.match(/[+-]?[0-9]*\.?[0-9]+/g);
  if (!tokens) return null;

  let totalCents = 0;
  for (const token of tokens) {
    const val = parseFloat(token);
    if (!Number.isFinite(val)) return null;
    totalCents += Math.round(val * 100);
  }
  return totalCents;
}

export function hasPendingOperator(expr: string): boolean {
  return /[+-]/.test(expr.slice(1));
}
