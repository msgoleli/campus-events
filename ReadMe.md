# Campus Events API

Campus Events ist ein Veranstaltungskatalog für Hochschulen. Die API stellt
Veranstaltungen über REST und GraphQL bereit. Berechtigte Nutzerinnen und Nutzer
können Veranstaltungen, Titel, Abbildungen und Programmdateien verwalten.

## Fachliches Modell

Das Datenmodell hat vier Entitäten: `Veranstaltung`, `Titel`, `Abbildung` und
`Veranstaltungsdatei`. Eine Veranstaltung besitzt einen Titel und optional eine
Programmdatei; zu einer Veranstaltung können mehrere Abbildungen gehören.

## Technologie

- TypeScript, pnpm und optional Bun
- Hono mit REST, Zod-Validierung und GraphQL Yoga
- Drizzle ORM mit PostgreSQL
- Keycloak für OIDC und OAuth 2.0 mit Rollen für Schreibzugriffe
- Docker Compose für PostgreSQL, Keycloak und lokale Dienste
- Vitest für Unit- und Fetch-API-Integrationstests
- Oxlint und Oxfmt in GitHub Actions
- Bruno für API-Anfragen und Grafana k6 für Lasttests
- Pino für Anwendungslogs und OWASP Dependency-Check für Abhängigkeitsprüfungen
- AsciiDoc und PlantUML für das Projekthandbuch und die Architekturdiagramme

## Lokal starten

Voraussetzungen: Docker Compose, Node.js gemäß `package.json` und pnpm.

1. `.env` anlegen und für Keycloak ein Client-Secret generieren:

   ```sh
   test -f .env || cp .env.example .env
   openssl rand -hex 43
   ```

   Den erzeugten Wert als `CLIENT_SECRET` in `.env` und in der aktiven Bruno-
   Umgebung eintragen. Das Secret hat 86 Zeichen.

2. PostgreSQL und Keycloak starten und die Rollen/Konten einrichten:

   ```sh
   docker compose -f extras/compose/campus-events/compose.yml up -d postgres keycloak
   pnpm install
   pnpm auth:provision
   ```

3. API auf dem Host starten:

   ```sh
   pnpm dev:ts
   ```

   Der Entwicklungsserver nutzt HTTP unter `http://localhost:3001`. Beim Start
   werden die vier Tabellen mit Beispieldaten neu befüllt. Für einen reinen
   Containerstart stattdessen `docker compose -f extras/compose/campus-events/compose.yml up --build -d` ausführen.

Die Compose-PostgreSQL-Datenbank startet lokal ohne TLS; in `src/config/config.toml`
ist `populate = true` für die Beispieldaten gesetzt. Die Drizzle-Migrationen für
den regulären Schemaeinsatz lassen sich mit `pnpm db:migrate` anwenden.

## API und Bruno

- REST: `http://localhost:3001/rest`
- GraphQL: `http://localhost:3001/graphql`
- Bereitschaft: `http://localhost:3001/health/readiness`
- Bruno-Sammlung: `extras/bruno/campus-events`

Die lokale Bruno-Umgebung verwendet die Konten `admin` und `user`. Schreibzugriffe
erfordern ein Keycloak-Access-Token; Veranstaltungen suchen ist öffentlich. Die
Bruno-Umgebung enthält absichtlich kein Client-Secret: den Wert aus `.env` dort
als geheime Variable `clientSecret` eintragen.

## Entwicklung und Qualität

```sh
pnpm db:generate       # Migration aus dem Drizzle-Schema erzeugen
pnpm db:migrate        # Migrationen anwenden
pnpm lint              # Oxlint
pnpm fmt:check         # Oxfmt prüfen
pnpm tsc               # TypeScript bauen und prüfen
pnpm test              # Vitest
pnpm k6                # Grafana-k6-Lasttest
pnpm asciidoctor       # Projekthandbuch erzeugen
pnpm dependency-check  # OWASP Dependency-Check
```

Für Integrationstests müssen PostgreSQL, Keycloak und der API-Server laufen.
Den NVD-Schlüssel für Dependency-Check bei Bedarf über `NVD_API_KEY` in `.env`
setzen.

## Projektorganisation

- Projektplan: [docs/projektplan.md](docs/projektplan.md)
- Fachmodell: [docs/domain-model.md](docs/domain-model.md)
- Projekthandbuch und PlantUML: `extras/doc/`
- Zeiterfassung: [outputs/campus-events-uni/Zeiterfassung.xlsx](outputs/campus-events-uni/Zeiterfassung.xlsx)
- CI: `.github/workflows/ci.yml`
