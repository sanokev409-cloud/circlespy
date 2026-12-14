# CircleSpy Secure Client Chat — Implementation Specification

Status: Development planning and repository scaffold only. This is not a deployed or operational chat service.

## Product scope
- Website: CircleSpy only.
- Client identity: required name field; a name is self-declared, not identity verification.
- Messaging: one-to-one, text only. No attachments in MVP.
- Administrator: one owner-controlled account, no investigator/partner accounts.
- Administrator devices: multiple devices, each explicitly verified.
- Public website remains a static marketing site. Messaging services run separately.

## Proposed architecture
1. CircleSpy website links to a dedicated chat application.
2. Chat application uses a maintained Matrix client implementation and Matrix Client-Server API.
3. A dedicated, hardened Matrix Synapse deployment stores encrypted room events and routes messages.
4. Each client conversation is private and invite-only. Client and administrator are the only members.
5. The administrator uses one account on multiple verified devices. Cross-signing, device verification and encrypted key backup must be configured and tested.
6. No plaintext message content is sent to analytics, application logs, email, or error reporting.

Technology selection is provisional pending a proof of concept. Verify current maintenance, supported browsers, security advisories, licensing, and device/key-verification capabilities before committing to a web SDK. Do not write custom cryptography.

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
- Disable federation unless there is a documented requirement.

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
- Client application: dedicated subdomain, proposed chat.circle-spy.com.
- Administrator application: separate protected route or subdomain, proposed secure.circle-spy.com.
- Matrix homeserver: dedicated VPS and hostname, proposed matrix.circle-spy.com.
- Database and storage: private to the VPS; disable media upload endpoints for text-only MVP.
- DNS, TLS certificates, firewall, backups, monitoring, patching, and restore tests are required before launch.

These hostnames are proposals only; no DNS or hosting changes have been made.

## Delivery milestones
1. Architecture proof of concept: Matrix server, client SDK compatibility, private room creation, encryption and device verification.
2. Server hardening: registration policy, federation policy, reverse proxy, TLS, firewall, backups, monitoring and retention.
3. Client experience: branded name-entry flow, consent notice, conversation creation, safe return credential and text-only UI.
4. Administrator experience: single owner account, MFA, inbox, replies, device verification and recovery.
5. Security validation: unauthorized-room access tests, key/device tests, session tests, logging review, CSP/dependency review, backup/restore test and independent security review.
6. Controlled launch: limited pilot, privacy notice, support process, then public website link.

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

## Encryption target: Criptext-inspired, Signal Protocol-based E2EE

The user's requested "Criptext standard" is interpreted as the end-to-end encryption approach documented by Criptext, not as a request to copy Criptext's email product or claim compatibility with it.

Criptext's published 2018 white paper says its email encryption system used the open-source Signal Protocol library, device-held private keys, ratcheting/ephemeral message keys, and optional key verification. It also documents an email-specific construction (including AES-256-CBC and HMAC-SHA256) for that product. This project must not blindly copy that legacy email-specific construction.

For CircleSpy:
- Target the current, maintained Signal Protocol specification/implementation and its supported session establishment and Double Ratchet design, subject to a feasibility and licensing review.
- Use a maintained library; do not implement cryptographic primitives, key exchange, or ratchets ourselves.
- Generate and keep private identity/session keys on the user's device where the selected client architecture supports it.
- Encrypt message bodies before they leave the sending client; the relay/server stores and forwards ciphertext only.
- Support identity-key verification (QR/safety-number or equivalent) and clear warnings when a contact/device key changes.
- Ensure administrator multi-device access uses explicit device linking/verification and secure encrypted key transfer. Do not silently copy private keys to a new device.
- Design for forward secrecy and post-compromise recovery as provided by the selected current protocol implementation.
- Record that this is "Criptext-inspired / Signal Protocol-based" only after technical verification; do not state "Criptext certified", "Criptext compatible", or imply Criptext endorses CircleSpy.
- A protocol name alone is not proof of correct E2EE. Require code review, threat modelling, security tests and preferably independent cryptographic review before launch.

## Architecture decision gate

The earlier Matrix/Synapse proposal remains one candidate, but it is not automatically accepted as the implementation. Before choosing Matrix or a custom Signal-Protocol-based client/relay, run a technical spike that proves:
1. Browser client support for strong E2EE and identity verification.
2. Secure one-to-one client-to-owner messaging.
3. Owner's multi-device verification and encrypted history/key sharing.
4. WebAuthn/YubiKey protection for the administrator portal.
5. The relay/database cannot read message plaintext.
6. No hidden fallback to unencrypted messaging.

Choose the lowest-risk maintained architecture that satisfies all six. If Matrix cannot meet the desired branded UX and client key model without weakening security, evaluate a maintained Signal-Protocol-based messaging implementation instead. No bespoke crypto.


## Blockers before deployment
- Hosting/VPS provider and account are not yet selected or connected.
- DNS access for proposed subdomains is not available in this repository.
- No server secrets, administrator credentials, or recovery material have been created.
- No E2EE client/server proof of concept or security review has been completed.

Never place passwords, API tokens, private keys, recovery keys, or client messages in this repository or a GitHub issue.