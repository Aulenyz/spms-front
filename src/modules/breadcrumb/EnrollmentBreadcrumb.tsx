import {useQuery} from "@tanstack/react-query";
import {EnrollmentService} from "../../services/student/enrollment/EnrollmentService.ts";
import {EnrollmentStatus, EnrollmentStatusLabel} from "../../domain/student/Enrollment.ts";
import {ErrorMessage} from "../../components/io/output/ErrorMessage.tsx";
import {useCurrentPeriod} from "../../hooks/queries/useCurrentPeriod.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {CountChip, CountTone, PageToolbar} from "../../components/ui/data/PageToolbar.tsx";

const enrollmentService: EnrollmentService = EnrollmentService.instance;
const EMPTY_TOTALS = {} as Record<EnrollmentStatus, number>;

const tones: Record<EnrollmentStatus, CountTone> = {
    PENDING: "warning",
    ENROLLED: "success",
    WITHDRAWN: "danger",
};

export const EnrollmentBreadcrumb = ({selectedPeriodId}: { selectedPeriodId?: number }) => {
    // Comparte la caché del periodo actual con la página (sin peticiones duplicadas).
    const currentPeriod = useCurrentPeriod({silent: true});
    const periodId = selectedPeriodId || currentPeriod.data?.id;
    const totals = useQuery({
        queryKey: queryKeys.enrollments.totals(periodId),
        queryFn: ({signal}) => enrollmentService.withSignal(signal).getTotalByStatus(periodId as number),
        enabled: Boolean(periodId),
        meta: {silent: true},
    });
    const status: Record<EnrollmentStatus, number> = totals.data ?? EMPTY_TOTALS;
    const error: string | null = currentPeriod.isError
        ? "No se pudo obtener el año escolar actual"
        : totals.isError ? "No se pudieron obtener los totales por estado" : null;

    return (
        <PageToolbar counts={<>
            {Object.keys(status).map((value: string) => {
                const key = value as EnrollmentStatus;
                return <CountChip key={key} label={EnrollmentStatusLabel[key]} value={status[key]} tone={tones[key]}/>;
            })}
            {error && <ErrorMessage message={error}/>}
        </>}/>
    );
};
