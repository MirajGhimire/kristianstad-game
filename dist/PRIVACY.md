# Privacy notice — Kristianstad Freeworld

Release 0.11.0. Reviewed 29 November 2026.

## Project and contact
Developed by Miraj Ghimire. The game is an independent browser-based exploration project. Before public deployment, the repository owner should provide a working private contact address for privacy and rights requests here and in the in-game notice. Until then, the repository owner can be contacted through their GitHub profile if a contact method is provided. Do not post personal data in public issues.

## Data and purposes
The game does not require accounts, device location permission, payment information or player names. It includes no analytics, advertising, tracking scripts or intentional cookie use. Audio and graphics preferences are held in page memory and reset on reload. Previous versions stored `freeworld.audio.v5` and `freeworld-quality` in local storage; this release does not access those keys. You can delete old preferences via your browser's site-data settings.

After the first successful production load, the game stores its own static files and notices in a versioned browser cache for disconnected reloads. Clear site data to remove this cache. Map responses and settings are excluded. Offline exploration generates fictional streets locally. It does not send map queries. If you choose live maps, your browser sends a fixed map-area query centered on Kristianstad to https://overpass-api.de/api/interpreter and, on failure, https://overpass.private.coffee/api/interpreter. This is used to retrieve roads, buildings, parks and waterways. The query contains no player position, device location or account identifiers. The services receive your IP address and normal HTTP connection information. Requests omit credentials and referrers; map responses stay in memory unless you explicitly download a district file. Imported extracts are read locally. Your browser and providers may apply their own caching and retention practices. Live maps are optional and can be avoided by leaving Offline town selected.

The project has no application backend or project-operated database. Hosting necessarily involves network requests. The project can be hosted on Netlify or GitHub Pages. Hosting providers may process connection information such as IP addresses. The actual host and map providers determine their own applicable processing, retention and international transfers; this project cannot promise that those providers keep no logs. See their notices for further details. External links are voluntary and subject to the destination's policies.

- Netlify: https://www.netlify.com/privacy/
- GitHub: https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- Overpass public service information: https://wiki.openstreetmap.org/wiki/Overpass_API
- Private.coffee Overpass privacy information: https://overpass.private.coffee/
- OpenStreetMap data licensing: https://www.openstreetmap.org/copyright

## Your choices and rights
Use offline mode to avoid the optional map requests. Reload to reset current preferences. Clear older stored preferences using browser site-data settings. Depending on applicable law, you may have rights to access, correct, erase, restrict or object to personal-data processing, or request portability. Contact the relevant provider regarding its logs. For project-related questions use the maintainer's private contact. In Sweden you may lodge a complaint with the Swedish Authority for Privacy Protection (IMY): https://www.imy.se/.

If the project adds analytics, accounts, persistent storage, a different host or new providers, review and update this notice before enabling them. This notice describes the supplied code; the actual deployment operator must confirm their own processing and legal obligations before publishing.
