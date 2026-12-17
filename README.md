<div align="center">
  <img src="public/icon.svg" alt="BruFin icon" width="88" />
  <h1>BruFin</h1>
  <p><strong>Brewing calmer finances.</strong><br />A private, local-first personal finance tracker for the web and Android.</p>
  <p>
    <a href="https://github.com/diamachi/brufin/actions/workflows/android-apk.yml"><img src="https://github.com/diamachi/brufin/actions/workflows/android-apk.yml/badge.svg?branch=main" alt="Android build status" /></a>
    <a href="https://github.com/diamachi/brufin/releases/latest"><img src="https://img.shields.io/github/v/release/diamachi/brufin?label=release" alt="Latest release" /></a>
    <a href="#license"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="License: AGPL-3.0" /></a>
  </p>
</div>

BruFin helps you track day-to-day spending and keep an eye on your wider financial picture. At startup, choose demo data, a standalone local database, or a self-hosted homelab server. In server mode, browser and Android clients share one data store and queue offline edits until the server is reachable again.

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#privacy--data-storage">Privacy &amp; storage</a> ·
  <a href="#get-brufin">Get BruFin</a> ·
  <a href="#self-hosting">Self-hosting</a> ·
  <a href="#updating-brufin">Updating</a> ·
  <a href="#development">Development</a>
</p>

## Screenshots

All screenshots use BruFin's built-in sample data, which you can load from the first-run screen. The layout adapts from a single-column phone view to a full desktop workspace.

### Dashboard

<div align="center">
  <img src="screenshots/desktop-dashboard-light.png" alt="BruFin dashboard in light theme" width="49%" />
  <img src="screenshots/desktop-dashboard-dark.png" alt="BruFin dashboard in dark theme" width="49%" />
</div>

<p align="center"><sub>Monthly budget, spending, balances, cards, and loans at a glance · Light and dark themes</sub></p>

### Track, plan, and manage

<div align="center">
  <img src="screenshots/desktop-expenses.png" alt="Expense list with recurring bills" width="49%" />
  <img src="screenshots/desktop-balances.png" alt="Monthly balance history" width="49%" />
  <img src="screenshots/desktop-cards.png" alt="Credit card limits and card-linked spending" width="49%" />
  <img src="screenshots/desktop-investments.png" alt="Investments and loan payoff planning" width="49%" />
  <img src="screenshots/desktop-add-transaction.png" alt="Add transaction dialog" width="49%" />
  <img src="screenshots/desktop-settings.png" alt="Settings with general, budget, payment and bills, and sync tabs" width="49%" />
</div>

### Mobile

<div align="center">
  <img src="screenshots/dashboard-light.png" alt="BruFin mobile dashboard in light theme" width="32%" />
  <img src="screenshots/dashboard-dark.png" alt="BruFin mobile dashboard in dark theme" width="32%" />
</div>

<p align="center"><sub>The same dashboard on a phone, with bottom navigation and a "More" sheet for secondary views</sub></p>

## Features

| Area | What you can do |
| --- | --- |
| **Dashboard** | Review monthly income, spending, budget remaining, category breakdown, balances, card activity, and loans. |
| **Transactions** | Record income and expenses with categories, dates, payment methods, notes, search, filters, and quick entry. |
| **Recurring bills** | Set monthly or split-payment schedules, see due dates, and post bills into expenses when paid. |
| **Balances** | Track opening and closing liquid balances by month, compare changes, and optionally enable balance prompts. |
| **Cards** | Manage credit cards, limits, statement dates, and card-linked spending. |
| **Investments & loans** | Keep a manual investment list, estimate returns, record loans, and explore the effect of extra repayments. |
| **Categories** | Add, remove, and restore default income and expense categories in Settings, or add a new category right inside the transaction form. Existing transactions keep their saved category label. |
| **Payment methods** | Use the defaults (UPI, cash, debit card, net banking) or add your own channel — Sodexo, cheque, forex card, and so on — from Settings or the transaction form. |
| **Data tools** | Export JSON backups or transaction CSVs; import backups; preview older BruFin exports and restore only new transactions. |
| **Self-hosting** | Run the web dashboard and private SQLite API with Docker Compose; pair Android phones by scanning a short-lived QR shown by the connected server dashboard, then sync offline edits. |
| **Personalization** | Switch between light/dark modes and BruFin/monochrome palettes, pick a discrete display size with instant undo/reset, and optionally show storage and memory diagnostics. |
| **Guided tour** | First-run coach marks point out the budget card, month picker, quick add, navigation, and settings, and the final step can jump straight to the customization shortcuts. Replay it from Settings → General, or switch on "Show on next launch" to see it when BruFin opens again. |
| **Demo mode** | Explore with sample records, then clear them and begin with an empty local database. |

