import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {PageToolbar} from "../../components/ui/data/PageToolbar.tsx";

export const InvitationBreadcrumb = ({onInvite}: {onInvite: () => void}) => {
    const {hasAuthority} = useAuthContext();

    if (!hasAuthority(AuthorityKey.USER_INVITATION_CREATE)) return null;

    return (
        <PageToolbar>
            <Button size="sm" leadingIcon="fa-paper-plane" onClick={onInvite}>Invitar usuario</Button>
        </PageToolbar>
    );
};
