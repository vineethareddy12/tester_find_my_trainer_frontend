export function formatPaymentAmount(currency: string, amount: string | number) {
  const decimals = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  return currency + ' ' + decimals.format(Number(amount));
}
