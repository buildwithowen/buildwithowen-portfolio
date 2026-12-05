# RZE client proposal and video preview

Route: `/sampleadscreative/rze-travel-tours`

The proposal and video require a password. The video is a separately watermarked copy in a private Vercel Blob store. Source media and credentials in `private-assets/`, plus `.env*` and `.vercel/`, must remain outside Git.

## Access

- `RZE_PREVIEW_PASSWORD_HASH`: client password encoded as `salt:scryptHex`.
- `RZE_PREVIEW_OWNER_PASSWORD_HASH`: owner-only password using the same encoding.
- `RZE_PREVIEW_SESSION_SECRET`: HMAC signing secret for HttpOnly, SameSite=Strict cookies; cookies are Secure in production.
- `BLOB_READ_WRITE_TOKEN`: scoped credential injected by the connected private Blob store.
- `CRON_SECRET`: bearer authorization for the daily cleanup endpoint.

The first successful **client** login atomically creates `client-previews/rze-travel-tours/first-view.json`. Its expiry is fixed at 72 hours and does not reset on subsequent logins. Owner access lasts six hours and never starts the client's timer. Keep owner credentials separate from client credentials.

All video requests enforce both the session and the persisted expiry before reading storage. Access stops at expiry. Vercel Cron runs daily at 03:00 UTC (11:00 Asia/Manila) to delete an expired hosted video, so physical deletion can follow access expiry by up to one day. The expiry record is deliberately retained so another login cannot restart access. The local original remains untouched.

No-index metadata and hidden download controls are supplementary UX measures, not access control. An authenticated viewer can still record or save the watermarked preview.

## Verification

`node scripts/test-rze-preview.mjs` validates signatures, expiry, repeated/concurrent access, owner access and cleanup using mocked storage. It does not start a live timer or delete live media.

Use the owner password for live browser checks. Do not use the client password for smoke tests, and do not delete or overwrite the persisted first-view record to reset an active preview.
