// Reusable number formatters shared by chart components & task pages.
export const inr = (v) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);

export const count = (v) => Number(v).toLocaleString("en-IN");

export const percent = (v) => `${v}%`;