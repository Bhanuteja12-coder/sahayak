import SchemeCard from "./SchemeCard";

function AdminStudio({ schemes, form, onChange, onSubmit, onEdit, onDelete, onReset, loading, onApply }) {
  return (
    <section className="panel panel--admin">
      <div className="panel__heading">
        <span className="panel__eyebrow">Admin panel</span>
        <h2>Manage scheme listings</h2>
      </div>

      <form className="admin-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <label>
            Scheme name
            <input name="name" value={form.name} onChange={onChange} required />
          </label>
          <label>
            Benefit amount
            <input name="benefit_amount" value={form.benefit_amount} onChange={onChange} required />
          </label>
          <label className="form-grid__full">
            Description
            <textarea name="description" value={form.description} onChange={onChange} rows="3" required />
          </label>
          <label className="form-grid__full">
            Eligibility criteria
            <textarea name="eligibility_criteria" value={form.eligibility_criteria} onChange={onChange} rows="3" required />
          </label>
          <label className="form-grid__full">
            Required documents
            <textarea name="required_documents" value={form.required_documents} onChange={onChange} rows="3" required />
          </label>
          <label className="form-grid__full">
            Official URL
            <input name="official_url" value={form.official_url} onChange={onChange} required />
          </label>
          <label>
            Age min
            <input name="age_min" type="number" value={form.age_min} onChange={onChange} min="0" required />
          </label>
          <label>
            Age max
            <input name="age_max" type="number" value={form.age_max} onChange={onChange} min="0" required />
          </label>
          <label>
            Income max
            <input name="income_max" type="number" value={form.income_max} onChange={onChange} min="0" required />
          </label>
          <label>
            Occupations
            <input name="occupations" value={form.occupations} onChange={onChange} placeholder="comma-separated" />
          </label>
          <label>
            Categories
            <input name="categories" value={form.categories} onChange={onChange} placeholder="comma-separated" />
          </label>
          <label>
            Locations
            <input name="locations" value={form.locations} onChange={onChange} placeholder="comma-separated" />
          </label>
          <label>
            Genders
            <input name="genders" value={form.genders} onChange={onChange} placeholder="comma-separated" />
          </label>
          <label className="toggle-field">
            <input name="is_recommended" type="checkbox" checked={form.is_recommended} onChange={onChange} />
            Recommended
          </label>
          <label className="toggle-field">
            <input name="is_active" type="checkbox" checked={form.is_active} onChange={onChange} />
            Active
          </label>
        </div>

        <div className="admin-form__actions">
          <button className="button button--primary" type="submit" disabled={loading}>
            {loading ? "Saving..." : form.id ? "Update scheme" : "Add scheme"}
          </button>
          <button className="button button--ghost" type="button" onClick={onReset}>
            Reset
          </button>
        </div>
      </form>

      <div className="admin-grid">
        {schemes.map((scheme) => (
          <SchemeCard
            key={scheme.id}
            scheme={scheme}
            onApply={onApply}
            onEdit={onEdit}
            onDelete={onDelete}
            admin
          />
        ))}
      </div>
    </section>
  );
}

export default AdminStudio;