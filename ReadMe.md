# Campus Events

Campus Events ist eine REST- und GraphQL-API für einen Veranstaltungskatalog an einer Hochschule. Das Projekt übernimmt Aufbau und Technik der vorhandenen Hono-Anwendung und ändert deren Fachthema.

## Fachlicher Umfang

Veranstaltungen haben einen eindeutigen Code, eine Kategorie, eine Bewertung, Eintrittspreis und Rabatt sowie Datum, Homepage und Stichwörter. Titel, Bilder und eine Programmdatei werden als eigene verbundene Entitäten gespeichert.

Das Modell und die Kardinalitäten stehen in [docs/domain-model.md](docs/domain-model.md).

## Technologie

- TypeScript und Hono für die HTTP-API
- PostgreSQL und Prisma für die Persistenz
- REST und GraphQL für Abfragen und Änderungen
- Keycloak für Anmeldung und rollenbasierte Zugriffe
- Docker Compose für die lokale Entwicklungsumgebung

## Lokale Entwicklung

Voraussetzung sind Node.js, pnpm und eine erreichbare PostgreSQL-Instanz. Lege eine lokale `.env` mit den Datenbank- und Authentifizierungswerten an; echte Zugangsdaten gehören nicht ins Repository.

```sh
pnpm install
pnpm prisma7 generate
pnpm dev:ts
```

Die API stellt REST-Endpunkte unter `/rest` sowie GraphQL unter `/graphql` bereit. REST-Endpunkte und Beispielanfragen folgen der Struktur der Vorlage.

## Herkunft und Lizenz

Das Repository entwickelt eine Hono/Prisma-Lehrprojektbasis fachlich weiter. Die ursprüngliche Lizenz und Urheberhinweise bleiben erhalten; Änderungen an der Vorlage sind in der Git-Historie nachvollziehbar.
