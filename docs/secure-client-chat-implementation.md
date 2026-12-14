# CircleSpy Secure Client Chat — Implementation Specification

Status: Matrix E2EE architecture accepted; implementation and deployment are not yet complete. This is not an operational chat service.

## Product scope
- Website: CircleSpy only.
- Client identity: required name field; a name is self-declared, not identity verification.
- Messaging: one-to-one, text only. No attachments in MVP.
- Administrator: one owner-controlled account, no investigator/partner accounts.
- Administrator devices: multiple devices, each explicitly verified.
- Public website remains a static marketing site. Messaging services run separately.

## Proposed architecture
1. CircleSpy's static GitHub Pages website links to a dedicated chat application at `chat.circle-spy.com`.
2. The chat application uses matrix-js-sdk and the Matrix Client-Server API.
3. etke.cc is the selected managed Matrix provider. Use its Cloud Hosting option so etke rents and maintains the VPS; CircleSpy does not administer a server.
4. Use a Matrix homeserver identity/domain such as `matrix.circle-spy.com`, subject to etke confirming its custom-domain setup and DNS requirements. Keep the visitor UI at `chat.circle-spy.com` and the owner portal at `secure.circle-spy.com`.
5. Each client conversation is a private encrypted direct room containing one pseudonymous visitor account and the CircleSpy owner account only.
6. The owner uses one Matrix account across explicitly verified devices. Configure cross-signing, device verification and encrypted key backup.
7. No plaintext message content is sent to analytics, application logs, email, or error reporting.
8. GitHub stores source code only. Any small account-provisioning endpoint or edge function must keep secrets outside GitHub and the browser; it is not a self-managed Matrix server.

Selected direction: Matrix using matrix-js-sdk with its Rust/WASM E2EE implementation and a dedicated self-hosted Synapse homeserver. This is not Signal Protocol or Criptext compatibility. Pin reviewed SDK/server versions, verify current browser support and advisories, and do not write custom cryptography.

## Security decisions
- A required name does not prove a client's identity.
- Do not claim end-to-end encryption until the working implementation passes independent security review and negative tests.
- The server may observe metadata such as IP addresses, timestamps, account/room identifiers, and traffic patterns.
- Browser-based encryption has a supply-chain limitation: a compromised server could serve malicious JavaScript. Pin and review releases, deploy strict CSP and security headers, restrict administrative access, and consider a separately distributed trusted client for higher assurance.
- A secure recovery process is mandatory. Loss of all verified devices and recovery material may make historical messages unrecoverable.
- No message previews or message bodies in push/email notifications.
- Do not add analytics trackers to chat or admin routes.
- Define retention, deletion, incident response, and privacy notice before public launch.
- Use TLS, MFA, rate limits, abuse controls, secure cookies, CSRF protections where applicable, and audited dependencies.
- Keep secrets out of GitHub and browser bundles. Use server-side environment configuration or a secret manager.
- Disable open registration for administrator accounts; create the single admin account through a controlled process.
- Visitor chat should require no SMS/email OTP. Prefer a server-created, random pseudonymous Matrix account per browser session, protected by rate limits and abuse controls. Never expose a Matrix registration shared secret or admin token in browser JavaScript.
- Do not assume Matrix guest access is compatible with every E2EE client flow. Synapse guest accounts can join rooms explicitly marked for guest access and the Matrix spec exposes guest key endpoints, but guest support, encrypted-room creation, key persistence and recovery must be proven in the chosen matrix-js-sdk/Element version before selecting this route. If guest mode fails the E2EE tests, use a small serverless provisioning endpoint (e.g. an edge function) to create ordinary pseudonymous accounts without OTP; no dedicated server administration is needed.
- Keep federation disabled unless there is a documented requirement.

## MVP journeys
### Client
1. Open CircleSpy's secure-chat entry point.
2. Read a privacy and limitations notice.
3. Enter a display name and accept the notice.
4. Start a private conversation and receive a high-entropy return credential.
5. Send and receive text messages.
6. Return using the credential; do not rely on the display name as authentication.

### Administrator
1. Sign in with a unique account and MFA.
2. Verify the device on first use.
3. Approve additional devices using an already trusted device or recovery material.
4. See a list of conversations with minimal metadata.
5. Open a conversation and reply.
6. Sign out; sessions expire automatically.

## Proposed deployment
- Public marketing site: existing GitHub Pages deployment.
- Visitor chat UI: `chat.circle-spy.com` (GitHub Pages/static frontend where feasible).
- Administrator portal: `secure.circle-spy.com` (separate protected frontend and authentication flow).
- Matrix homeserver: `matrix.circle-spy.com` (etke-managed Cloud Hosting; confirm supported custom-domain routing with etke).
- etke cloud hosting uses infrastructure rented and managed by etke; choose the smallest suitable hosted plan for the pilot and confirm capacity with etke.
- Disable media uploads at the application and server layers for the text-only MVP.
- Configure DNS and TLS according to etke's onboarding instructions; do not change DNS until etke provides the exact records and confirms the custom-domain arrangement.

These are selected target hostnames only; no DNS, hosting order, account, or deployment has been completed.

## Delivery milestones
1. etke onboarding: request managed Cloud Hosting, Synapse, Element Web, custom Matrix domain support, backup/restore details, registration controls, and security/maintenance scope.
2. Provisioning: complete etke order and payment directly with the provider; receive server/domain details and initial owner account securely.
3. DNS: add only the exact records etke supplies for `matrix.circle-spy.com`; separately configure `chat.circle-spy.com` and `secure.circle-spy.com` for their frontends.
4. E2EE proof of concept: test matrix-js-sdk Rust/WASM crypto, private direct rooms, guest or pseudonymous no-OTP account provisioning, device verification and recovery.
5. Visitor experience: name-only entry, privacy notice, no OTP, one-to-one encrypted chat, safe return credential and no attachments.
6. Owner experience: separate portal, password + WebAuthn/YubiKey, inbox, replies, owner device verification, key backup and recovery.
7. Security validation: unauthorized-room access tests, ciphertext-only server storage, key/device tests, session tests, logging review, CSP/dependency review, backup/restore test and independent security review.
8. Controlled pilot: invite a small group, test recovery and abuse controls, then enable the website entry point.

