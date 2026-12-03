export function formatCurrency(value: string | number): string {
    const match = String(value)
        .trim()
        .match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!match) return '₱—';

    const [, sign, whole, decimals = ''] = match;
    const groupedWhole = BigInt(whole)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return `₱${sign}${groupedWhole}.${decimals.padEnd(2, '0').slice(0, 2)}`;
}
