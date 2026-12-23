export function formatConfusionHint(value: string, expected: "digit" | "letter"): string {
  const hints: string[] = [];
  if (expected === "digit") {
    if (/O/u.test(value)) hints.push("O/0");
    if (/I/u.test(value)) hints.push("I/1");
  } else {
    if (/0/u.test(value)) hints.push("O/0");
    if (/1/u.test(value)) hints.push("I/1");
  }
  return hints.length
    ? ` Check for a possible ${hints.join(" or ")} mix-up; no correction was made.`
    : "";
}
