# Exoplanet Expeditions

React end-term project. Browse a catalog of 120 exoplanets, plan expeditions to them,
choose a ship and a crew, launch the mission and see if it succeeds.

## Features

- Planets catalog (120 records): search with debounce, 5+ filters, sorting, pagination — all stored in URL query params
- Planet details page (11 fields), favorites
- Expeditions: full CRUD with validation and feedback
- Custom business operation: **Launch expedition** — uses ship fuel, calculates success chance from ship reliability, distance and planet temperature, changes expedition and ship data
- Ships (third resource): own page with full CRUD (add, edit, delete), fuel, status, refuel / repair. A ship assigned to a planned expedition can not be deleted
- Firebase Authentication (signup, login, logout, persistent session)
- Protected routes: Dashboard, Expeditions, Ships, Profile
- Profile with account info, favorites and expeditions
- Dashboard: 6 statistics, 2 breakdowns with clickable rows
- PWA: manifest, service worker, offline page, online/offline indicator
- Lazy loading for 8 pages, custom 404 page

### Bonus features

- **Mission simulation** (`services/simulationService.js`, `components/MissionSimulation.jsx`, `hooks/useEventPlayback.js`):
  a launch is now a flight with 3 stages (departure, cruise, approach). Random events depend on the real data of the ship
  and the planet (reliability, crew size, distance, temperature). A critical event stops the mission. The event log is saved
  in Firestore and is played step by step with an animated route; old missions can be opened with the "Mission log" button.
- **Planet comparison** (`/compare?ids=1,2,3`): choose up to 3 planets with the "Compare" button (global state in
  `CompareContext`), then see a table with the biggest values highlighted and a radar chart drawn with SVG.
  The selection is in the URL, so the link can be shared.
- **3D planet** (`components/PlanetViewer3D.jsx`, Three.js): on the planet page. The texture is generated from the planet
  type and temperature, the size depends on the radius, gas giants have a ring, moons orbit the planet. The scene can be
  rotated with the mouse. The library is loaded lazily and the GPU memory is freed when the page is closed.
- **Star map** (`/map`, `pages/StarMap.jsx`, `components/StarMapCanvas.jsx`): all 120 planets on one map with Earth in the center.
  The distance from the center is the real distance in light years; the direction is calculated from the star name
  (planets have no real coordinates). SVG map with zoom (wheel and buttons) and drag to move, filters by type, habitable
  and favorites, habitable planets and favorites have colored rings. A click on a planet opens a panel with details,
  favorite, compare and "plan expedition" buttons. Points can be selected with the keyboard.
- **Animated space background** (`components/SpaceBackground.jsx`): three layers of twinkling stars that slowly move up
  and three floating planets. It is made only with CSS (`transform` and `opacity` animations), it does not take clicks,
  screen readers skip it, the planets are softer in the light theme, and the animation is switched off for people who
  turned on "reduce motion" in the system (`prefers-reduced-motion`).
- **Flight planner on the star map** (`evaluateFlight` and `maxRange` in `services/simulationService.js`, used by
  `pages/StarMap.jsx` and `components/StarMapCanvas.jsx`): a logged-in user chooses one of their ships and the map shows
  a dashed circle with the range of the ship. The planets are colored by the chance of success (70%+, 40-69%,
  below 40%) and planets that the ship cannot reach (too far, not enough fuel or a damaged ship) are gray. The range comes
  from the fuel formula `fuel = 10 + distance / 10`, so it is `(fuel - 10) * 10` light years. A click on a planet shows
  the chance, the fuel and the travel time, and the button opens the expedition form with the planet and the ship already
  selected. The planner uses the same functions as the real launch, so its answer always matches the launch.
- **Two languages and two themes** (`i18n/translations.js`, `context/I18nContext.jsx`, `context/ThemeContext.jsx`):
  English and Russian, light and dark theme. The language is detected from the browser, the choice is saved in the browser
  (`services/preferencesService.js`) and also works for guests. Texts are taken with `t("key", { params })`.
  Validation and service errors are translation keys (`utils/errors.js`), so error messages and the saved mission logs
  are shown in the current language. The theme is made with CSS variables and `data-theme` on `<html>`; a small script in
  `index.html` sets it before the first paint, so there is no flash.

## Setup

