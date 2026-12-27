import {GradeType, GradeTypeLabel} from "../../../../domain/model/course/Course.ts";

const dotColor: Record<GradeType, string> = {
    [GradeType.INITIAL]: "bg-amber-500",
    [GradeType.PRIMARY]: "bg-blue-500",
    [GradeType.SECONDARY]: "bg-violet-500",
    [GradeType.TECHNICAL]: "bg-emerald-500",
};

/** Tipo de curso: punto de color por nivel y texto, como los estados. */
export const GradeTypePill = ({type}: { type?: GradeType | null }) => {
    if (!type) return <span>-</span>;
    return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotColor[type] ?? dotColor[GradeType.PRIMARY]}`}/>
            {GradeTypeLabel[type] ?? String(type)}
        </span>
    );
};
