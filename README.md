# Flyghting: flight booking portal (UX/UI version)

A web portal for finding and booking flights. This is a separate copy of the project with accounts,
sessions, weather from an external API, SEO, a cookie banner and an interface checked against WCAG 2.2 AA.

| Part | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite 7, CSS Modules, prerendered public pages |
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA |
| Database | PostgreSQL 17 (accounts, passengers, bookings, activity log) |
| Search | Elasticsearch 8.18 (flights and flight days) |
| External API | OpenWeather (current weather at the destination) |

## Running locally

You need Java 21, Node.js 20.19+ or 22+ and Docker Desktop.

1. Copy `.env.example` to `.env`. Fill in the OpenWeather key and the administrator's email and password.
   Without a key everything works, but the weather box says that the weather is not available.
2. Start the databases (the first start loads the sample data):

   ```bash
   docker compose up -d
   ```

3. Start the backend on port 8080:

   ```bash
   ./mvnw -pl backend spring-boot:run        # Windows: mvnw.cmd -pl backend spring-boot:run
   ```

4. Start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev                               # development, http://localhost:5173
   ```

   To see prerendered pages, `sitemap.xml` and `robots.txt`, use the production build:

   ```bash
   npm run build
   npm run preview                           # http://localhost:4173
   ```

The containers use ports 5433 (PostgreSQL), 9200 (Elasticsearch) and 5601 (Kibana). Elasticsearch, Kibana and
the backend (8080) use the same ports as the original project, so stop the original's containers and backend first.

## Security

- Passwords: BCrypt hash (cost 12). No API response, log or admin page contains a password or its hash.
- Sessions: stored on the server, HttpOnly and SameSite=Lax cookie, new id after sign-in, 30 minutes of inactivity.
  Set `SESSION_COOKIE_SECURE=true` behind HTTPS.
- CSRF token for every changing request. Five failed sign-ins block the email and address pair for 15 minutes.
- Every booking, passenger and payment belongs to one user. Someone else's id answers 404.
- Reference data can be changed only by an administrator.

## Main API endpoints

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | everyone |
| GET | `/auth/me` | everyone (204 for a guest) |
| GET | `/airports/suggest`, `/flights/available-dates`, `/flights/transport/...` | everyone |
| GET | `/weather/{iata}` | everyone |
| GET, POST | `/bookings`, `/bookings/{id}/items`, `/bookings/{id}/payments` | owner |
| GET, POST | `/passengers` | owner |
| GET | `/admin/users`, `/admin/activity` | administrator |

The browser calls them under `/api`, which Vite passes on to the backend.

## Production build

```bash
SITE_URL=https://your-domain.example npm run build
```

`SITE_URL` is used for canonical links, Open Graph and the sitemap. On the web server send unknown pages to
`app.html`: `try_files $uri $uri/index.html /app.html;` and pass `/api/` to the backend.

## Tests

```bash
./mvnw -pl backend test "-Dtest=!AirlineReservationSystemApplicationTests"   # unit tests, no services needed
cd frontend && npm run lint
npm run test:e2e        # needs the running system, `npm run preview` and Google Chrome
```

`tests/e2e.mjs` books a round trip in three screen sizes and checks every page with axe-core.
