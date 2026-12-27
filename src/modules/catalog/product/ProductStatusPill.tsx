import {ProductStatus, ProductStatusLabel} from "../../../domain/model/product/Product.ts";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";

export const ProductStatusPill = ({status}: {status: ProductStatus}) => (
    <StatusDot tone={status === ProductStatus.ACTIVE ? "success" : "muted"}>{ProductStatusLabel[status]}</StatusDot>
);
