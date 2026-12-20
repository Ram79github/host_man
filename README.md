This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Local database

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL:

   ```bash
   docker compose up -d db
   ```

3. Apply the Prisma schema:

   ```bash
   npm run prisma:migrate
   ```

4. Start the application:

   ```bash
   npm run dev
   ```

## Google sign-in setup

The Google OAuth client must allow the callback URL used by Better Auth:

1. In Google Cloud Console, configure the OAuth consent screen. If the app is in
   testing mode, add your Google account as a test user.
2. Create an OAuth client ID with application type **Web application**.
3. Add `http://localhost:3000/api/auth/callback/google` as an **Authorized
   redirect URI** for local development. Redirect URIs must match exactly.
4. Put the client ID and client secret in `.env` as `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET`, then restart the dev server.

For a deployed site, set `BETTER_AUTH_URL` to its public base URL and add
`<BETTER_AUTH_URL>/api/auth/callback/google` as an authorized redirect URI in
that site's Google OAuth client.

If Google reports `redirect_uri_mismatch`, compare the `redirect_uri` in its
error details with the authorized redirect URI. If access is blocked while the
consent screen is in testing mode, add the account you're signing in with as a
test user.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
