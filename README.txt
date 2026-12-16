LOKA Mainnet-configured starter

Pi SDK initialization is configured with sandbox:false (Mainnet).
This does NOT mean the app is approved, production-ready, or able to collect Pi payments.
Payment endpoints are intentionally disabled. Before accepting real Pi:
- Verify current official Pi Platform SDK/API documentation and Developer Portal app settings.
- Implement server-side payment approval, completion, and transaction verification.
- Keep all secrets server-side; never place private keys or wallet passphrases in frontend code.
- Test the complete flow in a suitable test environment before production.
- Confirm that listing fees, promoted listings, and seller subscriptions comply with current Pi ecosystem policies and app review requirements.
The UI currently stores no listings in a database and does not publish or charge for drafts.
