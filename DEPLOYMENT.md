# TripSplit — Deployment Guide (Phase 15)

Follow these steps to deploy **TripSplit** to production:

1. **Database:** MongoDB Atlas (Free M0 Cluster)
2. **Backend API:** Render (or Railway)
3. **Frontend App:** Vercel

---

## Step 1: Set Up MongoDB Atlas

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Go to **Database Access** → Add a database user with a strong password.
3. Go to **Network Access** → Add IP Address → Allow Access from Anywhere (`0.0.0.0/0`) so Render/Railway can connect.
4. Click **Connect → Drivers** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/tripsplit?retryWrites=true&w=majority
   ```

---

## Step 2: Deploy Backend (`server/`) on Render

1. Push your project to GitHub (`git add . && git commit -m "Complete TripSplit app" && git push`).
2. In [Render](https://render.com), click **New + → Web Service** and connect your GitHub repository.
3. Configure:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add **Environment Variables**:
   - `PORT` = `5000`
   - `NODE_ENV` = `production`
   - `MONGO_URI` = *(your MongoDB Atlas connection string)*
   - `JWT_SECRET` = *(a long random secret, e.g. 64 hex characters)*
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = *(your Vercel URL once deployed, e.g. `https://tripsplit.vercel.app`)*
5. Deploy and verify `https://<your-render-url>/api/health` returns `200 OK`.

> **Note on Receipt Uploads:** Render's free filesystem resets on redeploy. For persistent production receipt storage, connect Cloudinary or S3 in `server/src/middleware/uploadMiddleware.js`.

---

## Step 3: Deploy Frontend (`client/`) on Vercel

1. In [Vercel](https://vercel.com), click **Add New → Project** and import your GitHub repository.
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-render-url>/api`
4. Deploy! (`client/vercel.json` is already configured so refreshing nested routes like `/trips/...` works smoothly.)
5. Copy your live Vercel URL back into Render's `CLIENT_URL` environment variable so CORS allows requests from your production frontend.

