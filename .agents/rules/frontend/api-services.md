---
trigger: glob
description: External API access must use fetchHelper from services modules.
globs: web/src/services/**/*.ts, web/src/lib/fetch-helper.ts
---

# External API (`fetchHelper`)

- **Single entry:** All HTTP requests to the external backend must use `fetchHelper` from `web/src/lib/fetch-helper.ts`. Do not call `fetch` directly for API traffic in components, hooks, or routes.
- **Location:** Put API functions in `web/src/services/` (one file per domain or resource, e.g. `services/users.ts`, `services/health.ts`). Export them from `web/src/services/index.ts` when useful for consumers.
- **Configuration:** Set `VITE_API_BASE_URL` in `.env.local` (absolute URL, no trailing slash). Relative paths passed to `fetchHelper` are resolved against this base; absolute `http(s)://` URLs are left as-is.
- **Errors:** Catch `FetchHelperError` when you need `status` or parsed error `body`. Non-OK responses throw; OK responses return parsed JSON (or `undefined` for empty bodies).
- **JSON bodies:** Use the `json` option on the second argument to send JSON; do not manually `JSON.stringify` into `body` unless you have a special case.
