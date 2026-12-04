import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { Prisma } from '../../generated/prisma/client.ts';

type CsvRow = Record<string, string>;

const parseCsv = (text: string): CsvRow[] => {
    const [headerLine, ...lines] = text.trim().split(/\r?\n/u);
    const parseLine = (line: string) => {
        const fields: string[] = [];
        let field = '';
        let quoted = false;
        for (let i = 0; i < line.length; i += 1) {
            const char = line[i];
            if (char === '"') {
                if (quoted && line[i + 1] === '"') {
                    field += '"';
                    i += 1;
                } else {
                    quoted = !quoted;
                }
            } else if (char === ';' && !quoted) {
                fields.push(field);
                field = '';
            } else {
                field += char;
            }
        }
        fields.push(field);
        return fields;
    };

    const headers = parseLine(headerLine);
    return lines.map((line) => Object.fromEntries(headers.map((header, index) => [header, parseLine(line)[index] ?? ''])));
};

const csv = async (name: string) => {
    const url = new URL(`../../../extras/compose/postgres/init/campus-events/csv/${name}`, import.meta.url);
    return parseCsv(await readFile(fileURLToPath(url), 'utf8'));
};

if (process.env['NODE_ENV'] === 'development') {
    process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
}

const { prismaClient } = await import('../prisma-client.mts');

try {
    const [veranstaltungenCsv, titelCsv, abbildungenCsv] = await Promise.all([
        csv('veranstaltung.csv'),
        csv('titel.csv'),
        csv('abbildung.csv'),
    ]);

    await prismaClient.$connect();
    await prismaClient.$transaction(async (tx) => {
        // Diese Entwicklungsdaten ersetzen vorhandene Datensätze.
        await tx.veranstaltung.deleteMany();
        await tx.veranstaltung.createMany({
            data: veranstaltungenCsv.map((row) => ({
                id: Number(row['id']),
                version: Number(row['version']),
                veranstaltungsnummer: row['veranstaltungsnummer'],
                bewertung: Number(row['bewertung']),
                art: row['art'] === '' ? null : (row['art'] as 'VORTRAG' | 'WORKSHOP' | 'KULTUR' | 'KARRIERE'),
                eintrittspreis: Number(row['eintrittspreis']),
                rabatt: Number(row['rabatt']),
                anmeldungOffen: row['anmeldung_offen'] === 'true',
                datum: row['datum'] === '' ? null : new Date(row['datum']),
                homepage: row['homepage'] === '' ? null : row['homepage'],
                schlagwoerter: row['schlagwoerter'] === '' ? Prisma.JsonNull : (JSON.parse(row['schlagwoerter']) as Prisma.InputJsonValue),
                erzeugt: new Date(`${row['erzeugt'].replace(' ', 'T')}Z`),
                aktualisiert: new Date(`${row['aktualisiert'].replace(' ', 'T')}Z`),
            })),
        });
        await tx.titel.createMany({
            data: titelCsv.map((row) => ({
                id: Number(row['id']),
                titel: row['titel'],
                untertitel: row['untertitel'] === '' ? null : row['untertitel'],
                veranstaltungId: Number(row['veranstaltung_id']),
            })),
        });
        await tx.abbildung.createMany({
            data: abbildungenCsv.map((row) => ({
                id: Number(row['id']),
                beschriftung: row['beschriftung'],
                contentType: row['content_type'],
                veranstaltungId: Number(row['veranstaltung_id']),
            })),
        });
    });
    console.log(`Entwicklungsdaten geladen: ${veranstaltungenCsv.length} Veranstaltungen.`);
} finally {
    await prismaClient.$disconnect();
}
