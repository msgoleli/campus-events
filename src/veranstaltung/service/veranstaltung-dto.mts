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

import { AbbildungDTO, type AbbildungSelect } from './abbildung-dto.mts';
import { TitelDTO, type TitelSelect } from './titel-dto.mts';
import { veranstaltungTable } from '../../db/schema.mts';

export type VeranstaltungSelect = typeof veranstaltungTable.$inferSelect;
export class VeranstaltungDTO {
    id: number;
    version: number;
    veranstaltungsnummer: string;
    bewertung: number;
    art: string | null;
    eintrittspreis: number;
    rabatt: number;
    anmeldungOffen: boolean;
    datum: Date | null;
    homepage: string | null;
    schlagwoerter: string[];
    titel?: TitelDTO;
    abbildungen?: AbbildungDTO[];

    constructor(
        drizzleVeranstaltung: VeranstaltungSelect,
        drizzleTitel?: TitelSelect,
        drizzleAbbildungen?: AbbildungSelect[],
    ) {
        const {
            id,
            version,
            veranstaltungsnummer,
            bewertung,
            art,
            eintrittspreis,
            rabatt,
            anmeldungOffen,
            datum,
            homepage,
            schlagwoerter,
        } = drizzleVeranstaltung;
        this.id = id;
        this.version = version;
        this.veranstaltungsnummer = veranstaltungsnummer;
        this.bewertung = bewertung;
        this.art = art;
        this.eintrittspreis = Number(eintrittspreis);
        this.rabatt = Number(rabatt);
        this.anmeldungOffen = anmeldungOffen;
        this.datum = datum === null ? null : new Date(datum);
        this.homepage = homepage;
        this.schlagwoerter = schlagwoerter ?? [];
        if (drizzleTitel !== undefined) {
            this.titel = new TitelDTO(drizzleTitel);
        }
        if (drizzleAbbildungen !== undefined) {
            this.abbildungen = drizzleAbbildungen.map((abb) => new AbbildungDTO(abb));
        }
    }
}
