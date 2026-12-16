# Bust previews

The public journey opens at [Generate from a photo](https://levallc.com/create). With generation off, visitors can request a quote. The existing [quote form](https://levallc.com/quote) also works directly.

## Guided setup on your computer

1. Install [Node.js 22 or newer](https://nodejs.org/). Open the extracted setup folder or an up-to-date checkout of this repository in a terminal. The setup uses Node's built-in tools and needs no package installation.
2. In [Tripo's API console](https://platform.tripo3d.ai/), create an API key, check API credits and set spending controls. A consumer subscription may have a separate balance.
3. In [Cloudflare](https://dash.cloudflare.com/), copy the **Account ID** for the account hosting the `portfolio` Pages project. Create a [custom API token](https://dash.cloudflare.com/profile/api-tokens) scoped to just that account with **Cloudflare Pages Edit** and **D1 Edit**. Use a short expiration.
4. Run `node scripts/setup-tripo.mjs`. Paste the account ID, Cloudflare token and Tripo key when prompted. Secret input stays invisible. Never paste credentials into chat, a shell command or a commit.
5. Choose a site-wide maximum number of attempts per UTC day within your budget. Type `email` to allow one attempt per verified email each UTC day. This requires `RESEND_API_KEY` and `RESEND_FROM` on the production Pages project with a verified sender. For a shared network limit without verification, type `ip` instead. The script checks the API balance and the production project first. Type `ENABLE` only when the displayed settings look right.
6. The script creates or reuses D1, installs its schema, sets the production secret and limits, and redeploys the current production build. Once the check passes, revoke the temporary Cloudflare token. Keep the Tripo key active.
7. At [Create](https://levallc.com/create), try one photo you have permission to use. This final check consumes credits. Verify the model loads, rotates and can lead to a quote.

## Manual Cloudflare setup

1. Create a D1 database and run the SQL in `migrations/0001_bust_previews.sql` and `migrations/0002_bust_codes.sql` in its console. Bind the database to Pages as `BUST_DB`.
2. Set `TRIPO_API_KEY` as an encrypted Pages secret. Never put it in a Vite variable, an issue or a commit.
3. Set `BUST_IDENTITY` to `email` or `ip`. Email mode uses one attempt per verified address. Set `BUST_DAILY_LIMIT` and `BUST_PER_IP_LIMIT` to positive integer counts of generation attempts per UTC day. The IP limit must be no higher than the global limit. Each attempt can use Tripo credits, including attempts that fail after submission. Set provider spending controls before enabling the feature. An IP address can represent several people on a shared network.
4. Deploy with the new bindings. Check `GET /api/bust-preview` for `enabled: true`. That reports configuration only. Test an authorized portrait through completion, including GLB loading from the signed Tripo URL, before promoting previews. Remove the API key or set the daily cap to zero and redeploy to turn generation off.

The browser resizes the photo and re-encodes it as JPEG before submission. The visitor must consent to sending the image to Tripo. The Pages Function forwards the photo and requests an untextured model. It never saves the photo or model to D1. Review Tripo's current retention and usage terms separately.

The function reserves each attempt with a single conditional SQL statement. D1 stores the UTC date, a daily hash of the email address or client IP, a hashed random lookup ticket and the provider task ID. Polls accept today and yesterday's tickets. The next attempted upload deletes older rows. Browser state is temporary. Closing the window does not cancel a submitted provider job. The quote draft does not include uploaded files or signed model URLs.

Email mode sends a six-digit code through Resend on request. Each code expires after ten minutes or at midnight UTC, whichever comes first. D1 stores a challenge ID, code digest, hashed sender IP and email, timestamp and attempt count. Code requests clean up entries older than 24 hours. Resend receives the email address. Tripo receives the photo without the email address. The quota applies to verified addresses. One person can have several addresses.

## Public comparison assets

Use only approved public material. Strip photo metadata before adding images to `public/gallery/`. In `src/data/gallery.ts`, set the matching portrait's `images` array to its finished-print photo paths. The first appears during the close-up. Tapping it opens the interactive model with all available views.

For a matched comparison, supply one approved Tripo result and a LiDAR scan of the same subject. Set `bustComparison` in `src/data/bustComparison.ts` to an object containing `subject`, `ai` and `lidar`. Each model has a public GLB or STL `url`, a `label` and an optional `yaw` in radians. Use stable local files. The viewer normalizes display size, uses the same material and lighting and rotates both together. It compares shape, not physical dimensions.
