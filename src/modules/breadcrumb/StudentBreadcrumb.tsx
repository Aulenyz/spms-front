import {Link} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {StudentService} from "../../services/student/StudentService";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {statusColors, StudentStatus, StudentStatusLabel} from "../../domain/student/Student.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {Icon} from "../../components/ui/Icon.tsx";


const studentService: StudentService = StudentService.instance;

const EMPTY_TOTALS = {} as Record<StudentStatus, number>;

export const StudentBreadcrumb = ({onCreate}: { onCreate?: () => void }) => {
    const {hasAuthority} = useAuthContext();
    const {data: status = EMPTY_TOTALS} = useQuery({
        queryKey: queryKeys.students.totals,
        queryFn: ({signal}) => studentService.withSignal(signal).getTotalByStatus(),
    });

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-ds-xl border border-line bg-surface px-4 py-3 shadow-soft">
            <div className="flex flex-wrap items-center gap-2">
                {Object.keys(status).map((value: string) => {
                    const key = value as keyof typeof StudentStatus;
                    const colorClass = statusColors[key] || "bg-gray-100 text-gray-700 border-gray-300";
                    return (
                        <div
                            key={value}
                            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 ${colorClass}`}
                        >
                            <span className="text-sm font-medium">{StudentStatusLabel[key]}:</span>
                            <span className="text-sm font-semibold">{status[key]}</span>
                        </div>
                    );
                })}
            </div>

            {hasAuthority(AuthorityKey.STUDENT_CREATE) && (
                <div className="flex items-center gap-2">
                    <Button asChild variant="secondary" size="sm">
                        <Link to="/students/bulk-upload">
                            <Icon name="fa-upload"/>
                            Carga masiva
                        </Link>
                    </Button>
                    <Button size="sm" leadingIcon="fa-user-plus" onClick={onCreate}>
                        Nuevo estudiante
                    </Button>
                </div>
            )}
        </div>
    );
};
