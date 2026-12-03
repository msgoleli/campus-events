# Campus Events

Campus Events ist eine REST- und GraphQL-API zur Planung von Veranstaltungen an einer Hochschule. Das Projekt baut die vorhandene Hono-Anwendung als eigenes Studienprojekt zu einem Campus-Veranstaltungskatalog um.

## Fachlicher Umfang

Veranstaltungen haben einen Titel, eine Beschreibung, einen Zeitraum, eine Kategorie und einen Status. Sie finden an einem Ort statt und können von Teilnehmenden gebucht werden. Eine Buchung verbindet eine Person mit einer Veranstaltung und speichert zusätzlich den Buchungsstatus und den Zeitpunkt. Dadurch entsteht zwischen Personen und Veranstaltungen eine Viele-zu-viele-Beziehung mit eigenen Fachdaten.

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

Die API stellt REST-Endpunkte unter `/rest` sowie GraphQL unter `/graphql` bereit. Entwicklungs- und Verbindungsdetails werden ergänzt, sobald das neue Domänenmodell in Schema und Routen umgesetzt ist.

## Herkunft und Lizenz

Das Repository entwickelt eine Hono/Prisma-Lehrprojektbasis fachlich weiter. Die ursprüngliche Lizenz und Urheberhinweise bleiben erhalten; Änderungen an der Vorlage sind in der Git-Historie nachvollziehbar.
