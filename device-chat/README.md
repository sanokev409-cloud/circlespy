# CircleSpy device-hosted chat (pilot)

This is a live, **unencrypted** text-chat pilot. The Node process on the investigator's device relays messages only while the investigator console is connected. It does not write chat bodies to server files or a database. The investigator browser stores the inbox in that browser's localStorage. Back up the device/browser profile; clearing browser data loses that local history.

## Requirements
- Node.js 20+
- A stable HTTPS tunnel to this device (for example, a Cloudflare Tunnel configured by the owner). Do not port-forward the device or expose port 8787 directly.
- A strong random administrator key, kept only on the investigator device.

## Run locally
```sh
cd device-chat
npm install
# macOS/Linux:
export ADMIN_ACCESS_KEY="$(openssl rand -hex 32)"
npm start
```
On Windows PowerShell:
```powershell
$env:ADMIN_ACCESS_KEY = [guid]::NewGuid().ToString() + [guid]::NewGuid().ToString()
npm start
```
The local test address is http://localhost:8787. Visitor view is / and investigator view is /?mode=admin. Open the investigator view on the same device, enter the key, then open the visitor view in another browser/device to test. The browser may warn on local HTTP; use HTTPS tunnel for real remote testing.

## Important pilot limitations
- The website must be configured with the exact HTTPS tunnel URL before visitors can use it. A temporary tunnel URL changes and must be updated; a stable custom hostname is preferable.
- The investigator browser must remain open and connected. If it disconnects, visitors are told to ping during 11 AM–4 PM IST; messages are not queued.
- Hours are checked in Asia/Kolkata. The investigator must manually be online during those hours.
- Messages are ordinary plaintext in transit inside the TLS tunnel and in the investigator browser's local storage. This is **not end-to-end encryption**. Do not use for highly sensitive information until security/privacy review.
- No OTP, file attachments, message database, analytics, push notifications, or background delivery.
- Only one investigator browser session is supported. Protect the device, browser profile, OS login, tunnel account and admin key.
- The admin key is a pilot shared secret, not a production-grade identity system or YubiKey login. Do not reuse any other password.
- This is a pilot implementation and must be tested before publishing the chat link. The server process does not persist chat messages; local browser storage does. No message content is logged by the Node server.
