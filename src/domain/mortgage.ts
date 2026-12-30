export interface MortgageInput {
  price: number;
  downPaymentPercent: number;
  annualInterestRate: number;
  loanTermYears: number;
  annualPropertyTax: number;
  annualInsurance: number;
  hoaFeeMonthly: number;
}

export interface MortgageBreakdown {
  homePrice: number;
  downPaymentAmount: number;
  downPaymentPercent: number;
  loanAmount: number;
  principalAndInterest: number;
  monthlyPropertyTax: number;
  monthlyInsurance: number;
  monthlyHoa: number;
  totalMonthly: number;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateMortgage(input: MortgageInput): MortgageBreakdown {
  const homePrice = Math.max(0, Number.isFinite(input.price) ? input.price : 0);
  const downPaymentPercent = clamp(input.downPaymentPercent, 0, 90);
  const annualRate = clamp(input.annualInterestRate, 0, 15);
  const loanTermYears = clamp(input.loanTermYears, 1, 40);

  const downPaymentAmount = homePrice * (downPaymentPercent / 100);
  const loanAmount = Math.max(0, homePrice - downPaymentAmount);
  const totalPayments = Math.round(loanTermYears * 12);

  let principalAndInterest = 0;
  if (loanAmount > 0 && totalPayments > 0) {
    if (annualRate === 0) {
      principalAndInterest = loanAmount / totalPayments;
    } else {
      const monthlyRate = annualRate / 100 / 12;
      const factor = Math.pow(1 + monthlyRate, totalPayments);
      const denominator = factor - 1;
      principalAndInterest =
        denominator > 0 ? (loanAmount * (monthlyRate * factor)) / denominator : loanAmount / totalPayments;
    }
  }

  const monthlyPropertyTax = Math.max(0, Number.isFinite(input.annualPropertyTax) ? input.annualPropertyTax : 0) / 12;
  const monthlyInsurance = Math.max(0, Number.isFinite(input.annualInsurance) ? input.annualInsurance : 0) / 12;
  const monthlyHoa = Math.max(0, Number.isFinite(input.hoaFeeMonthly) ? input.hoaFeeMonthly : 0);

  const totalMonthly = principalAndInterest + monthlyPropertyTax + monthlyInsurance + monthlyHoa;

  return {
    homePrice,
    downPaymentAmount,
    downPaymentPercent,
    loanAmount,
    principalAndInterest: Number.isFinite(principalAndInterest) ? principalAndInterest : 0,
    monthlyPropertyTax: Number.isFinite(monthlyPropertyTax) ? monthlyPropertyTax : 0,
    monthlyInsurance: Number.isFinite(monthlyInsurance) ? monthlyInsurance : 0,
    monthlyHoa: Number.isFinite(monthlyHoa) ? monthlyHoa : 0,
    totalMonthly: Number.isFinite(totalMonthly) ? totalMonthly : 0,
  };
}

export function estimateDefaultMonthlyPayment(listing: {
  price: number;
  annualPropertyTax: number;
  annualInsuranceEstimate: number;
  hoaFeeMonthly: number;
}): number {
  return calculateMortgage({
    price: listing.price,
    downPaymentPercent: 20,
    annualInterestRate: 6.5,
    loanTermYears: 30,
    annualPropertyTax: listing.annualPropertyTax,
    annualInsurance: listing.annualInsuranceEstimate,
    hoaFeeMonthly: listing.hoaFeeMonthly,
  }).totalMonthly;
}
