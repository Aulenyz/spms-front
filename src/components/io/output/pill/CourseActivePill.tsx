import {StatusDot} from "../../../ui/data/StatusDot.tsx";

export const CourseActivePill = ({active}: { active: boolean }) => (
    <StatusDot tone={active ? "success" : "muted"}>{active ? "Activo" : "Inactivo"}</StatusDot>
);
