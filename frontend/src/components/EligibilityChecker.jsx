function EligibilityChecker({ form, onChange, onSubmit, loading, result }) {
  const results = result?.results || result?.matched_schemes || [];

  return (
    <section className="panel">
      <div className="panel__heading">
        <span className="panel__eyebrow">Eligibility checker</span>
        <h2>Check if you qualify</h2>
      </div>

      <form className="form-grid" onSubmit={onSubmit}>
        <label>
          Age
          <input name="age" type="number" min="0" value={form.age} onChange={onChange} required />
        </label>
        <label>
          Annual income
          <input name="annualIncome" type="number" min="0" value={form.annualIncome} onChange={onChange} required />
        </label>
        <label>
          Occupation
          <input name="occupation" value={form.occupation} onChange={onChange} placeholder="farmer, student, salaried" required />
        </label>
        <label>
          Category
          <input name="category" value={form.category} onChange={onChange} placeholder="general, obc, sc, st" required />
        </label>
        <label>
          Location
          <input name="location" value={form.location} onChange={onChange} placeholder="urban, rural, semi-urban" required />
        </label>
        <label>
          Gender
          <input name="gender" value={form.gender} onChange={onChange} placeholder="male, female, other" required />
        </label>

        <div className="form-grid__full">
          <button className="button button--primary" type="submit" disabled={loading}>
            {loading ? "Checking..." : "Check eligibility"}
          </button>
        </div>
      </form>

      {result ? (
        <div className={result.eligible || result.top_match ? "result result--success" : "result result--warning"}>
          <strong>{result.message || result.top_match?.scheme?.name || "Eligibility summary"}</strong>
          {results.length ? (
            <div className="result__list">
              {results.map((item) => (
                <div key={item.scheme.id} className="result__item result__item--stacked">
                  <div className="result__item-head">
                    <span>{item.scheme.name}</span>
                    <small>{item.match_score ? `${item.match_score}% match` : item.scheme.benefit_amount}</small>
                  </div>
                  <p>{item.scheme.description}</p>
                  <div className="result__meta">
                    <span className={`status-pill status-pill--${item.readiness}`}>{item.readiness.replace(/-/g, " ")}</span>
                    <span>{item.document_tracker?.summary}</span>
                  </div>
                  {item.reasons?.length ? (
                    <ul className="result__reasons">
                      {item.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  ) : null}
                  {item.document_tracker?.documents?.length ? (
                    <div className="doc-checklist">
                      {item.document_tracker.documents.map((doc) => (
                        <div key={doc.name} className="doc-checklist__item">
                          <span>{doc.name}</span>
                          <small>{doc.category.join(" • ")}</small>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export default EligibilityChecker;