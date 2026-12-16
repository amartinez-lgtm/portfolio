# Bust previews

The public journey opens at [Generate from a photo](https://levallc.com/create). With generation off, visitors can request a quote. The existing [quote form](https://levallc.com/quote) also works directly.

## Enable or pause previews

Save `TRIPO_API_KEY` as an encrypted production secret in Cloudflare Pages and redeploy. Keep it out of client code and Git. The site ignores previous quota and email settings. No D1 binding, migrations or email service are needed. Existing databases are untouched.

[Check configuration](https://levallc.com/api/bust-preview) for `{"enabled":true}`. This only confirms a configured key and an open switch. To check generation, use a photo you have permission to share and confirm that the model loads, rotates and leads to a quote. This test can spend credits.

Anyone can submit repeated requests. Automated traffic can exhaust credits or incur charges. To pause, set the production variable `BUST_PREVIEWS_DISABLED` to `true` and redeploy. This also stops status checks. Jobs already submitted to Tripo may still complete.

## Monitor usage

Review credits and billing in the [Tripo API console](https://platform.tripo3d.ai/). Use a dedicated production key to distinguish this site in provider reports. Review automatic recharge settings. Cloudflare Pages Functions logs emit `bust_preview_submitted` for accepted jobs and `bust_preview_error` for exceptions. Log sampling and retention can affect counts.

Optionally run `npm run tripo:usage` locally with Node 22 or later. The read-only report prompts for a hidden key if `TRIPO_API_KEY` is absent. It shows account balance and up to 50 recent tasks across all projects. Tasks without reported credits are counted separately. The report does not send alerts.

## Photo handling

The browser resizes and re-encodes the photo as JPEG. After consent, the function forwards it to Tripo for an untextured model. Review Tripo's retention terms separately. The browser holds an encrypted task receipt valid for two hours. Rotating the key invalidates existing receipts. The site does not save photos, task records or visitor identities in a database. The quote draft excludes photos and model URLs.

## Public comparison assets

Use only approved public material. Strip photo metadata before adding images to `public/gallery/`. In `src/data/gallery.ts`, set the matching portrait's `images` array to its finished-print photo paths. The first appears during the close-up. Tapping it opens the interactive model with all available views.

For a matched comparison, supply one approved Tripo result and a LiDAR scan of the same subject. Set `bustComparison` in `src/data/bustComparison.ts` to an object containing `subject`, `ai` and `lidar`. Each model has a public GLB or STL `url`, a `label` and an optional `yaw` in radians. Use stable local files. The viewer normalizes display size, uses the same material and lighting and rotates both together. It compares shape, not physical dimensions.
