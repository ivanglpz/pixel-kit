# scripts

## create-indexes.ts

Creates every index declared in `src/db/adapters/mongo/schemas`. Production connects with `autoIndex: false`, so a new database needs this once (see [SELF_HOSTING.md](../SELF_HOSTING.md)):

    pnpm dlx tsx --env-file=.env.local scripts/create-indexes.ts

Safe to run again: `createIndexes` skips indexes that already exist and never drops one.

## migrate-projects-to-nodes.ts

Moves every project stored as one `data` string (storage "legacy") to the `pages` and `nodes` collections, and creates the declared indexes.

Dry run by default (reads only, writes nothing):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts

Indexes only (before the deploy, writes no project data):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --indexes

Apply:

    pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --apply

The cutover is done: every project in production is stored as "nodes", and the app no longer reads or writes `data` (there is no `PROJECT_STORAGE` switch anymore). The script reads `data` straight from the `projects` collection, because the `Project` schema no longer declares it.

Safe to run again: projects already in "nodes" are skipped. Projects with unreadable nodes are reported and left alone.

## migrate-photos-to-assets.ts

Copies every row of the old `photos` collection to `assets` with the same `_id`, so uploaded images and project thumbnails go through the new asset service. Layers keep their `src`; usage is matched by exact URL (`asset.url === image.src`).

Inventory by default (reads only, writes nothing): photos by purpose, unreadable photos, shared storage keys, photos already copied, photos that will be skipped (missing project, older or conflicting thumbnail), IMAGE layers that match an asset URL, Cloudinary URLs without asset, external URLs, and legacy projects with images:

    pnpm dlx tsx --env-file=.env.local scripts/migrate-photos-to-assets.ts

Indexes only (writes no data):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-photos-to-assets.ts --indexes

Apply:

    pnpm dlx tsx --env-file=.env.local scripts/migrate-photos-to-assets.ts --apply

Orphans (Cloudinary keys under `app/pixelkit/projects/` with no asset; reports only, never deletes):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-photos-to-assets.ts --orphans

Cutover order (main and the branch share the database):

1. Inventory.
2. `--indexes` and `--apply` before the deploy: main doesn't read `assets`, so copying early breaks nothing.
3. Deploy with `STORAGE_PROVIDER` unset or `cloudinary`.
4. `--apply` again: copies what main uploaded between steps 2 and 3.
5. Optional: `--orphans`.

Safe to run again: each photo is an upsert by `_id` with `$setOnInsert`, so existing assets are never changed. The `photos` collection stays in place.

## migrate-organization-roles.ts

Moves organization members and invitations to the roles owner, admin, editor and viewer: member becomes editor; developer, designer and commenter become viewer. It also stores invitation emails trimmed and in lowercase, and creates the invitation index `{ organization, email, status }`.

Dry run by default (reads only, writes nothing): members by role, invitations by role, and invitation emails that are not normalized:

    pnpm dlx tsx --env-file=.env.local scripts/migrate-organization-roles.ts

Apply (one transaction for the role and email updates, then the indexes):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-organization-roles.ts --apply

Run it after the members phase is deployed. Until then the server already reads the old roles with the same mapping (`normalizeRole`), so the order is safe. Safe to run again: nothing left to map means nothing is written. Unknown roles are reported and left alone; the server reads them as viewer.

## migrate-public-organizations.ts

Creates the two indexes of the public organization gallery. Production connects with `autoIndex: false`, so without this script they don't exist:

- `organizations.slug_unique_when_set`: unique `{ slug: 1 }` with `partialFilterExpression: { slug: { $type: "string" } }`, so organizations without a slug never collide.
- `projects.organization_public_recent`: `{ organization: 1, isPublic: 1, updatedAt: -1, _id: -1 }`, used by the paginated gallery query.

The new organization fields (`isPublic`, `slug`, `description`, `websiteUrl`) are optional with defaults, so there is no data to move: existing organizations stay private.

