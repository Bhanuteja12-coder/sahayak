# Sahayak Deployment Checklist

This checklist is for deploying:
- Backend: Django REST API
- Frontend: React + Vite
- Database: PostgreSQL (recommended)

## Render + PostgreSQL Quickstart

Use this if you want both backend hosting and PostgreSQL on Render.

1. Create PostgreSQL on Render

- In Render dashboard: New > PostgreSQL
- Choose region near your users
- After creation, open the database and copy:
	- External Database URL

2. Create Backend Web Service on Render

- New > Web Service
- Connect your repository and select backend root: backend/
- Runtime: Python
- Build command:

pip install -r requirements.txt

- Start command:

gunicorn config.wsgi:application

3. Set Backend Environment Variables in Render

- DJANGO_SECRET_KEY = long random string
- DEBUG = False
- ALLOWED_HOSTS = your-backend-service.onrender.com
- CORS_ALLOWED_ORIGINS = https://your-frontend-domain.com
- CSRF_TRUSTED_ORIGINS = https://your-backend-service.onrender.com
- DATABASE_URL = paste Render External Database URL
- GEMINI_API_KEY = your key
- GEMINI_MODEL = gemini-3-flash-preview

4. Run Migrations

- After first successful deploy, open Render Shell and run:

python manage.py migrate

5. Frontend (Vercel/Netlify/Render Static Site)

- Set frontend env var:

VITE_API_BASE_URL=https://your-backend-service.onrender.com/api

- Build:

npm install
npm run build

6. Verify

- Open https://your-backend-service.onrender.com/api/ and confirm health JSON
- Open frontend and test login, schemes, assistant, save/unsave

## 1. Create a PostgreSQL Database

Use a managed PostgreSQL provider (Neon, Supabase, Railway, Render, AWS RDS).

Keep your connection string ready:

DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME

## 2. Backend Environment Variables

Set these in your backend hosting platform:

- DJANGO_SECRET_KEY: long random secret string
- DEBUG: False
- ALLOWED_HOSTS: your-backend-domain.com
- CORS_ALLOWED_ORIGINS: https://your-frontend-domain.com
- CSRF_TRUSTED_ORIGINS: https://your-backend-domain.com
- DATABASE_URL: postgresql://...
- GEMINI_API_KEY: your Gemini API key
- GEMINI_MODEL: gemini-3-flash-preview

You can alternatively use DB_ENGINE/DB_NAME/DB_USER/DB_PASSWORD/DB_HOST/DB_PORT.

## 3. Backend Build and Start Commands

Install dependencies:

pip install -r requirements.txt

Run migrations:

python manage.py migrate

Optional static files command:

python manage.py collectstatic --noinput

Start server:

gunicorn config.wsgi:application

## 4. Frontend Environment Variable

Set this in frontend hosting:

VITE_API_BASE_URL=https://your-backend-domain.com/api

## 5. Frontend Build

npm install
npm run build

## 6. Smoke Test After Deploy

- Open frontend URL
- Register/login works
- Dashboard loads schemes
- Schemes open official links
- AI assistant returns replies
- Save/unsave scheme works

## 7. Production Notes

- Never commit real .env files
- Keep DEBUG=False in production
- Use PostgreSQL in production, SQLite only for local development
- Rotate keys if leaked
