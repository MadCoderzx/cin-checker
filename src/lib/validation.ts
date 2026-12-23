export function formatConfusionHint(value: string): string {
  const hints: string[] = [];
  if (/[O0]/i.test(value)) hints.push("O/0");
  if (/[I1]/i.test(value)) hints.push("I/1");
  return hints.length
    ? ` Check for a possible ${hints.join(" or ")} mix-up; no correction was made.`
    : "";
}
