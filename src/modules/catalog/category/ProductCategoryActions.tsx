import {CountChip, PageToolbar} from "../../../components/ui/data/PageToolbar.tsx";
import {Button} from "../../../components/ui/Button.tsx";

export const ProductCategoryActions = ({
    counts,
    onCreate,
}: {
    counts: Record<string, number>;
    /** Sin ella no se muestra el botón (el usuario no puede editar el catálogo). */
    onCreate?: () => void;
}) => (
    <PageToolbar counts={<>
        <CountChip label="Activas" value={counts.true ?? 0} tone="success"/>
        <CountChip label="Inactivas" value={counts.false ?? 0}/>
    </>}>
        {onCreate && (
            <Button size="sm" leadingIcon="fa-plus" onClick={onCreate}>
                Nueva categoría
            </Button>
        )}
    </PageToolbar>
);
