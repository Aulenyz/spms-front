import {ReactNode} from "react";
import {Link} from "react-router-dom";
import {dateRangeLabel, frequencyLabel, limitLabel, Product} from "../../../domain/model/product/Product.ts";
import {TableDetailAction} from "../../../components/ui/data/TableDetailAction.tsx";
import {ProductStatusPill} from "./ProductStatusPill.tsx";

const currency = new Intl.NumberFormat("es-DO", {style: "currency", currency: "DOP", minimumFractionDigits: 2});

export const PRODUCT_COLUMNS = 7;

export const ProductTable = ({products, busy, state}: {
    products: Product[];
    busy?: boolean;
    /** Fila de carga, error o sin resultados. */
    state: ReactNode;
}) => (
    <div className="relative overflow-x-auto [container-type:inline-size]">
        <table className="table-shell" aria-busy={busy || undefined}>
            <caption className="sr-only">Listado de conceptos de pago</caption>
            <thead>
            <tr>
                <th scope="col">Concepto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Frecuencia</th>
                <th scope="col">Cobro</th>
                <th scope="col" className="text-right">Precio</th>
                <th scope="col">Estado</th>
                <th scope="col"><span className="sr-only">Acciones</span></th>
            </tr>
            </thead>
            <tbody>
            {state}
            {products.map((product) => (
                <tr key={product.id}>
                    <td>
                        <Link to={`/catalog/products/${product.id}`} className="hover:underline">
                            <strong>{product.name}</strong>
                        </Link>
                        <span className="block text-xs text-[var(--text-tertiary)]">
                            {product.systemKey && <><i className="fa fa-lock me-1" aria-hidden="true"/>Sistema · </>}
                            {product.code || "Sin código"}
                        </span>
                    </td>
                    <td>{product.category?.name ?? "—"}</td>
                    <td>{frequencyLabel(product)}</td>
                    <td>
                        {limitLabel(product.rule)}
                        <span className="block text-xs text-[var(--text-tertiary)]">{dateRangeLabel(product.rule)}</span>
                    </td>
                    <td className="whitespace-nowrap text-right">
                        {Number(product.price) > 0
                            ? <span className="font-semibold">{currency.format(product.price)}</span>
                            : <span className="text-[var(--warning)]"><i className="fa fa-triangle-exclamation me-1" aria-hidden="true"/>Sin precio</span>}
                    </td>
                    <td><ProductStatusPill status={product.status}/></td>
                    <td className="text-right">
                        <TableDetailAction to={`/catalog/products/${product.id}`} ariaLabel="Ver detalle"/>
                    </td>
                </tr>
            ))}
            </tbody>
        </table>
    </div>
);
