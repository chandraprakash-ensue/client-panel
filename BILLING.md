# Credit plans and wallet

The live client uses the Java service configured by `VITE_AUTH_API_URL` or the development proxy `VITE_AUTH_DEV_PROXY`. The API root includes `/api/v1`. The disconnected demo has no access to the live ledger.

| Route | Access | Actions |
| --- | --- | --- |
| `/plans` | Super Admin | Create, edit, feature, publish and archive plans. Reload the latest version after an edit conflict. |
| `/wallet-settings` | Super Admin | Review the one-time $10 trial and inspect wallet history. |
| `/accounts` | Super Admin | Open **Trial and history** for a specific business. |
| `/plan` | Active tenant admin | View balances, call holds, rates, transactions and eligible one-time packages. |

Free is assigned automatically. It allows one agent and calls up to 250 seconds at $0.30 per minute. Basic allows two agents. After email and phone verification, organisation approval grants $10 once. Both roles can open **Call Logs** to see the hold, settled charge, transcript and recording. Super Admins select a business first.

Paid plan prices represent the wallet funding amount. The client shows the plan details and a disabled purchase action. The server enforces the agent limit and sets rates.

## Future hosted checkout rollout

The plan page uses preview-only purchase controls. Leave `VITE_CHECKOUT_ORIGINS` empty until purchase APIs are available. The catalog, trial review and wallet ledger remain available.

Before enabling payment, confirm the following with the backend and provider.

1. Deploy authenticated `POST /wallet/checkouts`, `GET /wallet/purchases/{purchaseId}`, `GET /wallet/purchases` and `GET /admin/tenants/{tenantId}/wallet/purchases`. Enforce tenant access, payment verification, idempotency and ledger settlement on the server.
2. Configure the provider return routes on the server as `/plan/return/{purchaseId}` and `/plan/cancel/{purchaseId}` on the client origin. Use the Java purchase UUID. The web host must serve the app for both deep links.
3. Set `VITE_CHECKOUT_ORIGINS` to a comma-separated list of exact HTTPS provider origins without paths. Rebuild. All Vite values are public. Keep provider keys and webhook secrets on the server.
4. Verify the payment lifecycle with a provider sandbox before production use. Verify the server-issued purchase credit in the ledger.

The checkout request contains only `planId` and `planVersion`. The tab keeps an opaque retry key scoped to the account and plan version and associates it with the returned purchase ID. A retry in the same tab reuses the key. Check purchase history if interrupted, especially before switching devices.

Status reads expect `purchaseId` and `status`. History expects a page with `content` and `last`. Optional display fields include `planName`, `createdAt`, `currency`, `credits`, `walletCreditMinor`, `totalMinor`, `taxMinor` and `feeMinor`. The last two are proposed names for server-calculated amounts. Both return routes read the server status and poll while pending or processing. Only a server-confirmed completion triggers the wallet and ledger refresh for a purchase.

## Local verification

Run `node --test tests/wallet.test.mjs` with Node 24 and `npm run build`. The helper tests use in-memory fixtures and make no network requests.
