# Voltcart

Production storefront for Voltcart. `main` stays the static GitHub Pages site. This branch is the Next.js app for Vercel.

## Stack

Next.js App Router, TypeScript, Prisma, Postgres, Auth.js (email/password and magic link), Stripe Checkout, Resend, and the CJ Dropshipping API. Without `CJ_API_KEY`, fulfillment is manual.

## Local

```bash
npm install
cp .env.example .env
# edit DATABASE_URL and AUTH_SECRET
npx prisma migrate dev
npm run db:seed
npm run dev
```

Seeded admin: `admin@voltcart.com` / value of `SEED_ADMIN_PASSWORD` (default `ChangeMeNow!`).
Discount code: `WELCOME10` (10% off).

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Stripe webhooks locally:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## Go live, in order

1. Create a Postgres database (Supabase or Neon) and set `DATABASE_URL`.
2. Generate `AUTH_SECRET` (`openssl rand -base64 32`) and set `AUTH_URL` to the Vercel URL.
3. Create a Resend account, verify a sending domain, and set `AUTH_RESEND_KEY` and `EMAIL_FROM`. Magic links and order mail use this.
4. Create a Stripe account, copy the test or live secret key to `STRIPE_SECRET_KEY`, and the publishable key to `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Add a webhook endpoint `https://YOUR_DOMAIN/api/stripe/webhook` for `checkout.session.completed` and set `STRIPE_WEBHOOK_SECRET`.
5. Create a CJ Dropshipping API key and set `CJ_API_KEY` if you want import, stock sync, order placement, and tracking. Leave it empty to fulfill orders by hand in admin.
6. Create an OpenAI API key and set `OPENAI_API_KEY` (optional `OPENAI_MODEL`) for the admin writer, trend scoring, and the shopping assistant. Without it, scoring uses the margin heuristic and the assistant answers from the catalog.
7. Deploy this branch on Vercel, set every variable above, then run `npx prisma migrate deploy` and `npm run db:seed` against the production database. Change the seeded admin password immediately.

Do not merge this branch into `main` until you are ready to retire the GitHub Pages site. Pages serves `main`.

## Google

The verification tag `V4rc7y6ucjspxinvnm9-tlhssmsJvUObcBPPnvQndJg` is in the root metadata. After the Vercel domain is live, submit `https://YOUR_DOMAIN/sitemap.xml` in Search Console.
