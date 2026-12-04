# Campus Events API

Campus Events ist ein Veranstaltungskatalog für Hochschulen. Die API stellt öffentliche Veranstaltungsdaten bereit und ermöglicht berechtigten Nutzerinnen und Nutzern, Einträge zu pflegen.

## Funktionen

- Veranstaltungen nach Code, Titel, Kategorie, Bewertung, Datum und Stichworten suchen
- Veranstaltungen erstellen, aktualisieren und löschen
- Titel, mehrere Abbildungen und eine optionale Veranstaltungsdatei verwalten
- REST und GraphQL verwenden
- Schreibzugriffe mit Keycloak-Rollen schützen

## Fachliches Modell

Das Modell besteht aus vier Entitäten: `Veranstaltung`, `Titel`, `Abbildung` und `Veranstaltungsdatei`. Eine Veranstaltung hat optional einen Titel und eine Programmdatei und kann mehrere Abbildungen enthalten. Details stehen in [docs/domain-model.md](docs/domain-model.md).

## Lokal starten

Voraussetzungen: Node.js gemäß `package.json`, pnpm, Docker und Docker Compose.

```sh
pnpm install
pnpm db:generate
pnpm exec prisma7 migrate deploy
pnpm db:seed
pnpm auth:provision
pnpm dev:ts
```

Die lokale Datenbank und Keycloak werden über die Compose-Dateien in `extras/compose` betrieben. Lege in `.env` neben den beiden Datenbank-URLs diese lokalen Werte an: `CLIENT_SECRET`, `KEYCLOAK_ADMIN_USERNAME`, `KEYCLOAK_ADMIN_PASSWORD`, `CAMPUS_ADMIN_PASSWORD` und `CAMPUS_USER_PASSWORD`. `CLIENT_SECRET` muss 86 Zeichen lang sein und mit dem Keycloak-Client übereinstimmen. `pnpm auth:provision` richtet den Realm, den Client, Rollen und Testkonten ein. `pnpm db:seed` ersetzt vorhandene Veranstaltungsdaten durch die zehn Beispieldatensätze.

In Bruno wählst du die lokale Umgebung `campus-events-admin` oder `campus-events-user`. Diese Dateien liegen nur lokal und werden nicht versioniert. Das Admin-Konto erhält die Rolle `admin`, das zweite Konto die Rolle `user`.

Der HTTPS-Server startet auf Port `3000`. REST liegt unter `/rest`, GraphQL unter `/graphql`; `/health/readiness` prüft die Datenbankverbindung.

## Bruno

Die API-Anfragen liegen in `extras/bruno/campus-events`. Als lokale Basisadresse wird `https://localhost:3000` verwendet. Für lokale Entwicklung muss Bruno dem selbstsignierten TLS-Zertifikat vertrauen oder die Zertifikatsprüfung deaktivieren.

## Projektarbeit

Der Projektplan liegt unter [docs/projektplan.md](docs/projektplan.md). Die Zeiterfassung ist in [outputs/campus-events-uni/Zeiterfassung.xlsx](outputs/campus-events-uni/Zeiterfassung.xlsx).

GitHub Actions führt bei Pushes auf `main` und bei Pull Requests Oxfmt, Oxlint, TypeScript und die Unit-Tests aus. Die Vitest-Integrationstests verwenden die Fetch API. Für sie müssen API, PostgreSQL und Keycloak lokal laufen; `pnpm test` startet sie zusammen mit den Unit-Tests.

OWASP Dependency-Check lässt sich mit `pnpm dependency-check` starten, wenn die CLI am im Skript konfigurierten lokalen Pfad installiert ist. Ein NVD-API-Schlüssel ist optional und wird über `NVD_API_KEY` aus der Umgebung gelesen.

## Projektstruktur

```text
src/
  veranstaltung/
    service/   Fachlogik und Datenzugriff
    router/    REST-Endpunkte und Validierung
    graphql/   GraphQL-Schema und Resolver
  security/    Tokenprüfung und Rollen
prisma/        Datenmodell und Migrationen
extras/        Compose-Konfiguration, Bruno und Projektdokumentation
```