Investment and loan figures are estimates based on values you enter. BruFin does not fetch live market, bank, or lender data.

## Privacy & data storage

By default, BruFin works locally without an account or server. Financial records are stored in IndexedDB (`brufin-local`, schema version 3); theme, color palette, display scale, and server connection preferences use `localStorage`. If you configure a self-hosted server, that server becomes the shared source of truth while IndexedDB remains each device's offline working copy.

- **Web:** IndexedDB is managed by the browser and scoped to the exact origin and browser profile. For example, `localhost`, a LAN IP address, and a deployed domain each have separate data. The browser controls the physical files; BruFin does not create a separate database file you can move directly. The on-disk location varies by browser and operating system, so inspect it through the browser's developer tools.
- **Android:** IndexedDB is held in the app's private WebView data area for application ID `com.diamachi.brufin`. Android isolates that storage from other apps; it is not exposed as a normal document or standalone SQLite file.
- **Self-hosted mode:** The server keeps a SQLite database at `./data/brufin.sqlite3` in the Compose project directory. Clients communicate with the API; they do not connect directly to SQLite. The API token grants access to all stored BruFin data.
- **Backups:** Export a JSON backup regularly if you want a portable copy. Backups are unencrypted and contain financial records, so store them somewhere private. Clearing browser data or clearing/uninstalling the Android app can remove local records.

## Get BruFin

The current release is **v0.7.3** (`versionCode` 13).