```bash
npm install
cp .env.example .env   # fill in your Firebase values
npm run dev
```

Build: `npm run build`, preview production build (needed to test the service worker): `npm run preview`.

## Environment variables

| Name                        | Description          |
| --------------------------- | -------------------- |
| `VITE_FIREBASE_API_KEY`     | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID`  | Firebase project id  |
| `VITE_FIREBASE_APP_ID`      | Firebase app id      |

In Firebase console:

1. Create a project and add a Web app.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create a **Firestore Database** and publish the rules from `firestore.rules`
   (Firestore → Rules). They allow every user to read and write only `users/{their uid}/...`.
4. After deploy add your domain to **Authentication → Settings → Authorized domains**.

## Project structure

```
src/
  components/   reusable UI (cards, forms, filters, layouts)
  pages/        one file per page
  hooks/        useDebounce, useFetch, useFavoritesState, useExpeditions, useOnlineStatus
  context/      AuthContext, FavoritesContext
  services/     fake API, auth and storage (all data logic is here)
  utils/        validation
  styles/       css
public/         manifest, service worker, offline page, icons
```

## API documentation (fake API)

The API is in `src/services/`. Every function returns a Promise.

- **Planets** (read-only catalog, 120 records) are in the public file `public/api/planets.json`. The fake API
  (`src/api/fakeApi.js`) loads it with a real `fetch("/api/planets.json")`, and then every function works like an endpoint:
  it returns a Promise, waits 250–650 ms and can fail with a random error (3%, see `src/api/settings.js`).
  The list endpoint gets its parameters as a query string (search, 6 filters, sorting, `page`, `pageSize`) and does the
  searching, filtering, sorting and pagination itself, so the components never filter data.
- **Cache** (`src/services/cache.js`): API answers are cached for 1 minute. The promise is cached, so two parallel requests
  with the same key send one request. A failed request is not kept. Params are sorted before they make the cache key,
  so the same search always hits the same cache entry. User data (expeditions, ships) is cached too, and **every
  create, update, delete and launch invalidates** the cached lists (`invalidatePrefix`).
- **User data** is stored in **Firestore**: `users/{uid}/expeditions`, `users/{uid}/ships`, `users/{uid}/favorites`.
  Firestore security rules (`firestore.rules`) do not allow users to access each other's data.
  New accounts have no ships: the user adds them on the Ships page. Firestore offline cache is enabled, so saved data can be read offline.
- Guests keep temporary favorites in the browser (`localStorage` in `services/storage.js`).

Data models are described in comments at the top of each service file.

| Function                                                    | Like REST                          | Description                                                                                           |
| ----------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `getPlanets(params)`                                        | `GET /planets`                     | params: `q, type, method, atmosphere, habitable, maxDistance, minYear, sortBy, order, page, pageSize` |
| `getPlanetById(id)`                                         | `GET /planets/:id`                 | throws if not found                                                                                   |
| `getPlanetsByIds`, `getPlanetOptions`, `getPlanetStats`     |                                    | helpers for profile, forms, dashboard                                                                 |
| `getExpeditions(uid, status)`                               | `GET /expeditions`                 |                                                                                                       |
| `createExpedition / updateExpedition / deleteExpedition`    | `POST / PUT / DELETE`              | server-side validation                                                                                |
| `launchExpedition(uid, id)`                                 | `POST /expeditions/:id/launch`     | business operation                                                                                    |
| `getShips / getShip / createShip / updateShip / deleteShip` | `GET / POST / PUT / DELETE /ships` | validation, delete is blocked if the ship is used by a planned expedition                             |
| `serviceShip(uid, id)`                                      | `PATCH /ships/:id`                 | refuel and repair                                                                                     |
| `getFavorites / addFavorite / removeFavorite`               |                                    | Firestore for users, local for guests                                                                 |

## PWA

- `public/manifest.webmanifest` — name, icons, standalone display
- `public/sw.js` — caches the app shell and `/api/planets.json` on install; pages use **network-first** (fallback to cache, then `offline.html`); the API data (`/api/...`) uses **network-first** with the cache as a fallback, so data is fresh online and available offline; JS/CSS/images use **cache-first**
- The service worker is registered only in production build
- Offline indicator: a red bar at the top of the app appears only when the connection is lost
