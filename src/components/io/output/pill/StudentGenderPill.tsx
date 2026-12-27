import {Gender, Genders} from "../../../../domain/model/user/user.ts";
import {StatusDot, StatusTone} from "../../../ui/data/StatusDot.tsx";

const tones: Record<Gender, StatusTone> = {
    [Gender.MALE]: "info",
    [Gender.FEMALE]: "partial",
    [Gender.OTHER]: "muted",
};

/** Género del estudiante en español, con su color. */
export const StudentGenderPill = ({gender}: { gender: Gender }) => (
    <StatusDot tone={tones[gender] ?? "muted"}>{Genders[gender] ?? gender}</StatusDot>
);
