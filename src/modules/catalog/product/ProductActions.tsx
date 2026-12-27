import {ExportExcelButton} from "../../../components/ui/data/ExportExcelButton.tsx";
import {CountChip, CountTone, PageToolbar} from "../../../components/ui/data/PageToolbar.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {ProductStatus, ProductStatusLabel} from "../../../domain/model/product/Product.ts";

const tones: Record<ProductStatus, CountTone> = {
    [ProductStatus.ACTIVE]: "success",
    [ProductStatus.INACTIVE]: "neutral",
    [ProductStatus.ARCHIVED]: "neutral",
};

export const ProductActions = ({
    counts,
    onExport,
    onCreate,
}: {
    counts: Record<string, number>;
    /** Trae el Excel con los conceptos del filtro actual. */
    onExport: () => Promise<Blob>;
    /** Ausente cuando el usuario no puede crear conceptos. */
    onCreate?: () => void;
}) => (
    <PageToolbar counts={Object.values(ProductStatus).map((status) =>
        <CountChip key={status} label={ProductStatusLabel[status]} value={counts[status] ?? 0} tone={tones[status]}/>)}>
        <ExportExcelButton fileName="conceptos-de-pago" fetchFile={onExport}/>
        {onCreate && (
            <Button size="sm" leadingIcon="fa-plus" onClick={onCreate}>
                Nuevo concepto
            </Button>
        )}
    </PageToolbar>
);
