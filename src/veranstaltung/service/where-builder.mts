import { and, eq, gte, ilike, lte, sql, type SQL } from 'drizzle-orm';
import { titel, veranstaltung, type Veranstaltungsart } from '../../config/postgresql/schema.mts';
import { type Suchparameter } from './suchparameter.mts';
import { getLogger } from '../../logger/logger.mts';

type Schlagwort = string | boolean | undefined;

const buildSchlagwoerter = ({ campus, technik, kultur, karriere }: Record<string, Schlagwort>): string[] => {
    const schlagwoerter: string[] = [];
    if (typeof campus === 'boolean' || campus?.toLowerCase() === 'true') schlagwoerter.push('CAMPUS');
    if (typeof technik === 'boolean' || technik?.toLowerCase() === 'true') schlagwoerter.push('TECHNIK');
    if (typeof kultur === 'boolean' || kultur?.toLowerCase() === 'true') schlagwoerter.push('KULTUR');
    if (typeof karriere === 'boolean' || karriere?.toLowerCase() === 'true') schlagwoerter.push('KARRIERE');
    return schlagwoerter;
};

const logger = getLogger('buildWhere', 'func');

/** Erstellt typisierte Drizzle/SQL-Bedingungen für die flexible Veranstaltungssuche. */
export const buildWhere = (suchparameter: Suchparameter): SQL | undefined => {
    const { campus, technik, kultur, karriere, ...restProps } = suchparameter;
    const conditions: SQL[] = [];

    for (const [key, value] of Object.entries(restProps)) {
        if (value === undefined) continue;
        switch (key) {
            case 'titel':
                conditions.push(sql`EXISTS (SELECT 1 FROM ${titel} WHERE ${titel.veranstaltungId} = ${veranstaltung.id} AND ${ilike(titel.titel, `%${value}%`)})`);
                break;
            case 'veranstaltungsnummer':
                conditions.push(eq(veranstaltung.veranstaltungsnummer, String(value)));
                break;
            case 'bewertung': {
                const number = Number.parseInt(String(value), 10);
                if (!Number.isNaN(number)) conditions.push(gte(veranstaltung.bewertung, number));
                break;
            }
            case 'eintrittspreis': {
                const number = Number.parseFloat(String(value));
                if (!Number.isNaN(number)) conditions.push(lte(veranstaltung.eintrittspreis, number));
                break;
            }
            case 'art':
                conditions.push(eq(veranstaltung.art, String(value) as Veranstaltungsart));
                break;
            case 'anmeldungOffen':
                conditions.push(eq(veranstaltung.anmeldungOffen, typeof value === 'boolean' ? value : String(value).toLowerCase() === 'true'));
                break;
            case 'datum':
                conditions.push(gte(veranstaltung.datum, new Date(String(value))));
                break;
            case 'homepage':
                conditions.push(eq(veranstaltung.homepage, String(value)));
                break;
            default:
                break;
        }
    }

    const keywords = buildSchlagwoerter({ campus, technik, kultur, karriere });
    if (keywords.length > 0) {
        conditions.push(sql`${veranstaltung.schlagwoerter} @> ${JSON.stringify(keywords)}::jsonb`);
    }

    const where = and(...conditions);
    logger.debug('build: where=%o', where);
    return where;
};
