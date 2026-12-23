export function EmptyState() {
  return (
    <section className="empty-state" aria-labelledby="empty-heading">
      <div className="empty-mark" aria-hidden="true">
        <span>FS</span>
        <i />
      </div>
      <div className="empty-copy">
        <p className="section-kicker">Format, not a registry search</p>
        <h2 id="empty-heading">A clear read on every character.</h2>
        <p>
          Check the structure of a Company Identification Number or Limited Liability Partnership
          Identification Number. This tool validates format only; it cannot confirm that an entity
          exists.
        </p>
      </div>
      <div className="format-reference" aria-label="Identifier format examples">
        <div className="format-reference-row">
          <span className="format-label">CIN</span>
          <code>L · 17110 · MH · 1973 · PLC · 019786</code>
        </div>
        <div className="format-reference-row">
          <span className="format-label">LLPIN</span>
          <code>AAA - 0001</code>
        </div>
      </div>
    </section>
  );
}
