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

import {
    type VeranstaltungNeuType,
    type VeranstaltungUpdateType,
} from '../validation/veranstaltung-validation.mts';
import { type VeranstaltungDTO } from '../service/veranstaltung-dto.mts';
import { type Veranstaltungsart } from '../service/suchparameter.mts';

// -----------------------------------------------------------------------------
// I D   u n d   I n t   f u e r   G r a p h Q L
// -----------------------------------------------------------------------------

// Ein "branded type" bleibt derselbe Typ im Typsystem, erhaelt aber eine
// zusaetzliche Property, die NUR im Typsystem verfuegbar ist
// siehe https://www.learningtechnik.com/articles/branded-types
export type ID = string & { readonly __brand: 'ID' };
export type Int = number & { readonly __brand: 'Int' };

export const toID = (value: string | number): ID => {
    if (typeof value === 'string') {
        return value as ID;
    }
    return value.toString() as ID;
};
export const toInt = (num: number): Int => (Number.isInteger(num) ? num : Math.round(num)) as Int;
export const toNumber = (id: ID): number => Number.parseInt(id, 10);
const toDateOrUndefined = (dateStr?: string | null): Date | undefined =>
    dateStr === undefined || dateStr === null ? undefined : new Date(dateStr);

// -----------------------------------------------------------------------------
// S u c h e
// -----------------------------------------------------------------------------
export type Veranstaltung = {
    id: ID;
    version: number;
    veranstaltungsnummer: string;
    bewertung?: Int;
    art?: 'VORTRAG' | 'WORKSHOP' | 'KULTUR' | 'KARRIERE';
    eintrittspreis: number;
    rabatt: number;
    anmeldungOffen: boolean;
    datum?: string | undefined;
    homepage?: string;
    schlagwoerter: string[];
    titel: { titel: string; untertitel?: string };
};

export const toVeranstaltungType = (veranstaltung: VeranstaltungDTO): Veranstaltung => {
    const result: Veranstaltung = {
        id: toID(veranstaltung.id),
        version: veranstaltung.version,
        veranstaltungsnummer: veranstaltung.veranstaltungsnummer,
        bewertung: toInt(veranstaltung.bewertung),
        art: (veranstaltung.art as Veranstaltungsart) ?? 'WORKSHOP',
        eintrittspreis: veranstaltung.eintrittspreis,
        rabatt: veranstaltung.rabatt,
        anmeldungOffen: veranstaltung.anmeldungOffen,
        schlagwoerter: veranstaltung.schlagwoerter,
        titel: {
            titel: veranstaltung.titel?.titel ?? 'N/A',
        },
    };

    // optionale Properties setzen, falls sie vorhanden sind
    const { datum, homepage, titel } = veranstaltung;
    if (datum !== null) {
        result.datum = datum.toISOString();
    }
    if (homepage !== null) {
        result.homepage = homepage;
    }
    if (titel !== null && titel?.untertitel !== null) {
        result.titel.untertitel = titel?.untertitel ?? 'N/A';
    }

    return result;
};

export type SuchParameterInput = {
    titel?: string | undefined;
    veranstaltungsnummer?: string | undefined;
    bewertung?: Int | undefined;
    art?: 'VORTRAG' | 'WORKSHOP' | 'KULTUR' | 'KARRIERE' | undefined;
    anmeldungOffen?: boolean | undefined;
};

export const toSuchparameter = (param?: SuchParameterInput) => {
    if (param === undefined) {
        return {};
    }

    const { titel, veranstaltungsnummer, bewertung, art, anmeldungOffen } = param;
    const suchparameter: Record<string, any> = {};
    if (titel !== undefined) {
        suchparameter['titel'] = titel;
    }
    if (veranstaltungsnummer !== undefined) {
        suchparameter['veranstaltungsnummer'] = veranstaltungsnummer;
    }
    if (bewertung !== undefined) {
        suchparameter['bewertung'] = bewertung;
    }
    if (art !== undefined) {
        suchparameter['art'] = art;
    }
    if (anmeldungOffen !== undefined) {
        // Boole'scher Wert bei GraphQL-Query
        // String bei Query-Parameter bei REST
        suchparameter['anmeldungOffen'] = anmeldungOffen.toString();
    }
    return suchparameter as Record<string, string>;
};

// -----------------------------------------------------------------------------
// N e u a n l e g e n
// -----------------------------------------------------------------------------
export type VeranstaltungNeuInput = {
    veranstaltungsnummer: string;
    bewertung: Int;
    eintrittspreis: number;
    rabatt: number;
    anmeldungOffen: boolean;
    titel: { titel: string; untertitel?: string };

    art?: 'VORTRAG' | 'WORKSHOP' | 'KULTUR' | 'KARRIERE';
    datum?: string;
    homepage?: string;
    schlagwoerter?: string[];
    abbildungen?: { beschriftung: string; contentType: string }[];
};

export const toVeranstaltungNeu = (veranstaltung: VeranstaltungNeuInput): VeranstaltungNeuType => {
    const {
        veranstaltungsnummer,
        bewertung,
        art,
        eintrittspreis,
        rabatt,
        anmeldungOffen,
        datum,
        homepage,
        schlagwoerter,
        titel,
        abbildungen,
    } = veranstaltung;
    const veranstaltungNeu: VeranstaltungNeuType = {
        veranstaltungsnummer,
        bewertung,
        art,
        eintrittspreis,
        rabatt,
        anmeldungOffen,
        datum: toDateOrUndefined(datum),
        homepage,
        schlagwoerter: schlagwoerter ?? [],
        titel,
        abbildungen,
    };
    return veranstaltungNeu;
};

export type CreatePayload = {
    readonly id: ID;
};

// -----------------------------------------------------------------------------
// A e n d e r n
// -----------------------------------------------------------------------------
// Partial<>, damit alle Properties optional sind
export type VeranstaltungUpdateInput = Omit<VeranstaltungNeuInput, 'titel' | 'abbildungen'> & {
    id: ID;
    version: Int;
};

export const toUpdate = (veranstaltung: VeranstaltungUpdateInput): VeranstaltungUpdateType => {
    const { datum, ...veranstaltungOhneDatum } = veranstaltung;
    delete (veranstaltungOhneDatum as any).id;
    delete (veranstaltungOhneDatum as any).version;
    const veranstaltungUpdate: VeranstaltungUpdateType =
        datum === undefined
            ? { ...veranstaltungOhneDatum }
            : { ...veranstaltungOhneDatum, datum: new Date(datum) };
    return veranstaltungUpdate;
};

export type UpdatePayload = {
    readonly version: Int;
};

// -----------------------------------------------------------------------------
// L o e s c h e n
// -----------------------------------------------------------------------------
export type DeletePayload = {
    readonly success: boolean;
};

// -----------------------------------------------------------------------------
// S e c u r i t y
// -----------------------------------------------------------------------------
export type TokenPayload = {
    readonly access_token: string;
    readonly expires_in: Int;
    readonly refresh_token: string;
    readonly xpires_in: Int;
};
