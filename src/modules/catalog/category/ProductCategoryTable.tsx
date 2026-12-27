import {ReactNode} from "react";
import {ProductCategory} from "../../../domain/model/product/ProductCategory.ts";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";

export const ProductCategoryTable = ({categories, busy, state, onEdit}: {
    categories: ProductCategory[];
    busy?: boolean;
    /** Fila de carga, error o sin resultados. */
    state: ReactNode;
    /** Sin ella no se muestra la columna de editar (el usuario no puede editar el catálogo). */
    onEdit?: (category: ProductCategory) => void;
}) => (
    <div className="relative overflow-x-auto [container-type:inline-size]">
        <table className="table-shell" aria-busy={busy || undefined}>
            <caption className="sr-only">Listado de categorías de pago</caption>
            <thead>
            <tr>
                <th scope="col">Categoría</th>
                <th scope="col">Código</th>
                <th scope="col">Descripción</th>
                <th scope="col">Estado</th>
                {onEdit && <th scope="col"><span className="sr-only">Acciones</span></th>}
            </tr>
            </thead>
            <tbody>
            {state}
            {categories.map((category) => (
                <tr key={category.id ?? category.code}>
                    <td>
                        <strong className="break-words">{category.name}</strong>
                        {category.isSystem && (
                            <span className="ms-2 text-xs text-[var(--text-tertiary)]" title="Categoría del sistema">
                                <i className="fa fa-lock" aria-hidden="true"/>
                                <span className="sr-only">Categoría del sistema</span>
                            </span>
                        )}
                    </td>
                    <td>{category.code || "Sin código"}</td>
                    <td>
                        <span className="block min-w-[14rem] max-w-md whitespace-normal break-words">
                            {category.description || "Sin descripción registrada para esta categoría."}
                        </span>
                    </td>
                    <td>
                        <StatusDot tone={category.active ? "success" : "muted"}>{category.active ? "Activa" : "Inactiva"}</StatusDot>
                    </td>
                    {onEdit && (
                        <td className="text-right">
                            <button
                                type="button"
                                className="table-link whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:!bg-transparent max-sm:min-h-10 max-sm:min-w-10 max-sm:justify-center"
                                disabled={category.isSystem}
                                title={category.isSystem ? "Esta categoría pertenece al sistema y no se puede editar." : "Editar categoría"}
                                aria-label={category.isSystem ? `${category.name}: categoría del sistema, no se puede editar` : `Editar ${category.name}`}
                                onClick={() => onEdit(category)}
                            >
                                <i className="fa fa-pen" aria-hidden="true"/>
                                <span className="max-sm:sr-only">Editar</span>
                            </button>
                        </td>
                    )}
                </tr>
            ))}
            </tbody>
        </table>
    </div>
);
