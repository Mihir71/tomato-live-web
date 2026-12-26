// 89.5 becomes ₹89.50, 40 becomes ₹40, and 10000 becomes ₹10,000.
export const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
}).format;
