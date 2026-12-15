# CircleSpy live chat

This is a live, **unencrypted** text-chat pilot hosted as a Node.js web service. Visitors use the public chat page; the investigator signs in using an email one-time passcode. The authorized investigator account is fixed in the server code to user ID `6363499280` and email `circlespy.agreements@proton.me`. There is no investigator registration.

## Render configuration

Set these environment variables on the Render web service:
- `RESEND_API_KEY` — secret API key from Resend; never expose it in browser code or Git.
- `OTP_FROM_EMAIL` — optional; defaults to `CircleSpy Security <security@notify.circle-spy.com>`. The sending domain must be verified in Resend.

The service uses Node's built-in `fetch` to call Resend; no Resend SDK dependency is required. The OTP expires after five minutes and is limited by server-side request and attempt throttles. The investigator session is an HttpOnly, Secure, SameSite=Strict cookie with an eight-hour expiry. A successful new OTP login revokes and replaces the previous investigator session, so only one session remains authorized at a time.

## Local run

Use Node.js 20 or newer:
```sh
cd device-chat
npm install
export RESEND_API_KEY="your-resend-api-key"
npm start
```
The local test address is http://localhost:8787. Visitor view is / and investigator view is /?mode=admin. For local HTTP, secure cookies will not work; test the OTP login on the HTTPS Render deployment.

## Important limitations

- This pilot sends ordinary plaintext chat messages; it is **not end-to-end encrypted**. Do not send passwords, financial details, or highly sensitive information.
- No file attachments, visitor OTP, or message queue while the investigator is offline. Visitors are asked to contact CircleSpy during 11 AM–4 PM IST.
- Chat messages are not stored in a server database. The investigator inbox is stored in that browser's localStorage; clearing browser data loses that local history.
- OTP records and the single active investigator session are held in service memory. A Render restart/deploy clears the active session; simply request a new email code to sign in again.
- A newly verified OTP login invalidates the previous investigator session. Protect the authorized email account and Render account with strong passwords and MFA.
- Render's free instance can spin down when inactive, delaying the first request. This is a pilot, not a high-availability or audited secure messaging system.
- Test visitor-to-investigator and investigator-to-visitor messaging, offline behavior, email delivery, and session replacement before advertising chat availability.
