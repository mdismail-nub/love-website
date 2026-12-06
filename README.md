# other half

A photo-making website with solo and private two-person modes, ten original frame designs, local audio playback, and Cloudflare Pages Functions for private couple rooms.

## Features

- **Solo picture:** choose one of ten frames, capture or upload one image, adjust its crop, edit supported frame text, preview, and download a high-resolution PNG. Photos and audio remain in the browser.
- **Couple picture:** the creator captures one photo and creates a private room. A six-digit code starts a join request; the creator must approve it before the partner can view the creator photo or submit their own. Both approved members can download the completed frame.
- **Ten data-driven frames:** shared template layouts are used by the picker, room preview, and PNG renderer. They include the original strip, six reference-inspired original-art designs, and three additional layouts. No supplied reference photos, names, lyrics, logos, or watermarks are used.
- **Local audio:** choose a browser-playable audio file after the picture is ready. Native audio controls provide play, pause, and volume. Audio is never uploaded or shared.
- **Private storage:** couple photos are stored in the configured R2 bucket and served only through member-authenticated, no-store API routes.

## Run locally

1. Install packages:

   ```sh
   npm install
   ```

2. Create `.dev.vars` in the project root and set a random room-code secret. PowerShell example:

   ```powershell
   $bytes = New-Object byte[] 32
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   $secret = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
   "SESSION_TTL_DAYS=7`nROOM_CODE_SECRET=$secret" | Set-Content .dev.vars
   ```

   Do not reuse this local secret in production. `.dev.vars` is ignored by Git.

3. Apply the local D1 migrations:

   ```sh
   npm run db:migrate:local
   ```

4. Build and run Pages with Wrangler's local D1/R2 emulation:

   ```sh
   npm run pages:dev
   ```

   Open `http://127.0.0.1:8788`. Alternatively, run `npm run dev` in a second terminal for Vite hot reload; its `/api` requests proxy to the Pages server.

5. To run the focused private-room API tests, leave Pages running and execute:

   ```sh
   npm run test:security
   ```

   The integration test creates temporary local rooms. It uses only local Wrangler resources.

## Room privacy and lifecycle

- Room IDs are random identifiers, not credentials. The six-digit code is generated with Web Crypto, stored only as an HMAC using `ROOM_CODE_SECRET`, and never appears in a URL.
- Codes expire after 10 minutes and can create only one pending request. A successful creator approval transfers that request's session to the single partner and invalidates the code.
- Failed code attempts are rate-limited with progressive backoff per IP and code. Responses for invalid, expired, and unavailable codes are intentionally generic.
- Member sessions use `HttpOnly`, `SameSite=Strict` cookies (`Secure` on HTTPS). Write operations additionally require a same-origin request and a double-submit CSRF token. Room credentials are not stored in local storage.
- Every room photo read and partner photo upload verifies the session against D1. A pending requester receives no room photo URLs or metadata. R2 object URLs are never exposed.
- Photos are deleted when the creator closes the room, when an expired room is accessed, or by the hourly cleanup Worker. The disclosed maximum retention period is seven days.
- Solo and room audio files stay local in the browser and are not uploaded.
- The previous unauthenticated `/api/sessions/*` photo endpoints have been removed.

## Cloudflare resources required before production

This checkout has local D1/R2 emulation configured, but the IDs in `wrangler.toml` and `wrangler.cleanup.toml` are placeholders. **Production rooms are not ready or deployed until these steps are completed.**

1. Create a D1 database and a private R2 bucket, then update the database IDs and bucket names in both Wrangler config files. Apply `migrations/` to the same D1 database used by Pages and the cleanup Worker.
2. Set `ROOM_CODE_SECRET` as a Cloudflare Pages secret (at least 32 cryptographically random bytes); never commit it or put it in `wrangler.toml`.
3. Deploy the site through the existing Cloudflare Pages setup.
4. Deploy the separate scheduled cleanup Worker after updating `wrangler.cleanup.toml`:

   ```sh
   npx wrangler deploy --config wrangler.cleanup.toml
   ```

   It runs hourly against the same D1 and R2 bindings. Without this Worker, expired room data is removed on access but there is no production guarantee of unattended R2 cleanup.

No deployment has been run as part of this implementation.