## Acceptance criteria
- A client cannot discover or access another client's conversation.
- Only the client and CircleSpy administrator can decrypt conversation content.
- An unverified administrator device cannot silently gain historical message access.
- The homeserver and database contain no readable message body.
- Message content is absent from logs, analytics, notifications and crash reports.
- Client return credentials are high entropy, protected from referrer leakage, and revocable/expiring.
- Administrator MFA, session expiry, device revocation, key backup and recovery are tested.
- Text-only scope is enforced server-side, not merely hidden in the interface.
- A documented retention and deletion policy is implemented and tested.


## Confirmed interaction and UX decisions (2026-12-14)

### Hosting and no-OTP decision
- User selected etke.cc managed Matrix hosting and `chat.circle-spy.com` as the visitor-facing chat URL.
- Prefer etke Cloud Hosting (provider-rented and provider-managed server); user does not want to administer AWS, Linux, or a VPS.
- Visitors should not receive SMS or email OTPs. The display name is not verified identity.
- Preferred design is an automatically provisioned pseudonymous Matrix account for each visitor/browser, with strong random credentials generated server-side and never exposed to other visitors. Apply rate limits, anti-abuse controls and expiration/revocation.
- Evaluate Matrix guest access as a possible simpler alternative, but do not assume it supports the complete E2EE and recovery flow. The Synapse documentation warns that registration without verification is a spam/abuse vector; the Matrix spec documents guest key endpoints. Prove the exact guest + encrypted-room + device-key flow before choosing it.
- If guest E2EE is not reliable, use a small serverless/edge provisioning function to create pseudonymous accounts without OTP. This still avoids managing a server, but GitHub Pages alone cannot safely hold privileged registration secrets.
- Proposed service separation: `chat.circle-spy.com` (visitor UI), `matrix.circle-spy.com` (etke homeserver), `secure.circle-spy.com` (owner portal). Ask etke to confirm custom-domain support and exact DNS records before changing DNS.


### Website entry point
- Reuse the existing top-right "Speak to an Investigator" call to action.
- Clicking it opens an accessible, mobile-friendly modal/pop-up rather than navigating immediately away.
- The modal offers enquiry categories: matrimonial, corporate, missing person/property, employee/internal, digital/cyber, and other confidential matter.
- After category selection, collect the client's name and show a short privacy notice before opening the conversation.
- Provide a free-text first message and then a familiar one-to-one chat interface.
- Do not send chat message text to Google Analytics or other tracking tools.
- Keep the entry point disabled or clearly marked "coming soon" until the secure service is actually operational.

### Administrator portal
- Separate webpage at the proposed https://secure.circle-spy.com.
- Username and password plus mandatory phishing-resistant FIDO2/WebAuthn security-key authentication.
- Support YubiKey as a WebAuthn authenticator. Permit more than one registered key so the owner can keep a separately stored backup key.
- Device enrollment and revocation are administrator-controlled; new devices must be verified before they can access message history.
- Do not implement custom YubiKey challenge-response. Use standards-based WebAuthn and a maintained authentication library.
- Provide an inbox, unread state, client display name, enquiry category, conversation history, and reply composer.
- Do not show message contents in email or push notifications.

## Encryption target: Matrix end-to-end encryption

The user has accepted Matrix E2EE as an alternative to Signal Protocol. CircleSpy must not claim Signal Protocol, Criptext compatibility, or Criptext endorsement.

Criptext's published 2018 white paper says its email encryption system used the open-source Signal Protocol library, device-held private keys, ratcheting/ephemeral message keys, and optional key verification. It also documents an email-specific construction (including AES-256-CBC and HMAC-SHA256) for that product. This project must not blindly copy that legacy email-specific construction.

For CircleSpy:
- Use matrix-js-sdk with its Rust/WASM crypto module for browser-side encryption and decryption.
- Use Matrix encrypted direct-message rooms and the supported device verification, cross-signing, and encrypted key-backup flows.
- Keep private device keys on the user's devices; explicitly verify each additional owner device before it can decrypt conversations.
- The Synapse homeserver and database must store and relay ciphertext, not readable message bodies.
- No custom encryption algorithms, key exchange, or ratchets.
- Treat a protocol name alone as insufficient proof: require code review, threat modelling, tests for server-blind storage and device revocation, and independent security review before launch.

## Architecture decision gate

Matrix is now the selected implementation direction. The technical proof of concept must demonstrate:
1. Browser client support for strong E2EE and identity verification.
2. Secure one-to-one client-to-owner messaging.
3. Owner's multi-device verification and encrypted history/key sharing.
4. WebAuthn/YubiKey protection for the administrator portal.
5. The relay/database cannot read message plaintext.
6. No hidden fallback to unencrypted messaging.

Proceed with Matrix only if the proof of concept satisfies all six requirements. No bespoke cryptography.


## Blockers before deployment
- etke.cc has been selected, but no order, payment, account, or managed server has been provisioned.
- DNS access for proposed subdomains is not available in this repository.
- No server secrets, administrator credentials, or recovery material have been created.
- No Matrix E2EE client/server proof of concept or security review has been completed.

Never place passwords, API tokens, private keys, recovery keys, or client messages in this repository or a GitHub issue.