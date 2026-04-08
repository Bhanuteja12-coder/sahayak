function AuthPanel({ mode, onModeChange, form, onChange, onSubmit, loading, message }) {
  return (
    <section className="panel panel--auth">
      <div className="panel__heading">
        <span className="panel__eyebrow">Access</span>
        <h2>{mode === "login" ? "Sign in" : "Create account"}</h2>
      </div>

      <div className="auth-switch">
        <button className={mode === "login" ? "chip chip--active" : "chip"} type="button" onClick={() => onModeChange("login")}>
          Login
        </button>
        <button className={mode === "register" ? "chip chip--active" : "chip"} type="button" onClick={() => onModeChange("register")}>
          Register
        </button>
      </div>

      <form className="auth-form" onSubmit={onSubmit}>
        <label>
          Username
          <input name="username" value={form.username} onChange={onChange} required />
        </label>

        {mode === "register" ? (
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={onChange} required />
          </label>
        ) : null}

        <label>
          Password
          <input name="password" type="password" value={form.password} onChange={onChange} required minLength="8" />
        </label>

        <button className="button button--primary" type="submit" disabled={loading}>
          {loading ? "Working..." : mode === "login" ? "Login" : "Register"}
        </button>
      </form>

      {message ? <p className="helper-text">{message}</p> : null}
    </section>
  );
}

export default AuthPanel;