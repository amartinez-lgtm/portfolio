# Bust previews

The public journey opens at [Generate from a photo](https://levallc.com/busts/#generate). With generation off, visitors can request a quote. The existing [quote form](https://levallc.com/busts/#commission) also works directly.

## Enable Tripo AI on Cloudflare Pages

1. Create a D1 database and run the SQL in `migrations/0001_bust_previews.sql` in its console. Bind the database to Pages as `BUST_DB`.
2. Set `TRIPO_API_KEY` as an encrypted Pages secret. Never put it in a Vite variable, an issue or a commit.
3. Set `BUST_DAILY_LIMIT` and `BUST_PER_IP_LIMIT` to positive integer counts of generation attempts per UTC day. The IP limit must be no higher than the global limit. Each attempt can use Tripo credits, including attempts that fail after submission. Set provider spending controls before enabling the feature. An IP address can represent several people on a shared network.
4. Deploy with the new bindings. Check `GET /api/bust-preview` for `enabled: true`. That reports configuration only. Test an authorized portrait through completion, including GLB loading from the signed Tripo URL, before promoting previews. Remove the API key or set the daily cap to zero and redeploy to turn generation off.

The browser resizes the photo and re-encodes it as JPEG before submission. The visitor must consent to sending the image to Tripo. The Pages Function forwards the photo and requests an untextured model. It never saves the photo or model to D1. Review Tripo's current retention and usage terms separately.

The function reserves each attempt with a single conditional SQL statement. D1 stores the UTC date, a daily hash of the client IP, a hashed random lookup ticket and the provider task ID. Polls accept today and yesterday's tickets. The next attempted upload deletes older rows. Browser state is temporary. Closing the window does not cancel a submitted provider job. The quote draft does not include uploaded files or signed model URLs.

## Public comparison assets

Use only approved public material. Strip photo metadata before adding images to `public/gallery/`. In `src/data/gallery.ts`, set the matching portrait's `images` array to its finished-print photo paths. The first appears during the close-up. Tapping it opens the interactive model with all available views.

For a matched comparison, supply one approved Tripo result and a LiDAR scan of the same subject. Set `bustComparison` in `src/data/bustComparison.ts` to an object containing `subject`, `ai` and `lidar`. Each model has a public GLB or STL `url`, a `label` and an optional `yaw` in radians. Use stable local files. The viewer normalizes display size, uses the same material and lighting and rotates both together. It compares shape, not physical dimensions.
