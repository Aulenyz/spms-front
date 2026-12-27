import {EnrollmentStatus, EnrollmentStatusLabel} from "../../../../domain/student/Enrollment.ts";
import {StatusDot, StatusTone} from "../../../ui/data/StatusDot.tsx";

const tones: Record<EnrollmentStatus, StatusTone> = {
    PENDING: "warning",
    ENROLLED: "success",
    WITHDRAWN: "danger",
};

export const EnrollmentStatusPill = ({status, sectionChanged}: { status: EnrollmentStatus; sectionChanged?: boolean }) => (
    <StatusDot tone={sectionChanged ? "muted" : tones[status]}>
        {sectionChanged ? "Cambió de sección" : EnrollmentStatusLabel[status]}
    </StatusDot>
);
