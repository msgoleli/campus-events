# Drizzle ORM im Campus-Events-Projekt

## Datenmodell

Das PostgreSQL-Schema `campus_events` ist in `src/db/schema.mts` definiert. Es
enthält die vier Entitäten `veranstaltung`, `titel`, `abbildung` und
`veranstaltungsdatei`. Die Beziehungen liegen in `src/db/relations.mts`.

## Migrationen

`drizzle.config.ts` lädt `DATABASE_URL` aus der lokalen `.env`-Datei. Änderungen
am Schema werden mit Drizzle Kit verwaltet:

```sh
pnpm db:generate
pnpm db:migrate
```

Für einen leeren Datenbankstand erzeugt `db:migrate` Schema und Tabellen. Die
lokale Compose-Entwicklungsumgebung setzt stattdessen `populate = true`: Beim
Start werden Tabellen mit den CSV-Beispieldaten neu aufgebaut. Diese beiden
Wege nicht nacheinander auf derselben Datenbank verwenden.

`pnpm db:push` synchronisiert das Schema direkt und ist für lokale Experimente
gedacht. `pnpm db:studio` startet Drizzle Studio.
