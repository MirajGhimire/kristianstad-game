# Before publishing

- Confirm ownership or permission for V4 and any other contributions. This review cannot verify upstream provenance or trademark availability.
- Add a working private privacy/copyright contact to PRIVACY.md and the in-game privacy dialog. Confirm the hosting provider, privacy responsibilities and any legally required details (including controller contact and processing bases where applicable). Do not publish a private home address or personal data unnecessarily.
- Decide whether to retain project rights or grant an open-source license. No new permissive project license has been selected for you.
- Create a clean repository using only this archive. Do not upload prior ZIPs, reference photos, node_modules, .env files, credentials or private notes. If reusing an existing repository, inspect its entire Git history for those files; deletion in the latest commit does not erase history.
- Run `npm ci`, `npm test`, `npm run build`, `npm audit`, and `npm run preview`. Review any audit findings rather than applying breaking fixes blindly. Inspect `dist/licenses/three-LICENSE.txt` and policy files; verify that no other third-party runtime code requires additional notices.
- In a browser, check offline mode network requests, live map opt-in and attribution link, privacy links, menu and gameplay. Confirm provider usage limits before promoting live mode to many players. Keep offline default.
- Enable GitHub Pages through Settings > Pages > Source: GitHub Actions. The provided workflow tests before building and deploys dist. Check the actual live page before sharing it.