Dry run by default (reads only, writes nothing): which of the two indexes exist, public organizations, organizations with a slug and duplicated slugs:

    pnpm dlx tsx --env-file=.env.local scripts/migrate-public-organizations.ts

Apply (stops before writing if any slug is duplicated):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-public-organizations.ts --apply

Run it before deploying the gallery. Safe to run again: `createIndex` with the same spec does nothing, and no index is ever dropped.

## migrate-share-slugs.ts

Superseded by the migration `202612041200-backfill-share-slugs`, which runs with `pnpm migrate` or when the server starts (see ARCHITECTURE.md, section 11). This script stays as a dry-run report and for creating the indexes.

Gives every organization and project the friendly slug used by `/o/<org>` and `/o/<org>/project/<project>`, and creates the indexes it needs. Nothing is deleted or overwritten:

- Organizations and projects with a slug keep it. Their slug is only added to `share_slugs` (the history that old links redirect from).
- A missing slug is written with `$set` on a filter that matches only documents without a slug (`slug: null` matches a missing or null field, never a string), and the slug is claimed first with `$setOnInsert`.
- Slugs come from the name; reserved words and taken slugs get a numbered suffix (`name-2`).
- Indexes created with `createIndex` (safe to repeat): `share_slugs.kind_scope_slug_unique`, `share_slugs.kind_target` and `projects.organization_slug_unique`.

It connects only through `MONGO_URI`, so each environment is a separate run with its own database. Before anything else it prints the host and database name (never the user or password) and whether the run is a dry run or `--apply`. The dry run is the default and writes nothing; it prints how many organizations and projects already have a slug, how many are pending, how many names are reserved words, how many collisions get a suffix and how many history claims are missing.

Safe to run again: with nothing pending it reports 0 pending and writes nothing. The server tolerates entities without a slug (they keep working at `/project/<id>`), so running the script is not a deploy gate.

Develop (with the develop `MONGO_URI`):

1. Dry run and read the counts and the host/database it prints:

       pnpm dlx tsx --env-file=.env.local scripts/migrate-share-slugs.ts

2. Apply:

       pnpm dlx tsx --env-file=.env.local scripts/migrate-share-slugs.ts --apply

3. Run the dry run again: it must report 0 pending.

Production (with the production `MONGO_URI`, in a separate run):

1. Dry run, check that the printed host and database are production:

       pnpm dlx tsx --env-file=.env.local scripts/migrate-share-slugs.ts

2. Apply:

       pnpm dlx tsx --env-file=.env.local scripts/migrate-share-slugs.ts --apply

3. Deploy.
4. Run the dry run and `--apply` once more after the deploy, to cover projects and organizations created between the first run and the deploy by the old code. It reports 0 pending when nothing is left.

## sync-fonts.ts

Downloads the curated font catalog from Fontsource: one latin TTF per weight to `public/fonts/<id>/<id>-<weight>.ttf`, the family license to `public/fonts/<id>/LICENSE.txt`, and writes `src/editor/core/fonts/font-catalog.data.ts` (families, categories, weights and aliases such as `Arial` → Arimo).

    pnpm exec tsx scripts/sync-fonts.ts

Checks before writing anything: every file must match the sha256 in `scripts/fonts-lock.json` (versions are pinned there), only OFL-1.1 and Apache-2.0 licenses are accepted, every file must start with TTF magic bytes, and the whole catalog must stay under 20 MB. Any failure exits with code 1. Safe to run again: with the same lock it writes the same files.

To add a family, add its Fontsource id and category to `FAMILIES` in the script (or an alias to `ALIASES`) and run it. Commit the fonts, the generated data file and the updated lock together. Fonts are never loaded from anywhere else: the `pixel-kit/fonts-through-catalog` lint rule blocks `FontFace`, `@font-face`, Google Fonts URLs and `/fonts/` paths outside the catalog.
