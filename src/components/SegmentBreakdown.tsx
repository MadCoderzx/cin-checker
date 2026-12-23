import type { IssuePosition, ParseResult, Segment } from "../lib/types";

function issueAffectsCharacter(position: IssuePosition, characterPosition: number): boolean {
  if (position === "length") return false;
  if (Array.isArray(position)) {
    return characterPosition >= position[0] && characterPosition <= position[1];
  }
  return position === characterPosition;
}

function characterIsInvalid(result: ParseResult, segment: Segment, position: number): boolean {
  return result.errors.some((error) => {
    if (error.code === "cin-length" || error.code === "llpin-length") return false;
    if (!issueAffectsCharacter(error.position, position)) return false;

    const character = Array.from(segment.value)[position - segment.position[0]];
    if (error.code === "industry-code" || error.code === "year-format") {
      return !/^\d$/.test(character ?? "");
    }
    if (error.code === "registration-number" || error.code === "llpin-registration-number") {
      return !/^\d$/.test(character ?? "");
    }
    if (error.code === "llpin-prefix") return !/^[A-Z]$/.test(character ?? "");
    if (error.code === "listing-code") return character !== "L" && character !== "U";
    if (error.code === "llpin-missing-hyphen" || error.code === "llpin-misplaced-hyphen") {
      return character !== "-";
    }

    return true;
  });
}

interface SegmentBreakdownProps {
  result: ParseResult;
}

export function SegmentBreakdown({ result }: SegmentBreakdownProps) {
  return (
    <div className="segment-breakdown">
      <div className="segment-breakdown-heading">
        <div>
          <p className="section-kicker">Character map</p>
          <h3>Read the segments</h3>
        </div>
        <p>Positions are counted from the first character.</p>
      </div>
      <div className="segment-grid">
        {result.segments.map((segment) => (
          <section
            className={`segment-card${segment.valid ? "" : " segment-card--invalid"}`}
            key={`${segment.name}-${segment.position[0]}`}
            aria-label={`${segment.name}, positions ${segment.position.join(" to ")}`}
          >
            <div className="segment-card-top">
              <span className="segment-position">
                {String(segment.position[0]).padStart(2, "0")}
                {segment.position[0] !== segment.position[1] &&
                  `–${String(segment.position[1]).padStart(2, "0")}`}
              </span>
              <span>{segment.name}</span>
            </div>
            <code className="segment-value" aria-label={segment.value}>
              {Array.from(segment.value).map((character, index) => {
                const position = segment.position[0] + index;
                const invalid = characterIsInvalid(result, segment, position);
                return (
                  <span
                    className={invalid ? "character-invalid" : ""}
                    key={`${position}-${index}`}
                    aria-label={invalid ? `${character}, invalid character` : character}
                  >
                    {character}
                  </span>
                );
              })}
            </code>
          </section>
        ))}
      </div>
      {result.segments.length === 0 && (
        <p className="no-segments">A segment map is unavailable for this input.</p>
      )}
    </div>
  );
}
