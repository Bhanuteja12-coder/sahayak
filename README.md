# Sahayak

**Government Scheme Discovery & Eligibility Portal**

Sahayak is a modern, full-stack platform that helps users discover Indian government welfare schemes, check their eligibility, and apply directly to official portals. It features an AI assistant powered by Gemini, explainable eligibility matching, and a clean government-service interface.

## Features

- **Scheme Discovery**: Browse and search a comprehensive catalog of government schemes
- **AI Assistant**: Conversational Q&A about schemes, documents, and eligibility requirements
- **Eligibility Checker**: Profile-based matching with explainable reasons and document readiness tracker
- **Save & Manage**: Bookmark schemes for later and access your saved list anytime
- **Official Links**: Direct redirects to official scheme portals
- **Secure Authentication**: JWT-based sign-up and login
- **Admin Panel**: Manage scheme catalog (admin users only)

## Tech Stack

### Backend
- **Django 6.0** + Django REST Framework
- **PostgreSQL** (production) / SQLite (local)
- **Gemini API** for AI assistant
- **SimpleJWT** for authentication
- **Gunicorn** for production server

### Frontend
- **React 19** + Vite
- **Axios** for API calls
- **CSS3** with responsive design

### Deployment
- **Render** for backend hosting
- **Vercel/Netlify** for frontend hosting
- **Neon/Render PostgreSQL** for database

## Quick Start

### Prerequisites
- Python 3.13+
- Node.js 18+
- Git

### Local Development

1. **Clone and navigate:**
   ```bash
   git clone <your-repo-url>
   cd sahayak
   ```

2. **Backend setup:**
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .\.venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Create `.env` from template:**
   ```bash
   cp .env.example .env
   # Edit .env and add your:
   # - GEMINI_API_KEY
   # - GEMINI_MODEL (default: gemini-3-flash-preview)
   ```

4. **Run migrations:**
   ```bash
   python manage.py migrate
   ```

5. **Start backend:**
   ```bash
   python manage.py runserver
   ```
   Backend runs at `http://127.0.0.1:8000/api`

6. **In another terminal, frontend setup:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs at `http://localhost:5173`

## Project Structure

```
sahayak/
├── backend/
│   ├── api/                      # Django REST app
│   │   ├── models.py             # Scheme, SavedScheme, User
│   │   ├── views.py              # API endpoints
│   │   ├── serializers.py        # DRF serializers
│   │   ├── services.py           # Business logic, Gemini calls
│   │   ├── tests.py              # API smoke tests
│   │   ├── migrations/           # Database migrations
│   │   └── sample_data.py        # Scheme seed data
│   ├── config/                   # Django settings
│   │   ├── settings.py           # Production-ready config
│   │   ├── urls.py               # URL routing
│   │   └── wsgi.py               # WSGI entry
│   ├── .env.example              # Environment template (safe)
│   ├── requirements.txt          # Python dependencies
│   ├── render.yaml               # Render deployment blueprint
│   ├── DEPLOYMENT.md             # Deployment checklist
│   ├── SECRETS_MANAGEMENT.md     # Security guide
│   └── manage.py                 # Django CLI
├── frontend/
│   ├── src/
│   │   ├── App.jsx               # Main app shell
│   │   ├── App.css               # Global styles
│   │   ├── main.jsx              # React entry
│   │   ├── components/           # Reusable UI components
│   │   ├── services/             # API client
│   │   └── data/                 # Default fallback data
│   ├── package.json              # Node dependencies
│   ├── vite.config.js            # Vite config
│   └── index.html                # HTML entry
├── .gitignore                    # Git ignore (protects .env)
└── README.md                     # This file
```

## API Endpoints

### Public
- `GET /api/` — Health check
- `POST /api/auth/register/` — Sign up
- `POST /api/auth/login/` — Log in
- `GET /api/schemes/` — List all schemes
- `POST /api/assistant/chat/` — Chat with AI (no auth required but sends profile)

### Authenticated
- `GET /api/auth/me/` — Current user profile
- `GET /api/dashboard/` — Dashboard overview
- `POST /api/eligibility/report/` — Check eligibility
- `GET /api/saved-schemes/` — List saved schemes
- `POST /api/saved-schemes/` — Save a scheme
- `DELETE /api/saved-schemes/{id}/` — Remove saved scheme

### Admin Only
- `POST /api/schemes/` — Create scheme
- `PUT /api/schemes/{id}/` — Update scheme
- `DELETE /api/schemes/{id}/` — Delete scheme

## Environment Variables

### Local Development
Create `backend/.env`:
```
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-3-flash-preview
# SQLite is default for local development
```

### Production (Render)
Set in Render dashboard:
- `DJANGO_SECRET_KEY` — Long random string
- `DEBUG` — False
- `DATABASE_URL` — PostgreSQL connection
- `ALLOWED_HOSTS` — Your backend domain
- `CORS_ALLOWED_ORIGINS` — Your frontend domain
- `CSRF_TRUSTED_ORIGINS` — Your backend domain
- `GEMINI_API_KEY` — Gemini API key
- `GEMINI_MODEL` — gemini-3-flash-preview

See [DEPLOYMENT.md](backend/DEPLOYMENT.md) for detailed setup.

## Deployment

### Production Stack
- Backend: Render (Django + Gunicorn)
- Database: Neon or Render PostgreSQL
- Frontend: Vercel or Netlify

### Quick Deploy
1. Read [backend/DEPLOYMENT.md](backend/DEPLOYMENT.md)
2. Use [backend/render.yaml](backend/render.yaml) as blueprint
3. Set environment variables in hosting platforms
4. Run migrations in Render shell
5. Deploy frontend with `npm run build`

For detailed steps, see [DEPLOYMENT.md](backend/DEPLOYMENT.md).

## Security

### Secrets Protection
- `.env` files are never committed (see `.gitignore`)
- Use `.env.example` as team template with placeholders
- Store real secrets in platform env vars only
- Rotate keys if exposed

See [SECRETS_MANAGEMENT.md](backend/SECRETS_MANAGEMENT.md) for best practices.

## Testing

### Backend
```bash
cd backend
python manage.py test api
```

Tests cover:
- Health endpoint
- User registration
- Eligibility checking
- AI assistant chat
- Saved schemes workflow

## Contributing

1. Create a feature branch
2. Never commit `.env` files
3. Test locally before pushing
4. Submit a pull request

## License

MIT License — see LICENSE file for details.

## Support

For issues or questions:
1. Check [DEPLOYMENT.md](backend/DEPLOYMENT.md) for setup help
2. Review API endpoints above
3. Check Django shell with `python manage.py shell`

---

**Built with Django, React, Gemini AI, and love for government service accessibility.**
