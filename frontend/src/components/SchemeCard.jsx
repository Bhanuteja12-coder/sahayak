function SchemeCard({ scheme, onApply, onEdit, onDelete, onSaveToggle, admin = false, saved = false, saveDisabled = false }) {
  return (
    <article className="scheme-card">
      <div className="scheme-card__top">
        <div>
          <span className="scheme-card__eyebrow">Government scheme</span>
          <h3>{scheme.name}</h3>
        </div>
        {scheme.is_recommended ? <span className="badge badge--accent">Recommended</span> : null}
      </div>

      <p className="scheme-card__description">{scheme.description}</p>

      <div className="scheme-card__facts">
        <div>
          <span>Benefit</span>
          <strong>{scheme.benefit_amount}</strong>
        </div>
        <div>
          <span>Eligibility</span>
          <strong>{scheme.eligibility_criteria}</strong>
        </div>
        <div>
          <span>Documents</span>
          <strong>{scheme.required_documents}</strong>
        </div>
      </div>

      <a className="scheme-card__link" href={scheme.official_url} target="_blank" rel="noreferrer noopener">
        Official site
      </a>

      <div className="scheme-card__actions">
        <button className="button button--primary" type="button" onClick={() => onApply(scheme.official_url)}>
          Apply now
        </button>
        {onSaveToggle ? (
          <button className="button button--ghost" type="button" onClick={() => onSaveToggle(scheme.id)} disabled={saveDisabled}>
            {saved ? "Saved" : "Save scheme"}
          </button>
        ) : null}
        {admin ? (
          <div className="scheme-card__admin-actions">
            <button className="button button--ghost" type="button" onClick={() => onEdit(scheme)}>
              Edit
            </button>
            <button className="button button--danger" type="button" onClick={() => onDelete(scheme.id)}>
              Delete
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default SchemeCard;