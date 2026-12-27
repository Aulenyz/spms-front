import {Link} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {StudentService} from "../../services/student/StudentService";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {StudentStatus, StudentStatusLabel} from "../../domain/student/Student.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Button} from "../../components/ui/Button.tsx";
import {Icon} from "../../components/ui/Icon.tsx";
import {CountChip, CountTone, PageToolbar} from "../../components/ui/data/PageToolbar.tsx";


const studentService: StudentService = StudentService.instance;

const EMPTY_TOTALS = {} as Record<StudentStatus, number>;

const tones: Record<StudentStatus, CountTone> = {
    ACTIVE: "success",
    INACTIVE: "neutral",
    GRADUATED: "info",
    WITHDRAWN: "danger",
};

export const StudentBreadcrumb = ({onCreate}: { onCreate?: () => void }) => {
    const {hasAuthority} = useAuthContext();
    const {data: status = EMPTY_TOTALS} = useQuery({
        queryKey: queryKeys.students.totals,
        queryFn: ({signal}) => studentService.withSignal(signal).getTotalByStatus(),
    });

    return (
        <PageToolbar counts={Object.keys(status).map((value: string) => {
            const key = value as keyof typeof StudentStatus;
            return <CountChip key={value} label={StudentStatusLabel[key]} value={status[key]} tone={tones[key]}/>;
        })}>
            {hasAuthority(AuthorityKey.STUDENT_CREATE) && (
                <>
                    <Button asChild variant="secondary" size="sm">
                        <Link to="/students/bulk-upload">
                            <Icon name="fa-upload"/>
                            Carga masiva
                        </Link>
                    </Button>
                    <Button size="sm" leadingIcon="fa-user-plus" onClick={onCreate}>
                        Nuevo estudiante
                    </Button>
                </>
            )}
        </PageToolbar>
    );
};
