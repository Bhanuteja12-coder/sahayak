import { useEffect, useRef, useState } from "react";
import api, { setAuthToken } from "./services/api";
import { defaultDashboard, defaultSchemes } from "./data/defaultSchemes";
import SchemeCard from "./components/SchemeCard";
import AuthPanel from "./components/AuthPanel";
import EligibilityChecker from "./components/EligibilityChecker";
import AdminStudio from "./components/AdminStudio";
import AssistantPanel from "./components/AssistantPanel";
import "./App.css";

const emptyAuthForm = {
  username: "",
  email: "",
  password: "",
};

const emptyEligibilityForm = {
  age: "21",
  annualIncome: "250000",
  occupation: "student",
  category: "general",
  location: "urban",
  gender: "female",
};

const emptySchemeForm = {
  id: null,
  name: "",
  description: "",
  benefit_amount: "",
  eligibility_criteria: "",
  required_documents: "",
  official_url: "",
  age_min: 0,
  age_max: 120,
  income_max: 0,
  occupations: "",
  categories: "",
  locations: "",
  genders: "",
  is_recommended: false,
  is_active: true,
};

function App() {
  const [schemes, setSchemes] = useState(defaultSchemes);
  const [dashboard, setDashboard] = useState(defaultDashboard);
  const [activeSection, setActiveSection] = useState("public");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [eligibilityForm, setEligibilityForm] = useState(emptyEligibilityForm);
  const [schemeForm, setSchemeForm] = useState(emptySchemeForm);
  const [message, setMessage] = useState("Connect with the backend to load live data.");
  const [authMessage, setAuthMessage] = useState("");
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [schemeSearchTerm, setSchemeSearchTerm] = useState("");
  const [assistantMessages, setAssistantMessages] = useState([
    { role: "assistant", text: "Ask me which scheme fits you, what documents you need, or whether you qualify." },
  ]);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const schemesSectionRef = useRef(null);
  const savedSectionRef = useRef(null);
  const assistantSectionRef = useRef(null);

  const isAuthenticated = Boolean(user);
  const isAdmin = user?.role === "admin";
  const savedSchemes = dashboard.saved_schemes || [];
  const savedSchemeIds = new Set(savedSchemes.map((item) => item.scheme.id));
  const savedSchemeCount = savedSchemes.length;

  const getSavedSchemeTags = (scheme) => {
    const rawTags = String(scheme.categories || "").split(",");
    return rawTags.map((tag) => tag.trim()).filter(Boolean).slice(0, 3);
  };

  const getSavedSchemeThumbnail = (scheme) => {
    const initials = String(scheme.name || "Scheme")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() || "S")
      .join("");

    return {
      initials,
      background: `linear-gradient(135deg, ${scheme.id % 2 === 0 ? "#0f4c81" : "#0f766e"}, ${scheme.id % 3 === 0 ? "#1d75cf" : "#38bdf8"})`,
    };
  };

  useEffect(() => {
    const token = localStorage.getItem("sahayak_access_token");
    if (token) {
      setAuthToken(token);
    }

    const storedUser = localStorage.getItem("sahayak_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
      setActiveSection("dashboard");
    }

    const loadData = async () => {
      try {
        const [healthResponse, dashboardResponse, schemesResponse] = await Promise.all([
          api.get("/"),
          api.get("/dashboard/"),
          api.get("/schemes/"),
        ]);

        setMessage(healthResponse.data.message);
        setDashboard(dashboardResponse.data);
        setSchemes(schemesResponse.data);
      } catch {
        setMessage("Backend is unreachable right now. Showing seeded demo data.");
        setDashboard(defaultDashboard);
        setSchemes(defaultSchemes);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      if (!localStorage.getItem("sahayak_access_token")) {
        return;
      }

      try {
        const response = await api.get("/auth/me/");
        setUser(response.data);
        setActiveSection("dashboard");
        localStorage.setItem("sahayak_user", JSON.stringify(response.data));
      } catch {
        localStorage.removeItem("sahayak_access_token");
        localStorage.removeItem("sahayak_refresh_token");
        localStorage.removeItem("sahayak_user");
        setAuthToken(null);
        setUser(null);
      }
    };

    loadProfile();
  }, []);

  useEffect(() => {
    if (activeSection === "schemes") {
      schemesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (activeSection === "saved") {
      savedSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (activeSection === "assistant") {
      assistantSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeSection]);

  const refreshDashboard = async () => {
    const [dashboardResponse, schemesResponse] = await Promise.all([api.get("/dashboard/"), api.get("/schemes/")]);
    setDashboard(dashboardResponse.data);
    setSchemes(schemesResponse.data);
  };

  const refreshSavedSchemes = async () => {
    if (!isAuthenticated) {
      return;
    }

    const response = await api.get("/saved-schemes/");
    setDashboard((current) => ({ ...current, saved_schemes: response.data }));
  };

  const currentProfilePayload = () => ({
    age: Number(eligibilityForm.age),
    annual_income: Number(eligibilityForm.annualIncome),
    occupation: eligibilityForm.occupation,
    category: eligibilityForm.category,
    location: eligibilityForm.location,
    gender: eligibilityForm.gender,
  });

  const handleAuthChange = (event) => {
    const { name, value } = event.target;
    setAuthForm((current) => ({ ...current, [name]: value }));
  };

  const handleEligibilityChange = (event) => {
    const { name, value } = event.target;
    setEligibilityForm((current) => ({ ...current, [name]: value }));
  };

  const handleSchemeChange = (event) => {
    const { name, type, checked, value } = event.target;
    setSchemeForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setAuthMessage("");

    try {
      if (authMode === "login") {
        const response = await api.post("/auth/login/", {
          username: authForm.username,
          password: authForm.password,
        });

        localStorage.setItem("sahayak_access_token", response.data.access);
        localStorage.setItem("sahayak_refresh_token", response.data.refresh);
        localStorage.setItem("sahayak_user", JSON.stringify(response.data.user));
        setAuthToken(response.data.access);
        setUser(response.data.user);
        setActiveSection("dashboard");
        setAuthMessage(`Welcome back, ${response.data.user.name}.`);
      } else {
        await api.post("/auth/register/", {
          username: authForm.username,
          email: authForm.email,
          password: authForm.password,
        });
        setAuthMessage("Account created. You can log in now.");
        setAuthMode("login");
        setActiveSection("login");
      }

      setAuthForm(emptyAuthForm);
    } catch (error) {
      setAuthMessage(error.response?.data?.detail || error.response?.data?.role || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleEligibilitySubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await api.post("/eligibility/report/", currentProfilePayload());
      setEligibilityResult(response.data);
      setActiveSection(isAuthenticated ? "eligibility" : "login");
    } catch {
      setEligibilityResult({ eligible: false, message: "Eligibility report failed. Try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleAssistantInput = (event) => {
    setAssistantInput(event.target.value);
  };

  const sendAssistantMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }

    const userMessage = { role: "user", text: trimmed };
    setAssistantMessages((current) => [...current, userMessage]);
    setAssistantInput("");
    setAssistantLoading(true);

    try {
      const response = await api.post("/assistant/chat/", {
        message: trimmed,
        ...currentProfilePayload(),
      });

      setAssistantMessages((current) => [...current, { role: "assistant", text: response.data.message }]);
      if (response.data.suggested_scheme?.scheme) {
        setEligibilityResult((current) => current || { top_match: response.data.suggested_scheme });
      }
    } catch {
      setAssistantMessages((current) => [...current, { role: "assistant", text: "I could not answer that just now. Try rephrasing the question." }]);
    } finally {
      setAssistantLoading(false);
    }
  };

  const handleAssistantSubmit = async (event) => {
    event.preventDefault();
    await sendAssistantMessage(assistantInput);
  };

  const handleQuickPrompt = async (prompt) => {
    await sendAssistantMessage(prompt);
  };

  const handleApply = (officialUrl) => {
    window.open(officialUrl, "_blank", "noopener,noreferrer");
  };

  const schemesToDisplay = schemes.length ? schemes : defaultSchemes;
  const normalizedSchemeSearchTerm = schemeSearchTerm.trim().toLowerCase();
  const filteredSchemes = schemesToDisplay.filter((scheme) => {
    if (!normalizedSchemeSearchTerm) {
      return true;
    }

    const searchableText = [
      scheme.name,
      scheme.description,
      scheme.eligibility_criteria,
      scheme.benefit_amount,
      scheme.categories,
      scheme.occupations,
      scheme.locations,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchableText.includes(normalizedSchemeSearchTerm);
  });

  const handleSaveToggle = async (schemeId) => {
    if (!isAuthenticated) {
      setActiveSection("login");
      setAuthMessage("Please log in to save schemes.");
      return;
    }

    try {
      if (savedSchemeIds.has(schemeId)) {
        await api.delete(`/saved-schemes/${schemeId}/`);
      } else {
        await api.post("/saved-schemes/", { scheme_id: schemeId });
      }

      await refreshSavedSchemes();
      await refreshDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to update saved schemes.");
    }
  };

  const handleAdminEdit = (scheme) => {
    setSchemeForm({
      ...scheme,
      age_min: scheme.age_min ?? 0,
      age_max: scheme.age_max ?? 120,
      income_max: scheme.income_max ?? 0,
    });
    setActiveSection("admin");
  };

  const resetSchemeForm = () => setSchemeForm(emptySchemeForm);

  const handleSchemeSubmit = async (event) => {
    event.preventDefault();
    setAdminLoading(true);

    try {
      const payload = {
        ...schemeForm,
        age_min: Number(schemeForm.age_min),
        age_max: Number(schemeForm.age_max),
        income_max: Number(schemeForm.income_max),
      };

      if (schemeForm.id) {
        await api.put(`/schemes/${schemeForm.id}/`, payload);
      } else {
        await api.post("/schemes/", payload);
      }

      await refreshDashboard();
      resetSchemeForm();
      setMessage("Scheme catalog updated.");
    } catch (error) {
      setMessage(error.response?.data?.detail || "Unable to save the scheme.");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleSchemeDelete = async (schemeId) => {
    if (!window.confirm("Delete this scheme?")) {
      return;
    }

    setAdminLoading(true);
    try {
      await api.delete(`/schemes/${schemeId}/`);
      await refreshDashboard();
      if (schemeForm.id === schemeId) {
        resetSchemeForm();
      }
    } catch {
      setMessage("Unable to delete this scheme.");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("sahayak_access_token");
    localStorage.removeItem("sahayak_refresh_token");
    localStorage.removeItem("sahayak_user");
    setAuthToken(null);
    setUser(null);
    setAuthMessage("Logged out successfully.");
    setActiveSection("public");
    setAuthMode("login");
  };

  const navigationItems = isAuthenticated
    ? [
        { key: "dashboard", label: "Dashboard" },
        { key: "schemes", label: "Schemes" },
        { key: "saved", label: "Saved" },
        { key: "assistant", label: "AI Assistant" },
        { key: "eligibility", label: "Eligibility" },
        ...(isAdmin ? [{ key: "admin", label: "Admin" }] : []),
      ]
    : [
        { key: "schemes", label: "Schemes" },
        { key: "assistant", label: "AI Assistant" },
        { key: "login", label: "Login" },
        { key: "register", label: "Register" },
      ];

  const handleNavigation = (sectionKey) => {
    if (!isAuthenticated) {
      setAuthMode(sectionKey === "register" ? "register" : "login");
      setActiveSection(sectionKey);
      return;
    }

    setActiveSection(sectionKey);
  };

  const handleGoHome = () => {
    setActiveSection("public");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      <div className="page-glow page-glow--left" />
      <div className="page-glow page-glow--right" />

      <header className="hero">
        <nav className="topbar">
          <div>
            <button className="brand-mark" type="button" onClick={handleGoHome}>
              Sahayak
            </button>
            <p className="brand-subtitle">Government scheme discovery and eligibility portal</p>
          </div>

          <div className="topbar__actions">
            {navigationItems.map((item) => (
              <button
                key={item.key}
                className={activeSection === item.key ? "chip chip--active" : "chip"}
                type="button"
                onClick={() => handleNavigation(item.key)}
              >
                <span>{item.label}</span>
                {item.key === "saved" ? <span className="chip__count">{savedSchemeCount}</span> : null}
              </button>
            ))}
            {isAuthenticated ? (
              <button className="chip chip--outline" type="button" onClick={handleLogout}>
                Logout
              </button>
            ) : null}
          </div>
        </nav>

        <div className="hero__content">
          <div className="hero__copy">
            <span className="hero__eyebrow">Trusted scheme gateway</span>
            <h1>Discover the right welfare scheme and go straight to the official portal.</h1>
            <p>Sahayak brings scheme search, eligibility checks, saved options, and official application links into one focused dashboard.</p>

            <div className="hero__cta">
              <button className="button button--primary" type="button" onClick={() => handleNavigation(isAuthenticated ? "schemes" : "login")}>Browse schemes</button>
              <button className="button button--ghost" type="button" onClick={() => handleNavigation(isAuthenticated ? "eligibility" : "register")}>Verify eligibility</button>
            </div>

            <div className="mini-stats">
              <div>
                <strong>{dashboard.available_schemes?.length || schemes.length}</strong>
                <span>Schemes available</span>
              </div>
              <div>
                <strong>{dashboard.recommended_schemes?.length || 0}</strong>
                <span>Recommended matches</span>
              </div>
              <div>
                <strong>{isAuthenticated ? "Active" : "Guest"}</strong>
                <span>Access mode</span>
              </div>
            </div>
          </div>

          {!isAuthenticated ? (
            <AuthPanel
              mode={authMode}
              onModeChange={setAuthMode}
              form={authForm}
              onChange={handleAuthChange}
              onSubmit={handleAuthSubmit}
              loading={loading}
              message={authMessage}
            />
          ) : (
            <section className="panel panel--account panel--compact">
              <div className="panel__heading">
                <span className="panel__eyebrow">Signed in</span>
                <h2>{user?.name || "Your account"}</h2>
              </div>
              <p className="panel__note">Your dashboard, assistant, and scheme tools are unlocked.</p>
            </section>
          )}
        </div>
      </header>

      <main className="content">
        <section className="status-bar">
          <div>
            <span className="status-bar__label">API status</span>
            <strong>{message}</strong>
          </div>
          <div>
            <span className="status-bar__label">Access</span>
            <strong>{isAuthenticated ? `${user.name} (${user.role})` : "Guest access"}</strong>
          </div>
          {!isAuthenticated ? (
            <button className="button button--ghost" type="button" onClick={() => handleNavigation("login")}>Open login</button>
          ) : null}
        </section>

        {!isAuthenticated ? (
          <section className="public-hero panel">
            <div className="panel__heading">
              <span className="panel__eyebrow">Protected experience</span>
              <h2>Sign in to view your dashboard, scheme recommendations, and eligibility tools.</h2>
            </div>
            <div className="public-hero__grid">
              <article>
                <strong>Secure access</strong>
                <p>Your account gate keeps the dashboard private until login succeeds.</p>
              </article>
              <article>
                <strong>Public auth nav</strong>
                <p>Use Login and Register directly from the top navigation.</p>
              </article>
              <article>
                <strong>Professional account view</strong>
                <p>Once signed in, the interface becomes an account dashboard with working section tabs.</p>
              </article>
            </div>
          </section>
        ) : null}

        {isAuthenticated && activeSection === "dashboard" ? (
          <section className="dashboard-grid">
            <div className="panel">
              <div className="panel__heading">
                <span className="panel__eyebrow">Dashboard</span>
                <h2>Overview</h2>
              </div>

              <div className="tile-grid">
                <article className="tile">
                  <span>Available schemes</span>
                  <strong>{dashboard.available_schemes?.length || schemes.length}</strong>
                </article>
                <article className="tile">
                  <span>Recommended</span>
                  <strong>{dashboard.recommended_schemes?.length || 0}</strong>
                </article>
                <article className="tile">
                  <span>Saved schemes</span>
                  <strong>{dashboard.saved_schemes?.length || 0}</strong>
                </article>
                <article className="tile">
                  <span>Recent updates</span>
                  <strong>{dashboard.recent_updates?.length || 0}</strong>
                </article>
              </div>

              <div className="updates-list">
                {(dashboard.recent_updates || []).map((scheme) => (
                  <div key={scheme.id} className="updates-list__item">
                    <div>
                      <strong>{scheme.name}</strong>
                      <p>{scheme.description}</p>
                    </div>
                    <button className="link-button" type="button" onClick={() => handleApply(scheme.official_url)}>
                      Open
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <EligibilityChecker
              form={eligibilityForm}
              onChange={handleEligibilityChange}
              onSubmit={handleEligibilitySubmit}
              loading={loading}
              result={eligibilityResult}
              onApply={handleApply}
            />
          </section>
        ) : null}

        {isAuthenticated && activeSection === "dashboard" ? (
          <section className="panel saved-panel" ref={savedSectionRef}>
            <div className="panel__heading">
              <span className="panel__eyebrow">Saved schemes</span>
              <h2>Your saved list</h2>
              <span className="badge badge--accent">{savedSchemeCount} saved</span>
            </div>

            {savedSchemeCount ? (
              <div className="saved-list">
                {savedSchemes.map((item) => {
                  const thumbnail = getSavedSchemeThumbnail(item.scheme);
                  const tags = getSavedSchemeTags(item.scheme);

                  return (
                    <div key={item.id} className="saved-list__item">
                      <div className="saved-list__thumb" style={{ background: thumbnail.background }}>
                        <span>{thumbnail.initials}</span>
                      </div>
                      <div className="saved-list__content">
                        <div className="saved-list__meta">
                          {tags.map((tag) => (
                            <span key={tag} className="saved-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div>
                          <strong>{item.scheme.name}</strong>
                          <p>{item.scheme.description}</p>
                        </div>
                      </div>
                      <div className="saved-list__actions">
                        <button className="button button--ghost" type="button" onClick={() => handleApply(item.scheme.official_url)}>
                          Open
                        </button>
                        <button className="button button--danger" type="button" onClick={() => handleSaveToggle(item.scheme.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="panel__note">No saved schemes yet. Use the save button on any scheme card.</p>
            )}
          </section>
        ) : null}

        {activeSection === "schemes" ? (
          <section className="panel" ref={schemesSectionRef}>
            <div className="panel__heading">
              <span className="panel__eyebrow">Scheme listing</span>
              <h2>Responsive cards with official apply links</h2>
            </div>

            <div className="scheme-search">
              <input
                type="search"
                value={schemeSearchTerm}
                onChange={(event) => setSchemeSearchTerm(event.target.value)}
                placeholder="Search by scheme name, benefit, category, or eligibility"
                aria-label="Search schemes"
              />
            </div>

            {filteredSchemes.length === 0 ? <p className="panel__note">No schemes found for this search.</p> : null}

            <div className="scheme-grid">
              {filteredSchemes.map((scheme) => (
                <SchemeCard
                  key={scheme.id}
                  scheme={scheme}
                  onApply={handleApply}
                  onSaveToggle={handleSaveToggle}
                  saved={savedSchemeIds.has(scheme.id)}
                  saveDisabled={false}
                />
              ))}
            </div>
          </section>
        ) : null}

        {isAuthenticated && activeSection === "eligibility" ? (
          <EligibilityChecker
            form={eligibilityForm}
            onChange={handleEligibilityChange}
            onSubmit={handleEligibilitySubmit}
            loading={loading}
            result={eligibilityResult}
            onApply={handleApply}
          />
        ) : null}

        {activeSection === "assistant" ? (
          <section className="panel assistant-panel" ref={assistantSectionRef}>
            <div className="panel__heading">
              <span className="panel__eyebrow">AI Assistant</span>
              <h2>Ask about schemes, eligibility, and required documents</h2>
            </div>
            <AssistantPanel
              messages={assistantMessages}
              input={assistantInput}
              onInputChange={handleAssistantInput}
              onSubmit={handleAssistantSubmit}
              loading={assistantLoading}
              quickPrompts={[
                "Which scheme matches my profile?",
                "What documents do I need?",
                "Explain why I am or am not eligible.",
              ]}
              onQuickPrompt={handleQuickPrompt}
            />
          </section>
        ) : null}

        {isAuthenticated && isAdmin && activeSection === "admin" ? (
          <AdminStudio
            schemes={schemes}
            form={schemeForm}
            onChange={handleSchemeChange}
            onSubmit={handleSchemeSubmit}
            onEdit={handleAdminEdit}
            onDelete={handleSchemeDelete}
            onReset={resetSchemeForm}
            loading={adminLoading}
            onApply={handleApply}
          />
        ) : null}

        {isAuthenticated && activeSection === "saved" ? (
          <section className="panel saved-panel" ref={savedSectionRef}>
            <div className="panel__heading">
              <span className="panel__eyebrow">Saved schemes</span>
              <h2>Review and manage your saved schemes</h2>
              <span className="badge badge--accent">{savedSchemeCount} saved</span>
            </div>

            {savedSchemeCount ? (
              <div className="saved-list">
                {savedSchemes.map((item) => {
                  const thumbnail = getSavedSchemeThumbnail(item.scheme);
                  const tags = getSavedSchemeTags(item.scheme);

                  return (
                    <div key={item.id} className="saved-list__item">
                      <div className="saved-list__thumb" style={{ background: thumbnail.background }}>
                        <span>{thumbnail.initials}</span>
                      </div>
                      <div className="saved-list__content">
                        <div className="saved-list__meta">
                          {tags.map((tag) => (
                            <span key={tag} className="saved-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div>
                          <strong>{item.scheme.name}</strong>
                          <p>{item.scheme.description}</p>
                        </div>
                      </div>
                      <div className="saved-list__actions">
                        <button className="button button--ghost" type="button" onClick={() => handleApply(item.scheme.official_url)}>
                          Open
                        </button>
                        <button className="button button--danger" type="button" onClick={() => handleSaveToggle(item.scheme.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="panel__note">You have not saved any schemes yet.</p>
            )}
          </section>
        ) : null}

        <section className="footer-note">
          <div>
            <h2>Built for a clean government-service experience</h2>
            <p>
              White space, direct calls to action, and fast navigation keep the portal focused on scheme discovery and redirection to the official application sites.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;