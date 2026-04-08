# Secret Management Guide

## Never Commit Secrets

Your `.env` file in `backend/` and `backend/config/` contain real API keys and database credentials.

**NEVER commit these files.** Use `.gitignore` to protect them.

### What's Protected

The `.gitignore` file includes:
- `.env` (all .env files in any folder)
- `config/.env` (Django config secrets)
- `.venv/` (virtual environment with installed packages)

### Safe Setup Pattern

1. **Local Development**
   - Create `backend/.env` with your real values
   - Create `backend/config/.env` with your real Gemini key
   - Never commit these

2. **Team/Staging**
   - Use `backend/.env.example` as a template
   - Team members copy it to `.env` and fill in their own values
   - Each person has their own secrets locally

3. **Production (Render/Cloud)**
   - Store secrets in platform env vars (Render dashboard, Vercel, etc)
   - Never paste into git
   - Use lock-down approach: only deployed platform can access real keys

### Rotating Compromised Keys

If you accidentally commit or expose a key:

1. **Immediately:**
   - Delete the key in real service (Gemini, databases, etc)
   - Create a new key
   - Update env vars everywhere

2. **In Git History (if committed):**
   - Use `git filter-branch` or `git filter-repo` to rewrite history
   - Force push (if you control the repo)
   - Notify team to re-clone

### What You Can Safely Commit

- `.env.example` (template with NO real values)
- `.env.production.example` (deployment template)
- `requirements.txt` (package versions, no secrets)
- `render.yaml` (deployment blueprint, no secrets)
- Code, config files, documentation

### CI/CD Pipeline

If using GitHub Actions or similar:
- Store secrets in platform secret manager
- Mark as "Secret" in settings
- Reference in deploy scripts as `${{ secrets.GEMINI_API_KEY }}`
- Never echo or log secrets
