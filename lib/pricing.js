// MakeMerch — pricing engine. CAD, retail from supplier base cost + margin + bulk tiers.
// Tax is an estimate — GST/HST/PST vary by province and supplier; the site always says
// so, and it is never presented as a final tax figure.

export const TAX = {
  label: "GST/HST/PST",
  note: "Tax estimate shown before checkout — varies by province and item. Final tax is confirmed at checkout.",
  rate: 0.13, // HST-like estimate for default display; never presented as final
};

export function money(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function moneyCAD(cad) {
  return `$${cad.toFixed(2)} CAD`;
}

export function estimateTax(subtotal) {
  return Math.round(subtotal * TAX.rate * 100) / 100;
}

export function provinceList() {
  return [
    "Alberta", "British Columbia", "Manitoba", "New Brunswick", "Newfoundland and Labrador",
    "Northwest Territories", "Nova Scotia", "Nunavut", "Ontario", "Prince Edward Island",
    "Quebec", "Saskatchewan", "Yukon",
  ];
}
