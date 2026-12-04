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

Der Titel ist optional und gehört höchstens zu einer Veranstaltung. Eine Veranstaltung kann mehrere Abbildungen und höchstens eine Veranstaltungsdatei besitzen. Titel, Abbildungen und Datei werden beim Löschen ihrer Veranstaltung mitgelöscht.

## Geschäftsregeln

1. Jeder Veranstaltungscode ist eindeutig.
2. Bewertungen liegen zwischen 0 und 5.
3. Eintrittspreise sind nicht negativ; Rabatte liegen zwischen 0 und 1.
4. Titel und Untertitel gehören zur Veranstaltung und werden gemeinsam mit ihr gelöscht.
5. Bilder und Programmdateien gehören genau einer Veranstaltung; beim Löschen werden sie ebenfalls entfernt.
