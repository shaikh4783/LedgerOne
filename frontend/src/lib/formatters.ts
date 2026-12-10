export function numberToIndianWords(num: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function twoDigits(n: number): string {
    if (n < 20) return ones[n];
    return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  }

  function threeDigits(n: number): string {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    let res = "";
    if (h > 0) res += ones[h] + " Hundred";
    if (rem > 0) res += (res ? " and " : "") + twoDigits(rem);
    return res;
  }

  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  if (integerPart === 0) return "Zero Rupees Only";

  const crore = Math.floor(integerPart / 10000000);
  let rem = integerPart % 10000000;
  const lakh = Math.floor(rem / 100000);
  rem = rem % 100000;
  const thousand = Math.floor(rem / 1000);
  rem = rem % 1000;

  const parts: string[] = [];
  if (crore > 0) parts.push(twoDigits(crore) + " Crore");
  if (lakh > 0) parts.push(twoDigits(lakh) + " Lakh");
  if (thousand > 0) parts.push(twoDigits(thousand) + " Thousand");
  if (rem > 0) parts.push(threeDigits(rem));

  let words = parts.join(" ") + " Rupees";
  if (decimalPart > 0) words += " and " + twoDigits(decimalPart) + " Paise";
  return words + " Only";
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(amount);
}
