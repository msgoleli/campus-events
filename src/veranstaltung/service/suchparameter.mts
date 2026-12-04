// Copyright (C) 2016 - present Juergen Zimmermann, Hochschule Karlsruhe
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

/**
 * Das Modul besteht aus Typdefinitionen für die Suche in `veranstaltung-service.mts`.
 * @packageDocumentation
 */

export type Veranstaltungsart = 'VORTRAG' | 'WORKSHOP' | 'KULTUR' | 'KARRIERE';

// Typdefinition für `find`
export type Suchparameter = {
    readonly veranstaltungsnummer?: string;
    readonly bewertung?: number | string;
    readonly art?: Veranstaltungsart;
    readonly eintrittspreis?: number;
    readonly rabatt?: number;
    readonly anmeldungOffen?: boolean;
    readonly datum?: string;
    readonly homepage?: string;
    readonly campus?: string;
    readonly technik?: string;
    readonly kultur?: string;
    readonly karriere?: string;
    readonly titel?: string;
};

// gueltige Namen fuer die Suchparameter
export const suchparameterNamen = [
    'veranstaltungsnummer',
    'bewertung',
    'art',
    'eintrittspreis',
    'rabatt',
    'anmeldungOffen',
    'datum',
    'homepage',
    'schlagwoerter',
    'titel',
];
