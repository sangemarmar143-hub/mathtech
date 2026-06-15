# 🧮 MathSetu — AI Maths Tutor (Class 6–12, NCERT)

MathSetu ek AI-powered chat website hai jo Class 6 se 12 tak ke students ko NCERT Maths syllabus ke hisaab se **step-by-step** solutions deti hai — Hindi aur English dono mein, formulas ke saath (LaTeX rendering). Ab isme **Login/Signup**, **chat history (MongoDB)**, aur **Pro Subscription (Razorpay)** bhi shamil hai.

---

## 📁 Project Structure

```
mathsetu/
├── frontend/   → Next.js + Tailwind CSS (deploy on Vercel)
├── backend/    → Node.js + Express + MongoDB + Razorpay + Gemini API (deploy on Render)
└── render.yaml → Render deployment config (optional, for Render Blueprint)
```

---

## ✨ Features

- 💬 Real-time **streaming chat** (AI ka jawab type hote hue dikhta hai)
- 🎓 **Class selector** (6–12) — har class ke hisaab se tailored explanation
- 🏷️ Har answer ke upar **Topic Tag** (e.g. "Algebra - Linear Equations")
- 🧮 **LaTeX formula rendering**
- 🌐 **Hindi + English** dono support
- 🌗 **Dark / Light mode**
- 📱 Fully **responsive**
- 🔐 **Login / Signup** (email + password, JWT-based)
- 🕘 **Chat history** — MongoDB me save, per-user
- 🚦 **Free plan**: 10 sawaal/din. **Pro plan**: ₹99/month, unlimited (via Razorpay)

---

