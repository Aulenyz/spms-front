import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";

export const InvitationBreadcrumb = ({onInvite}: {onInvite: () => void}) => {
    const {hasAuthority} = useAuthContext();

    if (!hasAuthority(AuthorityKey.USER_INVITATION_CREATE)) return null;

    return (
        <div className="flex justify-end">
            <button className="btn btn-sm btn-success" onClick={onInvite} type="button">
                <i className="fa fa-paper-plane me-1"/>
                Invitar usuario
            </button>
        </div>
    );
};
