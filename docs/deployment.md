# Production deployment

The owner requires hosting on Recall. Preserve the owner-selected GitHub visibility and publish only generated static files. Do not use Sites custom hosting, create per-service DNS, issue new certificates or alter the shared tunnel.

## Routes

- Internal service Host: `math-research.local.wzhecnu.cn` on Recall nginx.
- Default public and sharing URL: `https://math-research.lookeng.cn/`, through the existing Aliyun nginx/shared-web path to the same local Host. English is the default at `/`.
- The pre-existing automatic `public.wzhecnu.cn` entry remains available for infrastructure checks; use the Lookeng URL in the public directory and delivery links.

These routes reuse shared wildcard DNS and certificates. Infrastructure configuration and secrets belong to the existing private environment, outside this repository.

## Release procedure

On Recall, use the existing GitHub identity to fast-forward the clean main checkout at `~/Playground/core/representation-theory-conjectures`. Run `npm run check` (zero dependencies, no Lean builds), then use the publisher in `~/Playground/projects/11-28-omnicas-representation-open-problems/scripts/publish-static.py`. It deploys only `dist/` into `/srv/math-research/releases/`, writes `version.json` and atomically updates `/srv/math-research/current`. Keep the previous release available for rollback.

Normal content updates need no nginx reload or DNS operation. Check `version.json` and expected content through local, automatic public and Lookeng entry routes. Append commit/release evidence to the current intake and tracking record. Never publish `research/`, source files, credentials or local project notes as static assets.

The `.openai/hosting.json` file only preserves the prior Sites identity. It is not authorization to publish production there.
