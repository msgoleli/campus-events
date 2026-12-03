# Domänenmodell: Campus-Veranstaltungskatalog

## Zweck

Die Anwendung katalogisiert Vorträge, Workshops und Kulturveranstaltungen an einer Hochschule. Organisatoren können Einträge pflegen, Bilder und ein Programm-Dokument hinterlegen; Interessierte finden Veranstaltungen über Kategorie, Datum und Stichwörter.

## Entitäten

- **Veranstaltung (`Veranstaltung`)**: eindeutige Veranstaltungsnummer, Kategorie, Bewertung, Eintrittspreis, Rabatt, Anmeldestatus, Datum, Homepage und Stichwörter.
- **Titel (`Titel`)**: Titel und Untertitel einer Veranstaltung.
- **Abbildung (`Abbildung`)**: Bildunterschrift und Medientyp. Eine Veranstaltung kann mehrere Bilder haben.
- **Veranstaltungsdatei (`Veranstaltungsdatei`)**: optionale Programmdatei mit Dateiinhalt, Name und MIME-Typ.

## Beziehungen

```mermaid
erDiagram
    VERANSTALTUNG ||--o| TITEL : hat
    VERANSTALTUNG ||--o{ ABBILDUNG : zeigt
    VERANSTALTUNG ||--o| VERANSTALTUNGSDATEI : enthaelt
```

Das Modell verwendet dieselben vier Entitäten und Beziehungstypen wie die Projektvorlage: eine optionale 1:1-Beziehung zum Titel, eine 1:n-Beziehung zu Bildern und eine optionale 1:1-Beziehung zu einer Datei.

## Geschäftsregeln

1. Jeder Veranstaltungscode ist eindeutig.
2. Bewertungen liegen zwischen 0 und 5.
3. Eintrittspreise sind nicht negativ; Rabatte liegen zwischen 0 und 1.
4. Titel und Untertitel gehören zur Veranstaltung und werden gemeinsam mit ihr gelöscht.
5. Bilder und Programmdateien gehören genau einer Veranstaltung; beim Löschen werden sie ebenfalls entfernt.
