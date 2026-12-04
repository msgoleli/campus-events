# Vorgehensweise für Campus Events

## Projektarbeit organisieren

- Arbeitspakete und offene Punkte im Projektplan unter `docs/projektplan.md` pflegen.
- Arbeitszeit in `outputs/campus-events-uni/Zeiterfassung.xlsx` dokumentieren.
- Kleine, fachlich nachvollziehbare Änderungen früh committen.

## Fachmodell und API

- Das Datenmodell mit den vier Entitäten `Veranstaltung`, `Titel`, `Abbildung`
  und `Veranstaltungsdatei` in `src/db/schema.mts` pflegen.
- REST-Routen mit Hono und Zod sowie GraphQL mit Yoga implementieren.
- Datenbankänderungen als Drizzle-Migrationen festhalten.
- Schreibzugriffe mit Keycloak-Rollen schützen und Bruno-Anfragen pflegen.

## Qualität und Auslieferung

- Oxfmt und Oxlint vor dem Commit ausführen.
- TypeScript prüfen und Vitest-Unit- sowie Fetch-API-Integrationstests für
  Änderungen ausführen.
- Das Docker-Image mit Docker Compose starten und die API mit Bruno prüfen.
- GitHub Actions führt Format-, Lint-, TypeScript- und Unit-Test-Prüfungen aus.
- Lasttests mit Grafana k6, Logging mit Pino und Abhängigkeitsprüfungen mit
  OWASP Dependency-Check ergänzen.
- Handbuch und PlantUML-Diagramme in `extras/doc/` aktuell halten.
