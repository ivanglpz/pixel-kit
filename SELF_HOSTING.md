# Self-hosting pixel-kit

How to run pixel-kit on your machine or on your own server. pixel-kit is one Next.js app: the editor, the API and the MCP server all run in the same process.

## What you need

| Service                         | What for                                         | Required         |
| ------------------------------- | ------------------------------------------------ | ---------------- |
| Node.js 24 and pnpm 11          | Install, build and run                           | Yes              |
| MongoDB 6+ as a **replica set** | Users, organizations, projects, pages and layers | Yes              |
| Cloudinary account              | Uploaded images and project thumbnails           | Yes, for uploads |
| PostHog, Google Analytics       | Product analytics                                | No               |

MongoDB has to be a replica set because the app uses transactions (creating, copying and deleting projects, invitations). MongoDB Atlas, including the free tier, already is one. With your own `mongod`, start it with `--replSet rs0` and run `rs.initiate()` once.

## Environment variables

Put them in `.env.local` for local runs, or in your host's environment in production.

| Variable                            | Required    | What it is                                                                                                       |
| ----------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `MONGO_URI`                         | Yes         | MongoDB connection string, e.g. `mongodb+srv://user:pass@cluster/pixelkit`                                       |
| `JWT_SECRET`                        | Yes         | Long random string that signs session tokens. `openssl rand -hex 32` makes one                                   |
| `CLOUDINARY_CLOUD_NAME`             | For uploads | From the Cloudinary dashboard                                                                                    |
| `CLOUDINARY_API_KEY`                | For uploads | From the Cloudinary dashboard                                                                                    |
| `CLOUDINARY_API_SECRET`             | For uploads | From the Cloudinary dashboard                                                                                    |
| `STORAGE_PROVIDER`                  | No          | Where uploads go. Only `cloudinary` exists, and it is the default                                                |
| `PROJECT_TEMPLATE`                  | No          | Id of a project copied into every new account. Leave the line out if you don't have one: new users start empty   |
| `NEXT_PUBLIC_SITE_URL`              | Recommended | Public address of your instance, e.g. `https://pixel-kit.example.com`. Used for canonical links and social cards |
| `GOOGLE_CLIENT_ID`                  | No          | Google sign-in. Without it and `GOOGLE_CLIENT_SECRET` the "Continue with Google" button is hidden                |
| `GOOGLE_CLIENT_SECRET`              | No          | Google sign-in, from the same OAuth client                                                                       |
| `GITHUB_CLIENT_ID`                  | No          | GitHub sign-in. Without it and `GITHUB_CLIENT_SECRET` the "Continue with GitHub" button is hidden                |
| `GITHUB_CLIENT_SECRET`              | No          | GitHub sign-in, from the same OAuth app                                                                          |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | No          | PostHog analytics                                                                                                |
| `NEXT_PUBLIC_POSTHOG_HOST`          | No          | PostHog host, e.g. `https://us.i.posthog.com`                                                                    |
| `NEXT_PUBLIC_GOOGLE_ANALYTIS`       | No          | Google Analytics id (the name is spelled this way in the code)                                                   |
| `NEXT_PUBLIC_GOOGLE_VERIFICATION`   | No          | Google Search Console verification code                                                                          |
| `NEXT_PUBLIC_TUTORIAL_VIDEO_URL`    | No          | YouTube, Vimeo or Loom link to the video tour shown on `/docs`. Without it the video block is hidden             |

`NEXT_PUBLIC_*` variables are written into the bundle by `pnpm build`, so they must be set when you build, not only when you start. Changing one means building again.

Minimal `.env.local`:

```env
MONGO_URI=mongodb+srv://user:pass@cluster/pixelkit
JWT_SECRET=change-me-to-a-long-random-string
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Sign in with Google or GitHub

Optional. Each provider turns on when both its variables are set.

- **Google**: in Google Cloud Console → APIs & Services → Credentials, create an OAuth client ID of type "Web application". Add `<your-origin>/api/auth/google/callback` as an authorized redirect URI. The app asks for `openid email profile`.
- **GitHub**: in GitHub → Settings → Developer settings, create an OAuth app (or a GitHub App with user authorization) with the callback URL `<your-origin>/api/auth/github/callback`. The app asks for `read:user user:email` and uses the primary verified email.

`<your-origin>` is the address people open, e.g. `https://pixel-kit.example.com` or `http://localhost:3000`; register one callback per origin you use. Preview deploys on other hosts can't sign in with a provider unless you register their callback too. The app builds the callback from the request's host (`X-Forwarded-Host` and `X-Forwarded-Proto` behind a proxy), so your proxy must pass them. Someone who signs in with a provider whose verified email matches an existing account enters that account (if that account had a password and no provider linked yet, the password is removed, because sign-up never verified that email); a new email creates an account without a password, which can set one later in Settings → Security.