## 🛠️ Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | Next.js (App Router) + Tailwind CSS, deployed on **Vercel** |
| Backend  | Node.js + Express + MongoDB (Mongoose), deployed on **Render** |
| Auth     | JWT (jsonwebtoken) + bcrypt |
| Payments | **Razorpay** (Orders API + signature verification) |
| AI Model | Google **Gemini 2.0 Flash** API |
| Math     | KaTeX + react-markdown + remark-math |

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- A **Gemini API key** — [Google AI Studio](https://aistudio.google.com/app/apikey)
- A **MongoDB** database — free cluster from [MongoDB Atlas](https://www.mongodb.com/atlas)
- A **Razorpay** account (test mode is fine to start) — [dashboard.razorpay.com](https://dashboard.razorpay.com/app/keys)

### 1. Setup Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `.env`:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
ALLOWED_ORIGINS=http://localhost:3000

MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/mathsetu
JWT_SECRET=some_long_random_string
JWT_EXPIRES_IN=30d

RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

FREE_PLAN_DAILY_LIMIT=10
PRO_PLAN_PRICE_INR=99
```

Run:
```bash
npm run dev
```

Visit `http://localhost:5000` → should show `{"status":"ok", ...}`.

### 2. Setup Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
```

`.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Run:
```bash
npm run dev
```

Open **http://localhost:3000** → aapko **Login/Signup** page dikhega. Account banayein, fir chat shuru karein! 🎉

---

## 🔑 Getting Your API Keys

### MongoDB Atlas (Free)
1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free M0 cluster
3. Database Access → create a user with password
4. Network Access → allow access from `0.0.0.0/0` (or Render's IPs)
5. Click "Connect" → "Drivers" → copy the connection string into `MONGODB_URI`

### Razorpay (Test Mode)
1. Sign up at [razorpay.com](https://razorpay.com) → Dashboard
2. Switch to **Test Mode** (toggle top-right)
3. Settings → API Keys → Generate Test Key → copy `Key Id` and `Key Secret`
4. Put these in `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`
5. Use [test card numbers](https://razorpay.com/docs/payments/payments/test-card-upi-details/) to test payments (e.g. card `4111 1111 1111 1111`, any future expiry, any CVV)
6. When ready for real payments, switch to **Live Mode** and generate live keys

---

## ☁️ Deployment Guide

### Step 1 — Deploy Backend on Render

1. Push project to GitHub.
2. [render.com](https://render.com) → **New +** → **Web Service** → connect repo.
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variables (all from your `.env`):
   `GEMINI_API_KEY`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `FREE_PLAN_DAILY_LIMIT`, `PRO_PLAN_PRICE_INR`, `ALLOWED_ORIGINS` (set to `http://localhost:3000` for now)
5. Deploy. Copy the backend URL, e.g. `https://mathsetu-backend.onrender.com`

### Step 2 — Deploy Frontend on Vercel

1. [vercel.com](https://vercel.com) → **Add New** → **Project** → import same repo.
2. **Root Directory**: `frontend`
3. Environment Variable: `NEXT_PUBLIC_API_URL=https://mathsetu-backend.onrender.com`
4. Deploy. Copy frontend URL, e.g. `https://mathsetu.vercel.app`

### Step 3 — Connect Backend ↔ Frontend (CORS)

Render → backend service → Environment → update:
```
ALLOWED_ORIGINS=https://mathsetu.vercel.app,http://localhost:3000
```
Save → auto-redeploys.

### Step 4 — Go Live with Razorpay

When ready for real payments:
1. Complete Razorpay KYC (Live Mode activation)
2. Generate **Live** API keys (Dashboard → Live Mode → API Keys)
3. Update `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on Render with live keys
4. Test with a small real payment first

---

## 🔌 API Reference

### Auth
| Method | Route | Body | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup` | `{ name, email, password }` | Create account, returns JWT |
| `POST` | `/api/auth/login` | `{ email, password }` | Login, returns JWT |
| `GET` | `/api/auth/me` | — (Bearer token) | Get current user + plan/usage |

### Chat (all require `Authorization: Bearer <token>`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/api/chat/new` | Create new chat |
| `GET` | `/api/chat` | List user's chats |
| `GET` | `/api/chat/:id` | Get full chat |
| `PATCH` | `/api/chat/:id/class` | Update class level |
| `DELETE` | `/api/chat/:id` | Delete chat |
| `POST` | `/api/chat/:id/stream` | **Stream AI response** (SSE). Returns `429` with `DAILY_LIMIT_REACHED` if free limit hit |

### Payments (require Bearer token)
| Method | Route | Description |
|---|---|---|
| `GET` | `/api/payments/plans` | Get Free & Pro plan details |
| `POST` | `/api/payments/create-order` | Create Razorpay order for ₹99 |
| `POST` | `/api/payments/verify` | Verify payment signature, upgrades user to Pro for 30 days |
| `GET` | `/api/payments/history` | User's payment history |

---

## 💳 How the Subscription Works

1. User clicks **"Upgrade to Pro"** on `/pricing`
2. Frontend calls `POST /api/payments/create-order` → gets a Razorpay order
3. Razorpay Checkout popup opens (card/UPI/netbanking)
4. On success, frontend calls `POST /api/payments/verify` with payment details
5. Backend verifies the signature using `RAZORPAY_KEY_SECRET`, then sets `user.plan = "pro"` and `planExpiresAt = now + 30 days`
6. Pro users bypass the daily usage limit (`checkUsageLimit` middleware)
7. After 30 days, user automatically reverts to Free plan limits unless they renew (manual renewal — user revisits `/pricing` and pays again)

> 💡 **Note**: This uses Razorpay's **Orders API** (one-time payments treated as 30-day passes), which is simpler to set up than recurring Subscriptions API and works well for manual monthly renewal. For fully automatic recurring billing, you can later switch to [Razorpay Subscriptions](https://razorpay.com/docs/payments/subscriptions/) with webhooks.

---

## 🎨 Customization

- **Logo**: `frontend/components/Logo.js`
- **AI behaviour / system prompt**: `backend/systemPrompt.js`
- **Free plan limit**: `FREE_PLAN_DAILY_LIMIT` env var (backend)
- **Pro plan price**: `PRO_PLAN_PRICE_INR` env var (backend) — also update display text if needed
- **Colors / Theme**: `frontend/tailwind.config.js`

---

## ❓ Troubleshooting

| Problem | Solution |
|---|---|
| "Login required" errors | Make sure JWT token is saved and `Authorization: Bearer <token>` header is sent |
| Mongoose connection error | Check `MONGODB_URI`, whitelist IP `0.0.0.0/0` in Atlas Network Access |
| Razorpay checkout doesn't open | Check `RAZORPAY_KEY_ID` is correct and script loads (no ad-blocker issues) |
| Payment succeeds but plan doesn't upgrade | Check `/api/payments/verify` response; ensure `RAZORPAY_KEY_SECRET` matches the key used for order creation |
| CORS error | Add frontend URL to `ALLOWED_ORIGINS` on Render |
| "Daily limit reached" but user should be Pro | Check `user.planExpiresAt` is in the future; `isPro()` checks both `plan === "pro"` and expiry |

---

Made with ❤️ for students — **MathSetu: Padhna Aasaan!**
