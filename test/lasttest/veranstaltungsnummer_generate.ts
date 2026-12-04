// oxlint-disable no-magic-numbers, func-style
export function generateVeranstaltungsnummer() {
    const nummer = String(Math.floor(Math.random() * 1_000)).padStart(3, '0');
    return `CAMP-2026-${nummer}`;
}
