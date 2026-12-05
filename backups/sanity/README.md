# Sanity backups (new studio `daxfkv44`)

Full exports of the `production` dataset (documents incl. drafts, asset *documents* only, no binaries), taken before migrations.

| File | Taken | Why |
|---|---|---|
| `daxfkv44-production-2026-12-05.ndjson` | 2026-12-05 | before the artist port (Phase 2 of `docs/artist-port-implementation-plan.md`), 566 docs |

Restore (overwrites every doc with the same `_id`; docs created later stay):

```sh
npx sanity dataset import backups/sanity/daxfkv44-production-2026-12-05.ndjson production --replace
```

To also remove docs added by the artist port, delete them first:
`*[_type in ["artistProject","artistCategory","artistPage"] || _id match "photo-artist-*"]`.
