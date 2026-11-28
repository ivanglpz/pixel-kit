# scripts

## migrate-projects-to-nodes.ts

Moves every project stored as one `data` string (storage "legacy") to the `pages` and `nodes` collections, and creates the declared indexes.

Dry run by default (reads only, writes nothing):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts

Indexes only (before the deploy, writes no project data):

    pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --indexes

Apply:

    pnpm dlx tsx --env-file=.env.local scripts/migrate-projects-to-nodes.ts --apply

Cutover order (the feature branch and main share the database):

1. `--indexes`: creates the indexes of pages, nodes and projects, so the deployed code never scans a collection.
2. Deploy the branch with `PROJECT_STORAGE` unset (it defaults to "legacy"): saves and new projects keep writing `data`, as main does.
3. Dry run, then `--apply`: moves the legacy projects to pages and nodes. Each project moves in its own transaction and is skipped if a save already moved it.
4. Close main (or deploy the same code to it), set `PROJECT_STORAGE=nodes` and redeploy, so no writer keeps using `data`.

Safe to run again: projects already in "nodes" are skipped. `data` stays in place, so the old format can still be read. Projects with unreadable nodes are reported and left alone.
