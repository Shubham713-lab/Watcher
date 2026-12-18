# Watcher

A simple movie and series watch tracker built with **React + Vite**, **Express**, and **MongoDB**.

## Features
- User accounts (register, sign in, JWT authentication)
- Track **Movies** and **Series** across **Watching**, **Watched**, and **Plan to Watch**
- Season & episode tracking with quick `+ Ep` and `+ Season` buttons for series
- Optional star ratings (1–5), genre tags, and personal notes
- Search by title, genre, or notes and filter by Movie / Series

## Running Locally

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:5000`

## Deploying on Netlify (via GitHub)

This repository includes [netlify.toml](netlify.toml) and a Netlify Function at `netlify/functions/api.mjs` that serves all `/api/*` routes.

1. Push the latest changes to GitHub.
2. In Netlify, choose **Add new site → Import an existing project** and select your GitHub repository.
3. Netlify automatically reads `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `client/dist`
   - **Functions directory:** `netlify/functions`
4. Add these **Environment Variables** in **Site configuration → Environment variables**:
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `MONGODB_DB` — `watcher`
   - `JWT_SECRET` — a long random secret string
5. In **MongoDB Atlas → Network Access**, allow Netlify's dynamic IPs (`0.0.0.0/0`) so Netlify Functions can connect to your cluster.
6. Trigger a deploy.
