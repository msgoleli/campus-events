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
pnpm dev:ts
```

Die lokale Datenbank und Keycloak werden über die Compose-Dateien in `extras/compose` betrieben. Die Einrichtung der Datenbank, Beispieldaten und Testrollen wird im Projekthandbuch beschrieben.

Der HTTPS-Server startet auf Port `3000`. REST liegt unter `/rest`, GraphQL unter `/graphql`; `/health/readiness` prüft die Datenbankverbindung.

## Bruno

Die API-Anfragen liegen in `extras/bruno/campus-events`. Als lokale Basisadresse wird `https://localhost:3000` verwendet. Für lokale Entwicklung muss Bruno dem selbstsignierten TLS-Zertifikat vertrauen oder die Zertifikatsprüfung deaktivieren.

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
