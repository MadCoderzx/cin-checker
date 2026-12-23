export function EmptyState() {
  return (
    <section className="empty-state" aria-labelledby="empty-heading">
      <div className="empty-mark" aria-hidden="true">
        <span>FS</span>
        <i />
      </div>
      <div className="empty-copy">
        <p className="section-kicker">A guide to the identifier</p>
        <h2 id="empty-heading">A clear read on every character.</h2>
        <p>
          Read the structure of a Company Identification Number or Limited Liability Partnership
          Identification Number, one field at a time.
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
