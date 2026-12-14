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

## Blockers before deployment
- Hosting/VPS provider and account are not yet selected or connected.
- DNS access for proposed subdomains is not available in this repository.
- No server secrets, administrator credentials, or recovery material have been created.
- No E2EE client/server proof of concept or security review has been completed.

Never place passwords, API tokens, private keys, recovery keys, or client messages in this repository or a GitHub issue.