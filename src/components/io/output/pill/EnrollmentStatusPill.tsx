import {EnrollmentStatus, EnrollmentStatusColorMap, EnrollmentStatusLabel} from "../../../../domain/student/Enrollment.ts";

export const EnrollmentStatusPill = ({status, sectionChanged}: { status: EnrollmentStatus; sectionChanged?: boolean }) => {
    const color = sectionChanged ? "bg-slate-400" : EnrollmentStatusColorMap[status];

    return (
        <div className="flex items-center">
            <div className={`h-2.5 w-2.5 rounded-full ${color} me-2`} />
            {sectionChanged ? "Cambió de sección" : EnrollmentStatusLabel[status]}
        </div>
    );
};
