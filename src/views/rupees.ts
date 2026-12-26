// 89.5 becomes ₹89.50 and 40 becomes ₹40. Rounding also hides that 3 × 0.1 is not exactly 0.3 for a computer.
export function rupees(amount: number): string {
  const rounded = amount.toFixed(2);
  return `₹${rounded.endsWith('.00') ? rounded.slice(0, -3) : rounded}`;
}
