# Architecture Decision Record: CircleSpy encrypted messaging

Date: 2026-12-14
Status: Decision accepted by product owner; Matrix E2EE selected for implementation. Production launch remains gated on deployment and security validation.

## Context
CircleSpy requires a browser-based, one-to-one, text-only client chat; a separate owner-only inbox; named clients; one owner account across multiple verified devices; username/password plus YubiKey (FIDO2/WebAuthn); and a Criptext-inspired encryption design.

Criptext's 2018 white paper describes its email platform as built using the open-source Signal Protocol library. It documents device identity keys, signed pre-keys, one-time pre-keys, a ratcheting session, and an email-specific AES-256-CBC plus HMAC-SHA256 payload construction. That document is product-specific and dated; its email payload format must not be copied as a chat protocol.

## Options evaluated

### A. Matrix with matrix-js-sdk and Rust crypto
- Browser and Node.js JavaScript/TypeScript SDK.
- Rust-based E2EE implementation via WASM.
- Supports cross-signing, device verification, secret storage and key backup.
- Provides a mature client-server messaging model and self-hostable Synapse homeserver.
- Important mismatch: Matrix E2EE is not the Signal Protocol used in Criptext's white paper. It does not meet a strict requirement to use Signal Protocol, even though it provides E2EE.

### B. Signal's libsignal
- Signal's official repository includes TypeScript/Node bindings and implements Signal Protocol / Double Ratchet.
- However, the maintainers explicitly state that use outside Signal is unsupported and APIs/implementations may change without notice.
- Repository is licensed AGPL-3.0. Commercial deployment and distribution implications require legal review.
- The official library is not a turnkey chat server, inbox, browser client, user/device registration, message delivery or multi-device product. Those pieces would still need to be designed and security-reviewed.
- Therefore, using libsignal directly in CircleSpy is not automatically a lower-risk choice simply because it is Signal's own implementation.

## Decision
The product owner has explicitly accepted an end-to-end encryption approach other than Signal Protocol. Select **Matrix E2EE using the maintained matrix-js-sdk with Rust/WASM crypto and a self-hosted Matrix Synapse homeserver** as the implementation direction.

This is not Signal Protocol, Criptext compatibility, or Criptext endorsement. Do not copy Criptext's email-specific AES/HMAC construction. Use the Matrix SDK's supported cryptographic implementation; do not write custom cryptography.

Implementation must prove encrypted one-to-one rooms, client-side encryption/decryption, device verification, cross-signing/key backup, owner access from explicitly verified devices, and ciphertext-only server storage. Keep the public chat entry disabled until these tests and an independent security review pass. The Matrix server, database, TLS, backups and admin controls must be deployed and hardened separately from the static marketing site.

## Admin authentication
Use standards-based WebAuthn/FIDO2 for YubiKey. Require password plus a registered security key for the admin portal. Allow at least two separately registered keys (primary and recovery). Device enrollment, credential revocation, session expiry, rate limits and recovery must be tested. WebAuthn is a separate authentication control; it does not encrypt chat messages.

## Client UX
Reuse the website's top-right “Speak to an Investigator” CTA to open a modal with enquiry categories, required client name, a concise privacy notice, and a text-only conversation. The modal and chat must remain disabled/hidden on the live site until the secure service passes acceptance testing. The display name is not identity verification.

## Non-negotiable acceptance tests
1. Relay/database operators cannot read message plaintext.
2. A client cannot enumerate, discover or enter another client's conversation.
3. The owner can read/reply on multiple explicitly verified devices.
4. New owner devices cannot silently access history before verification and key authorization.
5. Unverified or revoked devices receive no new message keys.
6. Admin portal requires password and WebAuthn security key.
7. No message content is recorded in logs, analytics, email or push notifications.
8. Client re-entry credential is high entropy, revocable, expiring, and protected against referrer leakage.
9. Browser bundle integrity, CSP, dependency pinning, backups, restore, retention and deletion are reviewed.
10. Independent security review is completed before making any E2EE claim.

## Sources reviewed
- Criptext, “Criptext’s end-to-end encryption system: Technical white paper”, 8 August 2018: https://cdn.criptext.com/resources/White-Paper-v1.pdf
- Signal libsignal repository and README: https://github.com/signalapp/libsignal
- Matrix JavaScript SDK: https://github.com/matrix-org/matrix-js-sdk
- Matrix SDK crypto / cross-signing documentation: https://matrix-org.github.io/matrix-js-sdk/

## Consequences
- A production architecture choice is intentionally deferred until the Signal-vs-Matrix requirement is resolved through evidence, not assumptions.
- No live website chat widget, administrator portal, server, credentials or encryption keys are created by this ADR.
- No passwords, API tokens, private keys, recovery keys or client messages belong in this repository.