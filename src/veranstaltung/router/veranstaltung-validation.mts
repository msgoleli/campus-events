// oxlint-disable no-magic-numbers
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
// along with this program. If not, see <http://www.gnu.org/licenses/>.

// Alternativen zu Zod:
//      ajv -> JSON schema statt TypeScript-Code
//      valibot <- Bachelorthesis an der HdM Stuttgart mit Miško Hevery (→ Angular) als Zweitbetreuer
//      arktype
//      joi von Hapi
//      class-validator (ursprüngl. in Nest integriert)
//      ata-validator (evtl. in Node und Bun integriert)

import { z } from 'zod';

export const MAX_BEWERTUNG = 5;

const VeranstaltungSchema = z.strictObject({
    // bei GraphQL ist der Typ ID i.a. ein String
    id: z.union([z.number().int().gt(0), z.string().regex(/^[1-9]\d*$/u)]),
    version: z.int().gte(0),
    veranstaltungsnummer: z.string().regex(/^CAMP-\d{4}-\d{3}$/u),
    bewertung: z.int().gte(0).lte(MAX_BEWERTUNG),
    art: z.enum(['VORTRAG', 'WORKSHOP', 'KULTUR', 'KARRIERE']).optional(),
    eintrittspreis: z.number().gte(0),
    rabatt: z.number().gte(0).lt(1).optional(),
    anmeldungOffen: z.boolean().optional(),
    // TODO Zod verwendet den Konstruktor von Date, so dass 2025-02-30 zu 2025-03-02 wird
    datum: z.coerce.date().optional(),
    homepage: z.httpUrl().optional(),
    schlagwoerter: z.array(z.string()).optional(),

    titel: z.strictObject({
        titel: z.string().trim().min(3).max(120),
        untertitel: z.string().trim().max(160).optional(),
    }),
    abbildungen: z
        .array(
            z.strictObject({
                beschriftung: z.string().max(120),
                contentType: z.string().max(100),
            }),
        )
        .optional(),
});

// https://zod.dev/compile seit Zod 4.5
export const VeranstaltungNeuSchema = z
    .compile(
        VeranstaltungSchema.omit({
            id: true,
            version: true,
        }),
    )
    .readonly();

export const VeranstaltungUpdateSchema = z
    .compile(
        VeranstaltungSchema.omit({
            id: true,
            version: true,
            titel: true,
            abbildungen: true,
        }),
    )
    .readonly();

export const VeranstaltungUpdateGraphQLSchema = z
    .compile(
        VeranstaltungSchema.omit({ titel: true, abbildungen: true })
            .partial()
            .required({ id: true, version: true }),
    )
    .readonly();

export type VeranstaltungNeuType = z.infer<typeof VeranstaltungNeuSchema>;
export type VeranstaltungUpdateType = z.infer<typeof VeranstaltungUpdateSchema>;
