# Campus Events – Projektplan

## Ziel

Eine Campus-Events-API mit REST und GraphQL, rollenbasierter Anmeldung,
PostgreSQL-Datenhaltung, automatisierten Qualitätsprüfungen und nachvollziehbarer
Projektorganisation bereitstellen.

## Arbeitspakete

| Status | Arbeitspaket | Ergebnis |
|---|---|---|
| Erledigt | Fachmodell und Datenbank | Veranstaltung, Titel, Abbildung und Veranstaltungsdatei mit Migrationen und Seed-Daten |
| Erledigt | API und Validierung | REST mit Hono und Zod sowie GraphQL mit Yoga |
| Erledigt | Anmeldung und Rechte | Keycloak-Realm, Client, Admin-/User-Rollen und lokale Provisionierung |
| Erledigt | Lokale Umgebung | Docker Compose für API-Abhängigkeiten und lokale Startanleitung |
| Erledigt | API-Client-Sammlung | Bruno-Anfragen für REST, GraphQL und Keycloak |
| Erledigt | Lasttest | Grafana-k6-Skript und Ausführungsanleitung |
| Erledigt | Zeiterfassung | Excel-Zeitlog mit automatischer Stundensumme |
| Erledigt | Continuous Integration | GitHub Actions prüft Drizzle-Schema, Oxfmt, Oxlint, TypeScript und Unit-Tests; Lauf `3926d8e` war erfolgreich |
| Offen | GitHub Projects Board | Board mit den Arbeitspaketen erstellen und diesem Repository zuordnen |
| Offen | Abgabeprüfung | API-Dokumentation, Architekturdiagramme und Projektboard gemeinsam durchsehen |

## Ablauf für die Abgabe

1. Änderungen und offene Punkte im GitHub-Projects-Board nachhalten.
2. Für jede Projektarbeit die Zeit im Excel-Zeitlog erfassen.
3. Vor dem Push Oxfmt, Oxlint, TypeScript-Prüfung und Unit-Tests ausführen.
4. Bruno-Sammlung gegen die lokale API und die Rollen Admin/User prüfen.
5. Projekthandbuch und PlantUML-Diagramme vor der Abgabe aktualisieren.

## Dokumentation und Dateien

- Projekthandbuch und PlantUML: `extras/doc/`
- API-Anfragen: `extras/bruno/campus-events/`
- Zeiterfassung: `outputs/campus-events-uni/Zeiterfassung.xlsx`
- CI: `.github/workflows/ci.yml`
