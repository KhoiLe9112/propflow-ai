"use client";

import { useMemo, useState } from "react";
import { calculateMortgage } from "@/domain/mortgage";
import type { Listing } from "@/domain/types";
import { cn, formatCurrency } from "@/lib/formatters";

const LOAN_TERMS = [10, 15, 20, 30] as const;

interface MortgageCalculatorProps {
  listing: Listing;
}

export function MortgageCalculator({ listing }: MortgageCalculatorProps) {
  const [downPercent, setDownPercent] = useState(20);
  const [interestRate, setInterestRate] = useState(6.5);
  const [loanTermYears, setLoanTermYears] = useState<number>(30);
  const [annualTax, setAnnualTax] = useState(listing.annualPropertyTax);
  const [annualInsurance, setAnnualInsurance] = useState(listing.annualInsuranceEstimate);

  const breakdown = useMemo(
    () =>
      calculateMortgage({
        price: listing.price,
        downPaymentPercent: downPercent,
        annualInterestRate: interestRate,
        loanTermYears,
        annualPropertyTax: annualTax,
        annualInsurance,
        hoaFeeMonthly: listing.hoaFeeMonthly,
      }),
    [listing.price, listing.hoaFeeMonthly, downPercent, interestRate, loanTermYears, annualTax, annualInsurance],
  );

  // SVG donut math
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(breakdown.totalMonthly, 1);

  const segments = [
    {
      label: "Principal & Interest",
      amount: breakdown.principalAndInterest,
      color: "var(--chart-pi)",
    },
    {
      label: "Property Tax",
      amount: breakdown.monthlyPropertyTax,
      color: "var(--chart-tax)",
    },
    {
      label: "Home Insurance",
      amount: breakdown.monthlyInsurance,
      color: "var(--chart-ins)",
    },
    {
      label: "HOA Fee",
      amount: breakdown.monthlyHoa,
      color: "var(--chart-hoa)",
    },
  ];

  let runningOffset = 0;
  const donutArcs = segments.map((seg) => {
    const share = seg.amount / total;
    const dashLength = share * circumference;
    const arc = {
      ...seg,
      sharePct: breakdown.totalMonthly > 0 ? Math.round(share * 100) : 0,
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset: -runningOffset,
    };
    runningOffset += dashLength;
    return arc;
  });

  return (
    <section
      id="mortgage-calculator"
      aria-labelledby="mortgage-heading"
      className="rounded-2xl border border-line bg-page p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 id="mortgage-heading" className="font-display text-lg font-bold text-ink-primary">
            Mortgage Calculator
          </h3>
          <p className="text-xs text-ink-secondary">
            Real-time estimate with safe 0% APR and 0%–90% down payment handling
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Loan Amount
          </p>
          <p className="font-display text-sm font-bold text-ink-primary tabular-nums-lining">
            {formatCurrency(breakdown.loanAmount)}
          </p>
        </div>
      </div>

      {/* Top Summary: Donut + Legend */}
      <div className="mt-5 grid items-center gap-5 sm:grid-cols-[160px_1fr]">
        <div className="relative mx-auto h-36 w-36 shrink-0">
          <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" role="img" aria-label="Monthly payment breakdown chart">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="var(--chart-track)"
              strokeWidth="16"
            />
            {donutArcs.map((arc) =>
              arc.amount > 0 ? (
                <circle
                  key={arc.label}
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="16"
                  strokeDasharray={arc.dashArray}
                  strokeDashoffset={arc.dashOffset}
                />
              ) : null,
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              Est. / mo
            </span>
            <span className="font-display text-xl font-extrabold text-ink-primary tabular-nums-lining">
              {formatCurrency(breakdown.totalMonthly)}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {donutArcs.map((seg) => (
            <div key={seg.label} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 text-ink-secondary">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span>{seg.label}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums-lining">
                <span className="text-xs text-ink-muted">{seg.sharePct}%</span>
                <span className="w-20 text-right font-semibold text-ink-primary">
                  {formatCurrency(seg.amount)}
                </span>
              </div>
            </div>
          ))}
          {listing.hoaFeeMonthly === 0 && (
            <p className="text-[11px] text-ink-muted">No HOA ($0/mo) for this property.</p>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {/* Down Payment */}
        <div>
          <div className="flex items-center justify-between text-xs font-semibold">
            <label htmlFor="calc-down-range" className="text-ink-primary">
              Down Payment
            </label>
            <span className="text-ink-secondary tabular-nums-lining">
              {downPercent}% ({formatCurrency(breakdown.downPaymentAmount)})
            </span>
          </div>
          <input
            id="calc-down-range"
            name="downPaymentPercent"
            type="range"
            min={0}
            max={90}
            step={1}
            value={downPercent}
            onChange={(e) => setDownPercent(Number(e.target.value))}
            className="pf-range mt-2.5"
          />
          <div className="mt-1 flex justify-between text-[11px] text-ink-muted tabular-nums-lining">
            <span>0%</span>
            <span>90%</span>
          </div>
        </div>

        {/* Interest Rate */}
        <div>
          <div className="flex items-center justify-between text-xs font-semibold">
            <label htmlFor="calc-apr-range" className="text-ink-primary">
              Interest Rate (APR)
            </label>
            <span className="text-ink-secondary tabular-nums-lining">
              {interestRate.toFixed(3).replace(/\.?0+$/, "")}%
            </span>
          </div>
          <input
            id="calc-apr-range"
            name="interestRate"
            type="range"
            min={0}
            max={15}
            step={0.125}
            value={interestRate}
            onChange={(e) => setInterestRate(Number(e.target.value))}
            className="pf-range mt-2.5"
          />
          <div className="mt-1 flex justify-between text-[11px] text-ink-muted tabular-nums-lining">
            <span>0%</span>
            <span>15%</span>
          </div>
        </div>
      </div>

      {/* Loan Term + Tax/Insurance inputs */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-ink-primary">Loan Term</p>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {LOAN_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                aria-pressed={loanTermYears === term}
                onClick={() => setLoanTermYears(term)}
                className={cn(
                  "h-9 rounded-full border text-xs font-semibold transition tabular-nums-lining",
                  loanTermYears === term
                    ? "border-primary bg-primary text-[var(--on-primary)]"
                    : "border-line-strong bg-card text-ink-primary hover:bg-sunken",
                )}
              >
                {term}y
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="calc-tax" className="text-xs font-semibold text-ink-primary">
              Property Tax / yr
            </label>
            <input
              id="calc-tax"
              name="annualPropertyTax"
              type="number"
              min={0}
              step={100}
              value={annualTax}
              onChange={(e) => setAnnualTax(Math.max(0, Number(e.target.value) || 0))}
              className="mt-2 h-9 w-full rounded-lg border border-line-strong bg-card px-2.5 text-xs font-semibold text-ink-primary tabular-nums-lining focus:border-line-focus focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="calc-ins" className="text-xs font-semibold text-ink-primary">
              Insurance / yr
            </label>
            <input
              id="calc-ins"
              name="annualInsurance"
              type="number"
              min={0}
              step={50}
              value={annualInsurance}
              onChange={(e) => setAnnualInsurance(Math.max(0, Number(e.target.value) || 0))}
              className="mt-2 h-9 w-full rounded-lg border border-line-strong bg-card px-2.5 text-xs font-semibold text-ink-primary tabular-nums-lining focus:border-line-focus focus:outline-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
