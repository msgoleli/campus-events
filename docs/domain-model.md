# Domänenmodell: Campus-Veranstaltungen

## Zweck

Die Anwendung verwaltet Veranstaltungen einer Hochschule, deren Veranstaltungsorte und Anmeldungen. Das Modell deckt Planung und Teilnahme ab, statt nur einzelne Katalogobjekte zu speichern.

## Entitäten

- **Veranstaltung**: Titel, Beschreibung, Beginn und Ende, Kategorie, Teilnahmegebühr und Veröffentlichungsstatus.
- **Veranstaltungsort**: Gebäude, Raum und maximale Platzanzahl. Ein Ort kann mehrere Veranstaltungen beherbergen.
- **Teilnehmer**: Name und Hochschul-E-Mail-Adresse.
- **Anmeldung**: Verknüpft einen Teilnehmer mit einer Veranstaltung und speichert Buchungszeitpunkt sowie Status. Eine Person darf sich zu einer Veranstaltung nur einmal anmelden.
- **Schlagwort**: Beschreibendes Stichwort, das mehreren Veranstaltungen zugeordnet werden kann.

## Beziehungen

```mermaid
erDiagram
    VERANSTALTUNGSORT ||--o{ VERANSTALTUNG : beherbergt
    VERANSTALTUNG ||--o{ ANMELDUNG : hat
    TEILNEHMER ||--o{ ANMELDUNG : taetigt
    VERANSTALTUNG }o--o{ SCHLAGWORT : markiert
```

Die Anmeldung ist eine eigene Entität der n:m-Beziehung zwischen Teilnehmer und Veranstaltung. So lassen sich Anmeldestatus und Buchungszeitpunkt fachlich korrekt speichern. Ein eindeutiger Schlüssel aus `veranstaltungId` und `teilnehmerId` verhindert doppelte Anmeldungen.

## Geschäftsregeln

1. Das Ende einer Veranstaltung liegt nach ihrem Beginn.
2. Die Teilnehmerzahl einer Veranstaltung darf die Kapazität des Veranstaltungsorts nicht überschreiten.
3. Für eine Kombination aus Veranstaltung und Teilnehmer gibt es höchstens eine Anmeldung.
4. Eine Anmeldung kann bestätigt, storniert oder auf eine Warteliste gesetzt werden.
5. Eine Veranstaltung kann nur veröffentlicht werden, wenn ein Titel, ein Zeitraum und ein Veranstaltungsort vorhanden sind.
