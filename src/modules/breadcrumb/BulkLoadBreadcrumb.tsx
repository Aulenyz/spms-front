import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {PageToolbar} from "../../components/ui/data/PageToolbar.tsx";

interface Props {
    onDownload: () => void;
    downloading?: boolean;
}

export const BulkLoadBreadcrumb = ({onDownload, downloading = false}: Props) => {
    const {hasAuthority} = useAuthContext();
    if (!hasAuthority(AuthorityKey.STUDENT_CREATE)) return null;

    return (
        <PageToolbar>
            <Button variant="secondary" size="sm" leadingIcon="fa-file-excel" loading={downloading} onClick={onDownload}>
                {downloading ? "Descargando..." : "Descargar plantilla"}
            </Button>
        </PageToolbar>
    );
};
