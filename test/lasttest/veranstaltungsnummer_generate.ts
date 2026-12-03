// oxlint-disable no-magic-numbers, func-style
export function generateVeranstaltungsnummer() {
    const year = new Date().getFullYear();
    const sequence = String(Math.floor(Math.random() * 900) + 100);
    return `CAMP-${year}-${sequence}`;
}