| Platform | How to get it |
| --- | --- |
| **Android** | Download the signed APK from [GitHub Releases](https://github.com/diamachi/brufin/releases) and install it over the existing app. |
| **iOS (web app)** | Open [diamachi.github.io/brufin](https://diamachi.github.io/brufin/) on your iPhone, tap **For iOS · Add to Home Screen**, and follow the Safari guide. It runs as an installed PWA with data stored on your iPhone. |
| **Web demo** | Try the browser demo at [diamachi.github.io/brufin/app](https://diamachi.github.io/brufin/app/). Browser tabs are demo-only; install the PWA or Android app to store personal records. |
| **Web (development)** | Run from source with `npm run dev` — see [Run on the web](#run-on-the-web). |
| **Web (self-hosted)** | Run the Docker image on a homelab — see [Self-hosting](#self-hosting). |

## Run on the web

### Requirements

- Node.js 20.19+ or 22.12+ (Vite requirement)
- npm, included with Node.js

### Start the development server

From the repository root:

```bash
npm ci
npm run dev
```

Open the address Vite prints (normally [http://localhost:5173](http://localhost:5173)). The dev server supports hot reload, and its data stays in IndexedDB for that origin.

### Build and preview

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

The static production site is generated in `dist/`. Type checking and the production build are separate steps.

### Serve a portable build

To serve the already compiled `dist/` folder without Vite:

```bash
./run_portable.sh
```

This requires Python 3, serves only on this computer, and does not compile source or hot reload. Run `npm run build` again after changing source.

## Build for Android

### Requirements

- Node.js and npm as above
- JDK 21
- Android SDK Platform 36 and Android SDK Build-Tools installed through Android Studio's SDK Manager
- Android platform tools (`adb`) to install on a connected device

### Debug APK

Set `JAVA_HOME` to JDK 21 and configure the Android SDK in `android/local.properties` or `ANDROID_HOME`. Then sync the web build and compile:

```bash
npm ci
npm run cap:sync
cd android
./gradlew assembleDebug
```

The debug APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`. Install it on a connected device with:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

The debug build uses the `.debug` application ID, so it can coexist with a release install and keeps its own local data. The `build_apk.sh` helper also builds the debug APK, but expects a local JDK at `./jdk/Contents/Home`; use the manual steps if JDK 21 is installed elsewhere.

### Signed release APK

Configure `BRUFIN_RELEASE_KEYSTORE_FILE`, `BRUFIN_RELEASE_KEYSTORE_PASSWORD`, `BRUFIN_RELEASE_KEY_ALIAS`, and `BRUFIN_RELEASE_KEY_PASSWORD` for the private BruFin release key, then run `./gradlew assembleRelease` from `android/`. Keep the keystore and credentials out of Git. The release APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

## Self-hosting

The Docker Compose deployment serves the BruFin dashboard and API on host port `8780` by default, with SQLite data persisted in `./data/`. Set `BRUFIN_HTTP_PORT` in `.env` to use another available host port; the container's internal API port remains `8080`.

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec brufin cat /data/api-token
```

The container runs as an unprivileged `brufin` user (UID 1000) at runtime. On startup, the container entrypoint automatically fixes ownership of `/data` before dropping privileges, so both the `./data` bind mount and older `brufin-data` volumes work without a manual `chown`. The current release image is `diamachi/brufin:v0.7.3` (also published at `ghcr.io/diamachi/brufin:v0.7.3`).

BruFin creates a random API token automatically on first start and stores it in the persistent data volume. For a fresh server on a private LAN/VPN, the server-hosted app can claim first-run setup once, so you normally do not need to retrieve or enter the token.

Open `http://<homelab-host>:8780` using its LAN/VPN address (or the host port you configured). Choose **Use my server with seamless sync** at startup, then select **Set up this server** in the server-hosted app. It claims the fresh server once and connects the dashboard. Then display the pairing QR from **Settings → Self-hosted server**. On Android, choose the same startup option and scan that QR. Each client keeps a local offline working copy; edits sync when the server returns. Concurrent edits to the same record are presented for review.

Automatic setup is intended for a private LAN/VPN: anyone who can reach a fresh, unclaimed server can claim it first. Do not expose the server publicly during setup; set `BRUFIN_ALLOW_FIRST_RUN_PAIRING=false` to disable this and require manual token entry. Keep the server on a private LAN/VPN or behind HTTPS. Do not publish the API directly over plain HTTP. The current self-hosted mode uses one shared access token for a single user.

See [SELF_HOSTING.md](SELF_HOSTING.md) for the combined Docker Compose and Portainer setup guide, including setup, backups, network access, and troubleshooting.

## Updating BruFin

App and server updates are separate. Updating the Android app does not update your homelab server, and updating the server image does not update the app on your phone.

### Update the Android app

For an existing BruFin install, download the new APK from the GitHub release and install it **over the current app**. BruFin keeps the same Android application ID and release signing key, so an in-place update preserves the phone's local database, server pairing, and preferences. Do not uninstall BruFin or clear its app storage to update it; Android removes local app data when you uninstall. Keep a JSON backup before a major update as an extra safety copy.

If Android reports a signing-key conflict, stop and check that you downloaded the official release APK. Uninstalling may remove standalone records that have not reached the server; export them first if the installed app cannot be updated in place.

### Update the self-hosted server

Replace the server container while keeping its existing data storage attached. No database reset or data import is required.

**Portainer**

1. Change only `BRUFIN_IMAGE` in the stack's environment variables to the new tag, for example `diamachi/brufin:v0.7.3` (or `ghcr.io/diamachi/brufin:v0.7.3`). If it is unset, the stack follows `diamachi/brufin:latest`.
2. Redeploy with **Re-pull image and redeploy**, keeping the existing `brufin-data` volume selected. The Compose file does not need editing.

**Docker Compose from source**

```bash
git pull
docker compose up -d --build
```

Keep the `./data` directory. Replacing the container is expected; deleting the volume or data directory is what removes the server database and API token.

### Connect an app that already has records to a server

Back up both copies before the first connection if both contain records you may need. On the app's first server connection, **Use server data** replaces that device's local copy with the server's existing data. **Upload this device** replaces the server snapshot with that device's local data. Pick the copy you want to keep; do not upload a phone snapshot over a populated server unless that is intentional. After the client is paired, normal updates keep syncing through the server, and same-record conflicts are shown for review. A new phone should choose **Use server data** to download the existing shared records.

## Development

The frontend keeps presentation and data logic strictly separated: `src/components/` and `src/hooks/` render and own React state, while `src/utils/` is plain TypeScript with no React dependency (so it can be unit-tested and reused by the sync layer).

### Useful commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependency versions from the lockfile |
| `npm run dev` | Run the web development server |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm test` | Check local database storage and historical JSON/CSV import |
| `npm run build` | Build the production web assets |
| `npm run preview` | Preview the production web build |
| `npm run cap:sync` | Build web assets and sync them into Android |
| `cd android && ./gradlew assembleDebug` | Compile the Android debug APK |

### Project structure

```text
src/
  components/               React views, forms, modals, and navigation
    DashboardView.tsx         Overview (budget, income, balances, distribution)
    ExpensesView.tsx          Expense list, search/filter, recurring-bill posting
    IncomeView.tsx            Income list and filters
    BalancesView.tsx          Monthly liquid-balance tracking
    CreditCardsView.tsx       Card management and card-linked spending
    InvestmentsView.tsx       Investments + loans + returns calculator (sub-tabs)
    QuickAddModal.tsx         Add/edit transaction form (the + button)
    AddRecurringModal.tsx     Full recurring-bill editor
    SettingsModal.tsx         Tabbed settings (General / Budget / Payment & bills / Sync & data)
    Navbar.tsx                Top bar: month picker, theme, sync status
    BottomNav.tsx             Mobile nav with "More" sheet · DesktopNav.tsx
    CategoryIcon.tsx          Icon-name → Lucide component resolver
  hooks/                    Reusable React hooks
    useFinanceData.ts         Finance records, persistence, and mutations
    useTheme.ts               Theme, color palette, and display scale
    useToast.ts               Toast notifications with an optional action
  data/                     Sample dataset used by demo mode
  utils/                    Non-UI logic (no React)
    storage.ts                High-level persistence API over IndexedDB/localStorage
    localDatabase.ts          Low-level IndexedDB schema and transactions
    serverSync.ts             Self-hosted sync client (offline queue, pairing, conflicts)
    categories.ts             Built-in categories, icons, and payment methods
    dateUtils.ts              Currency (INR) and calendar formatting
    archiveImport.ts          JSON/CSV historical import parsers
  App.tsx                   Composition root: wires hooks to views
  types.ts                  Shared data models (Transaction, CreditCard, …)
server/app.py              Self-hosted Python/SQLite API and static web host
android/                   Capacitor Android project
public/                    App icon and web manifest
screenshots/               README screenshots (desktop views and mobile dashboard)
```

### Where to make a change

| You want to… | Look at |
| --- | --- |
| Add/change a field on a record | `src/types.ts`, `src/utils/storage.ts`, `src/utils/serverSync.ts` (`COLLECTIONS`), `server/app.py` (`COLLECTIONS` + validation) |
| Add a new screen | new file in `src/components/`, register it in `src/App.tsx`, add a nav entry in `DesktopNav.tsx` / `BottomNav.tsx` |
| Add a category or icon | `src/utils/categories.ts` and `src/components/CategoryIcon.tsx` |
| Change the self-host API | `server/app.py` (single-file stdlib server) |
| Change theme/colors | `src/index.css` design tokens and `src/hooks/useTheme.ts` |

## Releases and continuous integration

GitHub Actions checks the project and builds a debug APK on pushes and pull requests to `main`, and can be started manually from the Actions tab. The workflow runs type checking and the database/archive import tests, builds the web assets, syncs Capacitor, compiles the APK, and uploads `brufin-debug-apk` as a 14-day artifact.

Pushing a version tag such as `v0.7.3` runs the release workflow, which builds and publishes a release-signed APK when GitHub Actions is available. To build locally instead, set the four `BRUFIN_RELEASE_*` variables from your private `android/signing/local.env`, then run `./gradlew --no-daemon assembleRelease` from `android/`. The signed APK is written to `android/app/build/outputs/apk/release/app-release.apk`; upload it to the GitHub release page with the matching release notes.

The Docker workflow publishes `ghcr.io/diamachi/brufin` on every tag push and mirrors `diamachi/brufin` on Docker Hub when `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` repository secrets are configured.

For the Actions workflow, configure these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Value |
| --- | --- |
| `BRUFIN_SIGNING_KEYSTORE_BASE64` | Base64-encoded `android/signing/brufin-release.p12` |
| `BRUFIN_SIGNING_STORE_PASSWORD` | `BRUFIN_RELEASE_KEYSTORE_PASSWORD` from your private `android/signing/local.env` |
| `BRUFIN_SIGNING_KEY_ALIAS` | `BRUFIN_RELEASE_KEY_ALIAS` from your private `android/signing/local.env` |
| `BRUFIN_SIGNING_KEY_PASSWORD` | `BRUFIN_RELEASE_KEY_PASSWORD` from your private `android/signing/local.env` |

The signing directory is ignored by Git and should remain private. The release description is written in `.github/release-notes/` for that tag, so users see a feature summary rather than an autogenerated list of source changes.

The signing key changed from the debug key used for v0.4. Before installing the first stable-signed release, export a BruFin JSON backup, uninstall the previous app, install the new APK, and import the backup. Android deletes the app's local data when it is uninstalled. Later releases signed with the same key can update normally.

## Built with

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- Capacitor 8 for Android
- Python 3 standard-library API and SQLite for self-hosted mode
- Lucide icons

## License

BruFin is released under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). You may use, modify, and self-host it freely. If you run a modified version as a network service, the AGPL requires you to offer the corresponding source under the same license.
