# PostgreSQL und Prisma

## Datenbank einrichten

Die lokale PostgreSQL-Datenbank wird über `extras/compose/postgres/compose.yml` gestartet. Die Compose-Datei verwendet die vorhandenen Docker-Volumes `pg_data`, `pg_tablespace` und `pg_init` sowie `extras/compose/postgres/password.txt`.

Für lokale Zugriffe müssen `DATABASE_URL` und `DATABASE_URL_ADMIN` in `.env` auf die Datenbank `campus_events` und das Schema `campus_events` zeigen. Zugangsdaten gehören nicht ins Git-Repository.

## Schema und Migrationen

Das Modell steht in [prisma/schema.prisma](prisma/schema.prisma). SQL-Migrationen liegen unter `prisma/migrations`.

```sh
pnpm db:generate
pnpm exec prisma7 migrate deploy
```

`migrate deploy` spielt vorhandene Migrationen ein und benötigt keine Shadow-Datenbank. `pnpm db:migrate` verwendet `migrate dev` und ist für eine Entwicklungsdatenbank gedacht, deren Benutzer Schatten-Datenbanken anlegen darf.

## Fachliche Tabellen

- `Veranstaltung`: Code, Kategorie, Bewertung, Preis, Anmeldestatus, Datum, Homepage und Stichwörter
- `Titel`: Titel und Untertitel; höchstens ein Titel je Veranstaltung
- `Abbildung`: beliebig viele Bildunterschriften und Medientypen je Veranstaltung
- `Veranstaltungsdatei`: optionale Programmdatei je Veranstaltung

Die Fremdschlüssel verwenden `ON DELETE CASCADE`. Beim Entfernen einer Veranstaltung werden ihre Titel, Abbildungen und Programmdatei mit entfernt.

## Daten neu laden

Die SQL-Dateien für Tabellen und CSV-Import liegen unter `src/config/postgresql`. `src/config/config.toml` lässt den automatischen Reset standardmäßig ausgeschaltet, damit ein Serverstart keine vorhandenen Veranstaltungsdaten löscht. Daten werden explizit über das Seed-Kommando geladen.
