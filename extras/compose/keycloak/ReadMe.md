# Keycloak für Campus Events

Die lokale Entwicklungsumgebung startet Keycloak zusammen mit PostgreSQL über
`extras/compose/campus-events/compose.yml`. Die Konfiguration verwendet
Keycloaks Entwicklungsmodus, HTTP-Port `8880` und den lokalen Bootstrap-Admin
`tmp` mit Passwort `p`.

Nach dem Start der Container erzeugt die Provisionierung Realm, Client, Rollen
und Konten:

```sh
pnpm auth:provision
```

`CLIENT_SECRET` muss vorher in `.env` eingetragen sein. Es muss 86 Zeichen lang
sein und mit dem Client-Secret in der Bruno-Umgebung übereinstimmen. Das Script
legt im Realm `campus-events` den vertraulichen Client
`campus-events-api-client`, die Rollen `admin` und `user` sowie beide lokalen
Testkonten an. Passwörter und Client-Secret bleiben in `.env` und werden nicht
ins Repository eingecheckt.
