# Hostman

Hostman is a dark-mode API workspace for organizing HTTP requests, testing
WebSocket endpoints, and sharing request collections and environments with
workspace members.

## Requirements

- Node.js 20.9 or newer
- npm
- Docker Desktop (for the local PostgreSQL database)
- OAuth credentials for GitHub and Google

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure the values listed below.
   PowerShell users can run `Copy-Item .env.example .env`.
3. Start PostgreSQL:

   ```bash
   docker compose up -d db
   ```

4. Apply database migrations:

   ```bash
   npm run prisma:migrate
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. The example targets the local Docker database. |
| `BETTER_AUTH_SECRET` | Yes | Secret used by Better Auth; set a unique, random value. |
| `BETTER_AUTH_URL` | Yes | Base URL of this app, such as `http://localhost:3000`. |
| `NEXT_PUBLIC_APP_URL` | Yes | Public base URL used by the browser auth client and workspace invite links. |
| `GITHUB_CLIENT_ID` | Yes | GitHub OAuth application client ID. |
| `GITHUB_CLIENT_SECRET` | Yes | GitHub OAuth application secret. |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID. |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret. |
| `OPENROUTER_API_KEY` | No | Enables free-model request-name suggestions and JSON body generation via OpenRouter. |
| `ALLOW_PRIVATE_NETWORK` | No | Defaults to `false`; allows local/private request targets when explicitly enabled. |

Create GitHub and Google OAuth applications and register these callback URLs,
changing the host and port to match `BETTER_AUTH_URL`:

- `<BETTER_AUTH_URL>/api/auth/callback/github`
- `<BETTER_AUTH_URL>/api/auth/callback/google`

AI helpers use free models through OpenRouter, starting with
`google/gemma-4-31b-it:free` and falling back to other free variants if an
upstream is rate-limited. No paid fallback models are configured. Free model
availability and rate limits can still cause requests to fail.
Keep provider credentials in server-side environment variables; do not commit
`.env`.

## Using environments

Create an environment from the **Environments** tab in a workspace, add
key-value pairs, then select it as the active environment. Use placeholders
such as `{{BASE_URL}}` or `{{API_TOKEN}}` in HTTP URLs, headers, parameters,
request bodies, and WebSocket URLs.

With an environment selected, a request or connection reports an error if a
referenced variable is missing. With **No environment** selected, placeholders
are left unchanged. Environment values are shared with workspace members, so
only store credentials in workspaces whose members should have access to them.

## Features

- Collections, saved HTTP requests, and request-run history
- Workspace-scoped environment CRUD and variable interpolation
- WebSocket connections, message history, reconnect, and saved presets
- Optional AI-powered request names and JSON body generation
- GitHub and Google sign-in

## Production

Use a managed PostgreSQL database, set all required environment variables in
the deployment platform, and configure both OAuth callback URLs for the public
`BETTER_AUTH_URL`. Apply committed migrations during deployment with
`npx prisma migrate deploy`.
