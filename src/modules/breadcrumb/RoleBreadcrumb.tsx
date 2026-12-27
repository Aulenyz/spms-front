import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {PageToolbar} from "../../components/ui/data/PageToolbar.tsx";

export const RoleBreadcrumb = ({onCreate}: {onCreate: () => void}) => {
    const {hasAuthority} = useAuthContext();

    if (!hasAuthority(AuthorityKey.ROLE_CREATE)) return null;

    return (
        <PageToolbar>
            <Button size="sm" leadingIcon="fa-plus" onClick={onCreate}>Nuevo rol</Button>
        </PageToolbar>
    );
};
