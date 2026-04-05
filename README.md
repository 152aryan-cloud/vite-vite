# Vite Vite — Deployment Guide
## From zero to French coach on your iPhone in ~20 minutes

---

## What you're deploying
A Next.js app that lives at your own URL (e.g. `vite-vite-yourname.vercel.app`), which you then install on your iPhone like a real app. It:
- Chats with you via a secure Claude API proxy (your key is never exposed)
- Saves your CLB scores, conversation, checklist, and streak to your browser
- Sends you push notifications daily at your study times via Vercel cron jobs
- Personalises those notifications using AI based on context you set

---

## Prerequisites (all free)
1. A **GitHub** account — github.com
2. A **Vercel** account — vercel.com (sign up with GitHub)
3. An **Anthropic API key** — console.anthropic.com → API Keys → Create key
4. An **Upstash** account — upstash.com (sign up free)
5. **Node.js** installed on your computer — nodejs.org (download LTS version)

---

## Step 1 — Generate your VAPID keys (push notification keys)
Open your computer's Terminal (Mac: Cmd+Space → "Terminal") and run:

```bash
npx web-push generate-vapid-keys
```

Copy the output — you'll need the Public Key and Private Key in Step 4.

---

## Step 2 — Create your Upstash Redis database
1. Go to **upstash.com** → Sign up → Create Database
2. Name it `vite-vite`, pick region **us-east-1** (closest to Toronto)
3. Click **Create**
4. In the database page, click **REST API** tab
5. Copy the `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` values

---

## Step 3 — Put the code on GitHub
1. Go to **github.com** → New repository → name it `vite-vite` → Create
2. On your computer, open Terminal in the folder with this code and run:

```bash
git init
git add .
git commit -m "Initial Vite Vite"
git remote add origin https://github.com/YOUR_USERNAME/vite-vite.git
git push -u origin main
```

---

## Step 4 — Deploy to Vercel
1. Go to **vercel.com** → Add New Project → Import your `vite-vite` GitHub repo
2. Keep all default settings, click **Deploy**
3. Once deployed, go to your project → **Settings** → **Environment Variables**
4. Add each of these (copy from your notes):

| Name | Value |
|------|-------|
| `ANTHROPIC_API_KEY` | `sk-ant-...` from console.anthropic.com |
| `UPSTASH_REDIS_REST_URL` | From Upstash Step 2 |
| `UPSTASH_REDIS_REST_TOKEN` | From Upstash Step 2 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public key from Step 1 |
| `VAPID_PRIVATE_KEY` | Private key from Step 1 |
| `VAPID_EMAIL` | Your email address |
| `CRON_SECRET` | Any random string you make up (e.g. `MyFrenchGoal2026`) |

5. After adding all variables, go to **Deployments** → click the 3 dots on latest → **Redeploy**
6. Your app is now live at `https://vite-vite-[random].vercel.app`

---

## Step 5 — Install on your iPhone
1. Open **Safari** on your iPhone (must be Safari, not Chrome)
2. Go to your Vercel URL
3. Tap the **Share button** (the box with an arrow) → **Add to Home Screen**
4. Name it "Vite Vite" → **Add**
5. Open it from your home screen — it will run fullscreen like a real app

---

## Step 6 — Enable push notifications
1. Open Vite Vite from your home screen
2. Tap **Enable Notifications** in the sidebar
3. Tap **Allow** when Safari asks
4. Done — you'll now get alerts at:
   - **6:15pm weekdays** — start of evening session
   - **9:00pm weekdays** — evening check-in
   - **12:30pm weekends** — noon session start
   - **8:00pm weekends** — evening wrap-up

> **Note:** Push notifications require iOS 16.4+ AND the app must be installed via "Add to Home Screen". They will NOT work from a regular browser tab.

---

## Step 7 — Test that notifications work
In Vercel dashboard → your project → **Cron Jobs** tab → manually trigger one of the cron routes to send yourself a test notification.

---

## Troubleshooting

**"Notifications not arriving"**
- Make sure you opened from home screen, not Safari browser
- iOS Settings → Notifications → Vite Vite → Allow Notifications → On
- Check Vercel logs: project → Functions tab → look for errors in `/api/cron/notify`

**"Chat not working"**
- Check that `ANTHROPIC_API_KEY` is set in Vercel environment variables
- Make sure you redeployed after adding variables

**"Subscription not saving"**
- Check Upstash credentials in Vercel environment variables
- Open Upstash dashboard and look for the `vv-push-subscription` key

---

## Updating the app
Any time you push new code to GitHub, Vercel automatically redeploys. Changes are live in ~30 seconds.

---

## Cost estimate
- Vercel: Free (Hobby plan covers this easily)
- Upstash: Free (10k requests/day — you'll use ~10/day)
- Anthropic: ~$2–5/month at daily usage (Sonnet for chat, Haiku for notifications)
- Total: **~$3–5/month**

---

*Bonne chance. You've got 17 weeks. Let's make them count. — Vite Vite*
