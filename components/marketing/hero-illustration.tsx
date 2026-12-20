/** Stylized "monthly close" card stack built in CSS/SVG (SCR-1). Decorative. */
export function HeroIllustration() {
  const bars = [42, 58, 50, 66, 61, 78, 72, 88];
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-md">
      <div className="absolute -right-2 -top-4 h-full w-full rotate-3 rounded-[16px] border border-line bg-white/60" />
      <div className="relative rounded-[16px] border border-line bg-white p-6 shadow-[0_20px_60px_-30px_rgba(15,30,51,0.35)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-deep">Monthly close</span>
          <span className="rounded-full bg-green-tint px-2.5 py-0.5 text-xs font-medium text-green">Closed · Day 8</span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[
            ["Revenue", "$1.24M"],
            ["Gross margin", "38.6%"],
            ["Cash", "$412K"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-sand p-3">
              <div className="text-[11px] text-slate">{k}</div>
              <div className="tabular mt-1 font-display text-lg text-ink">{v}</div>
            </div>
          ))}
        </div>
        <svg viewBox="0 0 320 120" className="mt-5 w-full">
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1="0" x2="320" y1={20 + i * 30} y2={20 + i * 30} stroke="var(--line)" strokeWidth="1" />
          ))}
          {bars.map((h, i) => (
            <rect key={i} x={10 + i * 39} y={110 - h} width="22" height={h} rx="3" fill={i === bars.length - 1 ? "var(--green)" : "var(--sand-deep)"} />
          ))}
          <polyline
            points={bars.map((h, i) => `${21 + i * 39},${104 - h}`).join(" ")}
            fill="none"
            stroke="var(--brass)"
            strokeWidth="2"
          />
        </svg>
        <ul className="mt-5 space-y-2 text-sm">
          {["Bank & cards reconciled", "Accruals & prepaids booked", "Reporting package sent"].map((t) => (
            <li key={t} className="flex items-center gap-2 text-ink">
              <span className="inline-flex size-4 items-center justify-center rounded-full bg-green text-[10px] text-white">✓</span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
