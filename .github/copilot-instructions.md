# AI Copilot Instructions for Urban Complaint Intelligence System

## System Architecture

This is a **3-tier distributed system** with independent services communicating via HTTP APIs:

1. **Frontend** (React/Vite): Single-page application at `Frontend/src/`
   - Port: 3000 (dev), proxies `/api` to backend
   - State management via Zustand (`store/authStore.js`)
   - Protected routes wrapper in `App.jsx`

2. **Backend** (Express/Node.js): REST API server at `backend/src/`
   - Port: 5000 (default), configured via `config/env.js`
   - MongoDB integration via Mongoose
   - **Critical**: Always passes complaint data to AI Service for predictions before storing

3. **AI Service** (FastAPI/Python): ML inference service at `ai-service/app/`
   - Port: 8000 (default)
   - Handles severity classification, keyword extraction, category validation
   - **Fallback**: AI Service has built-in rule-based classification if ML models fail to load

## Critical Data Flow Patterns

### Complaint Submission Flow
1. Frontend sends form → Backend `POST /api/complaints`
2. Backend calls `aiService.predictComplaint()` with title, description, category
3. AI Service returns: `{ severity, confidence, keywords, predicted_category }`
4. Backend stores complaint with `severity` + `aiPrediction` object + calculates priority
5. User receives complaint with AI-enriched data

### Key Pattern: AI Service Resilience
The Backend has **mandatory fallback logic** in `services/ai.service.js`:
- If AI Service unavailable, uses `fallbackClassification()` with keyword-based rules
- Critical keywords (danger, emergency, collapse) → "critical"
- High keywords (severe, major, hazard) → "high"
- Never fails a complaint submission

## Database Schema Essentials

**Complaint Document** (`models/Complaint.js`) includes:
- `severity`: enum ['low', 'medium', 'high', 'critical'] (set by AI Service)
- `aiPrediction`: object with `{ severity, confidence, keywords, category }`
- `priority.score`: numeric score (0-100)
- `status`: ['pending', 'verified', 'in-progress', 'resolved', 'rejected']
- `category`: enum ['infrastructure', 'sanitation', 'traffic', 'pollution', 'utilities', 'safety', 'other']

**User Roles**: ['citizen', 'department', 'admin'] with role-based route protection via `auth.middleware.js`

## Dev Workflows

### Starting All Services (3 separate terminals required):

**Terminal 1 - Backend:**
```bash
cd backend
npm install  # if needed
npm run dev  # runs with nodemon, watches for changes
```
Outputs: "Server running on port 5000" and "MongoDB Connected"

**Terminal 2 - Frontend:**
```bash
cd Frontend
npm install  # if needed
npm run dev  # Vite dev server with HMR
```
Outputs: "Local: http://localhost:3000"

**Terminal 3 - AI Service:**
```bash
cd ai-service
# Activate venv: venv\Scripts\activate (Windows) or source venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000
```
Outputs: "✅ ML models loaded successfully" or "ℹ️  Service will use rule-based classification"

### Training ML Model
```bash
cd ai-service
python -m app.training.train_model
```
Creates: `app/model/model.pkl` and `app/model/vectorizer.pkl`

## Code Organization Patterns

### Backend Routes Pattern
- Routes in `routes/*.routes.js` → Controllers in `controllers/*.controller.js` → Services + Models
- Example: `routes/complaint.routes.js` → `controllers/complaint.controller.js` → `services/ai.service.js` + `models/Complaint.js`
- Always use middleware chain: `protect` (JWT auth) → `(optional: adminOnly/departmentOnly)` → controller

### Frontend Component Pattern
- Layout wrapper: `components/Layout.jsx` (sidebar + navbar)
- Pages with hooks: `useAuthStore()` for auth, `useQuery` from react-query for API calls
- API calls isolated in `services/api.js` with request/response interceptors
- Toast notifications: `react-hot-toast` (import `Toaster` in App.jsx, use `toast()`)

### AI Service Pattern (Python/FastAPI)
- `schemas.py`: Pydantic models for request/response validation
- `services/predict.py`: `ComplaintPredictor` class handles ML inference + fallback
- `main.py`: FastAPI routes, loads models on startup via `@app.on_event("startup")`

## Environment Variables Required

**.env files needed:**
- `backend/.env`: `MONGODB_URI`, `JWT_SECRET`, `AI_SERVICE_URL=http://localhost:8000`, `CORS_ORIGIN=http://localhost:3000`, `PORT=5000`
- `Frontend/.env`: `VITE_API_URL=http://localhost:5000/api`
- `ai-service/.env`: (optional, uses hardcoded defaults in `main.py`)

## Common Modifications

**Adding a new API endpoint:**
1. Create route in `backend/src/routes/` → add to `src/app.js`
2. Create controller function in `backend/src/controllers/`
3. Add middleware if needed: `protect` for auth, `adminOnly` for admin access
4. Frontend: add call in `services/api.js`, then use in React component with `useQuery`/`useMutation`

**Changing complaint severity logic:**
- Modify `fallbackClassification()` in `backend/src/services/ai.service.js` (keyword thresholds)
- OR retrain AI model: update `app/training/train_model.py` then run training script

**Adding new complaint category:**
- Update enum in `models/Complaint.js` and `ai-service/app/schemas.py`
- Update category options in Frontend form (`pages/NewComplaint.jsx`)

## Testing Entry Points

- Backend: `npm test` (Jest configured in package.json)
- Frontend: Uses react-query for data mocking; components tested with Vitest
- AI Service: Use `curl -X POST http://localhost:8000/predict` with sample JSON

## Third-Party Integration Points

- **MongoDB**: Connection string in `.env` → Mongoose models auto-connect in `backend/src/server.js`
- **JWT Auth**: Token issued in `controllers/auth.controller.js`, verified by `auth.middleware.js`
- **Axios Interceptors**: Frontend auto-attaches Bearer token, auto-redirects on 401
- **CORS**: Controlled by `config/env.js` + Express middleware in `app.js`
