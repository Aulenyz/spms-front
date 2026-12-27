import {InvitationStatus, InvitationStatusLabel} from "../../../../domain/model/user/user.ts";
import {StatusDot, StatusTone} from "../../../ui/data/StatusDot.tsx";

const tones: Record<InvitationStatus, StatusTone> = {
    ACCEPTED: "success",
    PENDING: "muted",
    CANCELLED: "danger",
};

/** Estado de una invitación; sin estado (filtro «Todos») no muestra nada. */
export const UserInvitationStatusPill = ({status, expired}: { status?: InvitationStatus; expired?: boolean }) => {
    if (expired) return <StatusDot tone="warning">Vencida</StatusDot>;
    if (!status) return null;
    return <StatusDot tone={tones[status]}>{InvitationStatusLabel[status] ?? status}</StatusDot>;
};
