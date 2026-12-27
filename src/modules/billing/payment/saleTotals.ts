/** Una línea de la factura que se va a crear: su importe antes de descuento e impuesto. */
export type SaleLine = {amount: number; taxRate: number};

const toCents = (value: number) => Math.round(value * 100);

/** Importes de los conceptos nuevos, con el mismo reparto del descuento y los mismos redondeos que la factura. */
export const saleTotals = (lines: SaleLine[], discount: number) => {
    const amounts = lines.map((line) => toCents(line.amount));
    const subtotal = amounts.reduce((sum, amount) => sum + amount, 0);
    const off = toCents(discount);
    let running = 0;
    let assigned = 0;
    let tax = 0;
    lines.forEach((line, index) => {
        running += amounts[index];
        const discountedSoFar = subtotal === 0 ? 0 : Math.round(off * running / subtotal);
        const net = amounts[index] - (discountedSoFar - assigned);
        assigned = discountedSoFar;
        // El ITBIS se calcula por línea sobre lo que se cobra, ya con el descuento
        tax += Math.round(Math.round(net * line.taxRate * 10_000) / 10_000);
    });
    return {tax: tax / 100, total: (subtotal - off + tax) / 100};
};
