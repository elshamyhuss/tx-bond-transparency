export const metadata = { title: "Frequently asked questions" };

const QA: [string, string][] = [
  ["What is the difference between M&O and I&S tax rates?", "The maintenance and operations (M&O) rate pays for day-to-day costs such as salaries and utilities. The interest and sinking (I&S) rate pays principal and interest on bonds that voters approved. Both are set per $100 of taxable property value."],
  ["Why does the fiscal year differ from the tax year?", "Texas school fiscal years run from September 1 to August 31 and are named for the year they end. The tax rate adopted in tax year 2024 funds fiscal year 2025. This site always shows both."],
  ["When are bond elections held?", "On the uniform election dates in May or November. Elections to approve an M&O rate above the voter-approval rate (VATREs) are held in November."],
  ["Do charter schools hold bond elections?", "No. Open-enrollment charter schools can issue bonds without an election. They report each bond and how the proceeds are used, coded to the state's Financial Accountability System Resource Guide."],
  ["Some figures say “awaiting LEA confirmation”. What does that mean?", "To save LEAs time, prior-year figures are pre-loaded from state agency files. They are shown as unconfirmed until the LEA confirms or corrects them."],
  ["I think a figure is wrong. What can I do?", "Open the LEA's page and choose “Propose a correction”. You will get a tracking code to follow the review."],
];

export default function Faq() {
  return (
    <>
      <h1>Frequently asked questions</h1>
      <div className="usa-accordion usa-accordion--bordered">
        {QA.map(([q, a], i) => (
          <details key={i} className="margin-bottom-1"><summary className="usa-accordion__button text-left" style={{ backgroundImage: "none" }}>{q}</summary><div className="usa-accordion__content"><p>{a}</p></div></details>
        ))}
      </div>
    </>
  );
}
