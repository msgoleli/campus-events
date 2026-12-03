// Copyright (C) 2026 - present Juergen Zimmermann, Hochschule Karlsruhe
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program. If not, see <https://www.gnu.org/licenses/>.

// -----------------------------------------------------------------------------
// G r a p h Q L   S c h e m a
// -----------------------------------------------------------------------------
export const typeDefs = /* GraphQL */ `
    "Veranstaltungendaten lesen"
    type Query {
        veranstaltung(id: ID!): Veranstaltung!
        veranstaltungen(input: SuchParameterInput): [Veranstaltung!]!
    }

    "Veranstaltungen neu anlegen, aktualisieren oder löschen"
    type Mutation {
        create(input: VeranstaltungNeuInput!): CreatePayload!
        update(input: VeranstaltungUpdateInput!): UpdatePayload
        delete(id: ID!): DeletePayload
        # Mutation, wenn z.B. der Login-Zeitpunkt gespeichert wird
        token(username: String!, password: String!): TokenPayload
    }

    "Datenschema zu einem Veranstaltung, das gelesen wird"
    type Veranstaltung {
        id: ID!
        version: Int!
        veranstaltungsnummer: String!
        bewertung: Int!
        art: Veranstaltungsart
        eintrittspreis: Float!
        rabatt: Float!
        anmeldungOffen: Boolean!
        datum: String
        homepage: String
        schlagwoerter: [String!]!
        titel: Titel!
    }

    "Daten zum Titel eines Veranstaltung"
    type Titel {
        titel: String!
        untertitel: String
    }

    "Generierte ID bei erfolgreichem Neuanlegen"
    type CreatePayload {
        id: ID!
    }

    "Neue Versionsnummer als Resultat bei erfolgreichem Aktualisieren"
    type UpdatePayload {
        version: Int
    }

    "Flag, ob das Loeschen durchgefuehrt wurde"
    type DeletePayload {
        success: Boolean
    }

    "Access- und Refresh-Token einschliesslich Ablauf-Zeitstempel"
    type TokenPayload {
        access_token: String!
        expires_in: Int!
        refresh_token: String!
        refresh_expires_in: Int!
    }

    "Suchparameter für Veranstaltungen"
    input SuchParameterInput {
        titel: String
        veranstaltungsnummer: String
        bewertung: Int
        art: Veranstaltungsart
        anmeldungOffen: Boolean
    }

    "Daten für ein neues Veranstaltung"
    input VeranstaltungNeuInput {
        veranstaltungsnummer: String!
        bewertung: Int!
        eintrittspreis: Float!
        rabatt: Float!
        anmeldungOffen: Boolean!
        art: Veranstaltungsart
        datum: String
        homepage: String
        schlagwoerter: [String!]!
        titel: TitelInput!
        abbildungen: [AbbildungInput!]
    }

    "Daten zum Titel eines neuen Veranstaltung"
    input TitelInput {
        titel: String!
        untertitel: String
    }

    "Daten zu den Abbildungen eines Veranstaltung"
    input AbbildungInput {
        beschriftung: String!
        contentType: String!
    }

    "Daten für ein zu änderndes Veranstaltung"
    input VeranstaltungUpdateInput {
        id: ID!
        version: Int!
        veranstaltungsnummer: String
        bewertung: Int
        art: Veranstaltungsart
        eintrittspreis: Float
        rabatt: Float
        anmeldungOffen: Boolean
        datum: String
        homepage: String
        schlagwoerter: [String]
    }

    enum Veranstaltungsart {
        VORTRAG
        WORKSHOP
        KULTUR
        KARRIERE
    }
`;
