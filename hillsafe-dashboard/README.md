# HillSafe Community Dashboard

Web dashboard for community leaders, NGOs and panchayat officials.

## Features
- Live stats: total pins, verified, pending, this week
- Bar chart: daily reports trend
- Pie chart: breakdown by hazard type
- Full pin management: verify, reject, delete
- Search and filter by type and status
- Analytics: altitude distribution, verification rate
- CSV export for NDMA submission

## Setup

### Step 1 — Create project
```bash
npx create-react-app hillsafe-dashboard
cd hillsafe-dashboard
```
Copy all files from this folder into your project.

### Step 2 — Install dependencies
```bash
npm install @supabase/supabase-js recharts react-router-dom
```

### Step 3 — Set environment variables
Create `.env` file:
```
REACT_APP_SUPABASE_URL=https://sgctasuttvpzcgyzwaxf.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your_anon_key
```

### Step 4 — Run locally
```bash
npm start
```
Opens at http://localhost:3000

### Step 5 — Deploy to Vercel (free)
1. Push to GitHub
2. Go to https://vercel.com → Import project
3. Add environment variables in Vercel dashboard
4. Click Deploy → get your live URL

## Tech Stack
- React 18
- Recharts (charts)
- Supabase (database)
- Vercel (hosting — free)