## Run it locally

```bash
pnpm install --ignore-scripts
pnpm dev
```

`--ignore-scripts` is the install CI runs: bcrypt and `@napi-rs/canvas` ship prebuilt binaries, so no dependency needs its install script.

Open http://localhost:3000 and sign up: you get an organization of your own, with a copy of `PROJECT_TEMPLATE` if you set one. In development Mongoose creates the database indexes by itself.

## Prepare the database for production

In production (`NODE_ENV=production`) the app does **not** create indexes, so a new database needs them once. Run this from a checkout with `MONGO_URI` in `.env.local`:

```bash
pnpm dlx tsx --env-file=.env.local scripts/create-indexes.ts
```

It creates every index the schemas declare and never drops one, so it is safe to run again after an update.

### Coming from an old pixel-kit database

Older versions stored each project as one `data` string. If your database has projects from before the move to pages and nodes, migrate them once:

```bash
# Dry run: reads only, reports what it would do
pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts
# Apply
pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --apply
```

There is no `PROJECT_STORAGE` switch anymore: the app only reads pages and nodes, so legacy projects stay invisible until this runs. The other migrations in `scripts/` (photos to assets, organization roles, public organizations) also only matter for databases from older versions. Each one is a dry run by default; see [scripts/README.md](scripts/README.md). A new database needs none of them.

## Build and start

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

`pnpm start` listens on port 3000. Use `pnpm start -p 8080` (or `PORT=8080 pnpm start`) for another port. The build doesn't touch the database.

## Deploy on Vercel

1. Fork the repo and import it in Vercel. It detects Next.js; Node 24 comes from `engines` in `package.json`.
2. Add the environment variables above in **Settings → Environment Variables**, with `NEXT_PUBLIC_SITE_URL` set to your Vercel or custom domain.
3. Deploy, then run `scripts/create-indexes.ts` once against the production database.

## Deploy on a VPS

On any Linux server with Node 24:

```bash
git clone https://github.com/ivanglpz/pixel-kit.git
cd pixel-kit
npm install -g pnpm@11
# create .env.local with the variables above
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm dlx tsx --env-file=.env.local scripts/create-indexes.ts
pnpm start
```

Keep it running with a process manager, e.g. `pm2 start "pnpm start" --name pixel-kit`, and put a reverse proxy with TLS (Caddy, nginx) in front of port 3000. To update: `git pull`, `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm build`, restart, and run `create-indexes.ts` again.

## Deploy with Docker

The repo has no Dockerfile; this one is a starting point. Save it as `Dockerfile` in the repo root:

```dockerfile
FROM node:24-slim AS build
WORKDIR /app
RUN npm install -g pnpm@11
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
ARG NEXT_PUBLIC_POSTHOG_HOST
ARG NEXT_PUBLIC_GOOGLE_ANALYTIS
ARG NEXT_PUBLIC_GOOGLE_VERIFICATION
RUN pnpm build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
```

Use a Debian-based image (`node:24-slim`), not Alpine: the server draws screenshots and social cards with `@napi-rs/canvas`. Pass the public variables at build time and the secrets at run time:

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://pixel-kit.example.com -t pixel-kit .
docker run -d -p 3000:3000 --env-file .env.production pixel-kit
```

`.env.production` holds `MONGO_URI`, `JWT_SECRET` and the Cloudinary variables. Add a `.dockerignore` with `node_modules`, `.next` and `.env*` so local files don't end up in the image. Run `create-indexes.ts` once from your machine against the same database.

## Connect the MCP server

Every instance serves the MCP endpoint at `<your-url>/api/mcp`. Sign in to your instance, create a token in **Settings → Integrations → Access tokens** and use your own address wherever [MCP.md](MCP.md) says `<pixel-kit-url>`. For Claude Code:

```sh
claude mcp add --transport http --scope user pixel-kit https://pixel-kit.example.com/api/mcp --header "Authorization: Bearer <your-token>"
```

Claude Desktop goes through `mcp-remote`, which only allows plain `http://` for `localhost`: serve your instance over HTTPS or add `"--allow-http"` to its `args`.

## Good to know

- Anyone who can reach your instance can sign up. Keep it on a private network or behind your proxy's auth if it is only for your team.
- Sessions last 24 hours; changing `JWT_SECRET` signs everyone out.
- Uploaded images live in your Cloudinary account under `app/pixelkit/`.
