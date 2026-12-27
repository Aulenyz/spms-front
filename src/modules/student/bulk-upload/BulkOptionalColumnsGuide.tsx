const COLUMNS: {header: string; description: string}[] = [
    {header: "RNE", description: "6 a 20 letras, números o guiones. No puede repetirse dentro del colegio."},
    {header: "Libro del acta", description: "Hasta 20 caracteres: letras, números, espacios, punto, barra y guion."},
    {header: "Folio del acta", description: "Hasta 20 caracteres: letras, números, espacios, punto, barra y guion."},
    {header: "Condición inicial", description: "Promovido, Repitente, Reingreso o Aplazado."},
];

/** Guía de las columnas opcionales que el archivo puede traer después de las 10 de la plantilla. */
export const BulkOptionalColumnsGuide = () => (
    <details className="rounded-xl border border-line bg-surface p-4 text-sm">
        <summary className="cursor-pointer font-semibold text-fg">Columnas opcionales de la ficha</summary>
        <p className="mt-2 text-fg-secondary">
            Después de las 10 columnas de la plantilla puedes añadir, en este orden, hasta 4 columnas opcionales.
            Si el archivo no las trae, se carga igual. La plantilla descargable todavía no las incluye: agrégalas con estos encabezados exactos.
        </p>
        <div className="relative mt-3 overflow-x-auto">
            <table className="table-shell min-w-[480px]">
                <caption className="sr-only">Columnas opcionales que admite el archivo</caption>
                <thead><tr><th scope="col">Columna</th><th scope="col">Qué admite</th></tr></thead>
                <tbody>
                {COLUMNS.map((column, index) => (
                    <tr key={column.header}>
                        <td className="whitespace-nowrap"><strong>{index + 11}. {column.header}</strong></td>
                        <td>{column.description}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    </details>
);
