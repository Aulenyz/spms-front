import {ReactNode} from "react";
import {BulkValidationItem, BulkValidationResult} from "../../../domain/student/BulkValidation";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {CountChip} from "../../../components/ui/data/PageToolbar.tsx";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";

interface Props {
    result: BulkValidationResult;
    validatedAt: Date;
    title?: string;
    footer?: ReactNode;
}

export const ValidationConsole = ({result, title = "Revisión del archivo", footer}: Props) => {
    const {totalRows, summary, errors, warnings} = result;
    const rows: BulkValidationItem[] = [...errors, ...warnings];

    // Detectamos si el archivo está 100% limpio (sin errores ni advertencias)
    const isClean = summary.errors === 0 && summary.warnings === 0;

    return (
        <DataTableCard
            title={title}
            description={`Total de filas en el archivo: ${totalRows}.`}
            actions={<>
                <CountChip label="Errores" value={summary.errors} tone="danger"/>
                <CountChip label="Advertencias" value={summary.warnings} tone="warning"/>
                <CountChip label="Correctos" value={summary.valid} tone="success"/>
            </>}
            footer={footer}
        >
            {isClean ? (
                <EmptyState title="¡Todo listo!" description="El archivo no tiene errores." icon="fa-check-circle"/>
            ) : (
                <div className="relative custom-scrollbar max-h-[350px] overflow-auto">
                    <table className="table-shell">
                        <caption className="sr-only">Errores y advertencias del archivo</caption>
                        <thead>
                        <tr>
                            {["Fila", "Tipo", "Columna", "Mensaje", "Valor encontrado"].map((header) => (
                                <th key={header} scope="col" className="sticky top-0 z-sticky">{header}</th>
                            ))}
                        </tr>
                        </thead>
                        <tbody>
                        {rows.map((item, index) => (
                            <tr key={index}>
                                <td><strong>{item.row}</strong></td>
                                <td>
                                    <StatusDot tone={item.type === "ERROR" ? "danger" : "warning"}>
                                        {item.type === "ERROR" ? "Error" : "Advertencia"}
                                    </StatusDot>
                                </td>
                                <td>{item.column}</td>
                                <td className="min-w-[16rem] whitespace-normal break-words">{item.message}</td>
                                <td className="max-w-xs whitespace-normal break-all">
                                    {item.foundValue || <span className="italic text-fg-muted">(vacío)</span>}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </DataTableCard>
    );
};
