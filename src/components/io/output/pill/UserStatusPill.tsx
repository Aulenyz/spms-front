import {UserStatus, UserStatusLabel} from "../../../../domain/model/user/user.ts";
import {StatusDot, StatusTone} from "../../../ui/data/StatusDot.tsx";

const tones: Record<UserStatus, StatusTone> = {
    ACTIVE: "success",
    INACTIVE: "muted",
    CANCELLED: "danger",
};

/** Estado de un usuario; sin estado (filtro «Todos») no muestra nada. */
export const UserStatusPill = ({status}: { status?: UserStatus }) => status
    ? <StatusDot tone={tones[status]}>{UserStatusLabel[status] ?? status}</StatusDot>
    : null;
