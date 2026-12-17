# Native device acceptance (MB-14)

Record build version, device/OS, test account, result and evidence. Run on at least one physical Android and iPhone using dedicated non-production accounts and synthetic files. Keep screenshots free of tokens, OTPs and personal information.

| ID | Scenario | Expected |
| --- | --- | --- |
| N01 | Clean install, launch, rotate device, resume | STOXA icon and splash; welcome or guarded workspace; no marketing routes |
| N02 | New account, email verification, sign in, password recovery | Shared onboarding completes using test API; no secret in web storage/logs |
| N03 | Force-stop and relaunch; lock/unlock; app restart | Session restored only while valid; secure vault works |
| N04 | Expire or revoke session from test backend | App requests authentication after expiry/resume; no privileged workspace access |
| N05 | Logout, reinstall, relaunch | No session resurrection; no previous account data visible |
| N06 | Deny camera permission, grant permission, cancel | Clear error/manual entry; no stuck camera view |
| N07 | Scan EAN-13, UPC-A, QR; manual barcode | Expected barcode value and format; correct input updated |
| N08 | Choose/capture, crop, replace, remove photo | Authorized private photo read/write; new revision displayed |
| N09 | Select approved sample attachment, download/share, cancel | No unauthorised file access; temporary cache cleaned |
| N10 | Keyboard, OTP, long fields, bottom sheets, orientation | Focus visible; no clipped controls or horizontal overflow |
| N11 | Android back with keyboard, dialog, nested route, root | Close appropriate UI before navigation; no bypass of guards |
| N12 | Open verified HTTPS link while app stopped and running | Approved route opens; other origin/marketing/admin routes rejected |
| N13 | Disconnect/reconnect while reading, during a write | Clear connectivity status; reads recover; writes are not replayed |
| N14 | Current/new version release feed | Only newer valid store listing is offered; feed outage does not block login |
| N15 | Android Keystore backup/restore and iOS Keychain fresh install | Session cannot be recovered from another installation |
| N16 | Test role, tenant and branch boundaries | Unauthorized resources denied by backend, including deep links |
| N17 | Inspect app permission list | No push notifications or broad file/storage permission |
| N18 | Repeat app foreground/background and screen transitions | No duplicate event handlers or unintended requests |

Physical-device execution and verified store update checks are release gates, not implied by passing JS or compile tests.
