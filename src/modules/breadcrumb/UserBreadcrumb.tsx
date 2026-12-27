import {useQuery} from "@tanstack/react-query";
import {UserService} from "../../services/user/UserService.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {UserStatus, UserStatusLabel} from "../../domain/model/user/user.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {CountChip, CountTone, PageToolbar} from "../../components/ui/data/PageToolbar.tsx";

const userService: UserService = UserService.instance;
const EMPTY_TOTALS = {} as Record<UserStatus, number>;

const tones: Record<UserStatus, CountTone> = {
    ACTIVE: "success",
    INACTIVE: "neutral",
    CANCELLED: "danger",
};

export const UserBreadcrumb = ({onInvite}: {onInvite: () => void}) => {
    const {hasAuthority} = useAuthContext();
    const {data: totals = EMPTY_TOTALS} = useQuery({
        queryKey: queryKeys.users.totals,
        queryFn: ({signal}) => userService.withSignal(signal).getTotalByStatus(),
        meta: {silent: true},
    });
    const canInvite = hasAuthority(AuthorityKey.USER_INVITATION_CREATE);
    const statuses = Object.keys(totals) as UserStatus[];

    if (!canInvite && statuses.length === 0) return null;

    return (
        <PageToolbar counts={statuses.map((status) => (
            <CountChip key={status} label={UserStatusLabel[status]} value={totals[status]} tone={tones[status]}/>
        ))}>
            {canInvite && <Button size="sm" leadingIcon="fa-paper-plane" onClick={onInvite}>Invitar usuario</Button>}
        </PageToolbar>
    );
};
