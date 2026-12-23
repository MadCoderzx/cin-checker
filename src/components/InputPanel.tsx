interface InputPanelProps {
  value: string;
  feedback: { message: string; tone: "prompt" | "limit" | "success" } | null;
  onChange: (value: string) => void;
  onCheck: () => void;
  onClear: () => void;
  onExample: () => void;
}

export function InputPanel({
  value,
  feedback,
  onChange,
  onCheck,
  onClear,
  onExample,
}: InputPanelProps) {
  return (
    <section className="input-panel" aria-labelledby="input-heading">
      <div className="section-kicker">
        <span className="kicker-index">01</span>
        <span>Start with the identifier</span>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onCheck();
        }}
      >
        <div className="input-heading-row">
          <div>
            <h2 id="input-heading">Paste your CINs or LLPINs</h2>
            <p className="input-description">
              One per line, or separate entries with a comma, semicolon, or tab.
            </p>
          </div>
          <span className="input-counter" aria-label={`${value.length} characters`}>
            {value.length.toLocaleString()} <span>characters</span>
          </span>
        </div>
        <label className="visually-hidden" htmlFor="identifier-input">
          CIN or LLPIN identifiers
        </label>
        <textarea
          id="identifier-input"
          className="identifier-input"
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={"L17110MH1973PLC019786\nAAA-0001\nU17110KA2018OPC123456"}
          spellCheck={false}
          autoCapitalize="characters"
          aria-describedby="input-help"
        />
        <div className="input-bottom-row">
          <p id="input-help" className="input-help">
            Spaces are ignored. Original characters are never corrected.
          </p>
          <div className="input-actions">
            <button className="text-button" type="button" onClick={onExample}>
              <span aria-hidden="true">↗</span> Try an example
            </button>
            <button className="button button-primary" type="submit">
              Check identifiers <span aria-hidden="true">→</span>
            </button>
            <button className="button button-secondary" type="button" onClick={onClear}>
              Clear
            </button>
          </div>
        </div>
        <div className="input-trust-row">
          <span className="local-indicator" aria-hidden="true" />
          <span>
            Your entries stay in this browser. Format validation only — nothing is uploaded.
          </span>
        </div>
        {feedback && (
          <p
            className={`input-feedback input-feedback--${feedback.tone}`}
            role={feedback.tone === "limit" ? "alert" : "status"}
            aria-live={feedback.tone === "limit" ? "assertive" : "polite"}
          >
            <span aria-hidden="true">{feedback.tone === "limit" ? "!" : "i"}</span>
            {feedback.message}
          </p>
        )}
      </form>
    </section>
  );
}
