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

export function calculateGrossPayout(energy: string, rate: string): string | null {
    const parseDecimal = (value: string): { digits: bigint; scale: number } | null => {
        const match = value.trim().match(/^(\d*)(?:\.(\d+))?$/);
        if (!match || (!match[1] && !match[2])) return null;

        const fraction = match[2] ?? '';

        return {
            digits: BigInt(`${match[1] || '0'}${fraction}` || '0'),
            scale: fraction.length,
        };
    };

    const energyValue = parseDecimal(energy);
    const rateValue = parseDecimal(rate);
    if (!energyValue || !rateValue) return null;

    const product = energyValue.digits * rateValue.digits;
    const productScale = energyValue.scale + rateValue.scale;
    const cents =
        productScale > 2
            ? (product + 10n ** BigInt(productScale - 2) / 2n) / 10n ** BigInt(productScale - 2)
            : product * 10n ** BigInt(2 - productScale);
    const payout = cents.toString().padStart(3, '0');

    return `${payout.slice(0, -2)}.${payout.slice(-2)}`;
}
