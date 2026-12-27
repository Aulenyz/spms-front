import {useQuery} from "@tanstack/react-query";
import {Link} from "react-router-dom";

import {queryKeys} from "../../app/query/queryKeys.ts";
import {AlertService} from "../../services/attendance/AttendanceService.ts";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {KindLabel, SeverityPill} from "./AlertBadges.tsx";

const service = AlertService.instance;
const LIMIT = 5;

/** Las alertas más graves del colegio en el Inicio, con enlace a la pantalla completa. */
export const AcademicAlertsWidget = () => {
    const query = useQuery({
        queryKey: queryKeys.alerts.list({widget: true, size: LIMIT}),
        queryFn: ({signal}) => service.withSignal(signal).search({}, 0, LIMIT),
        meta: {silent: true},
        staleTime: 60_000,
    });
    const alerts = query.data?.content ?? [];
    const total = query.data?.page?.totalElements ?? alerts.length;

    return (
        <SurfaceCard title="Alertas académicas" description="Estudiantes en riesgo por asistencia o notas, las más graves primero."
                     actions={<Link to="/alerts" className="btn btn-sm">Ver todas{total > LIMIT ? ` (${total})` : ""}</Link>}>
            {query.isPending ? <LoadingContent loading className="py-8"/> : query.isError ? (
                <div className="flex items-center justify-between gap-3 text-sm" role="alert" style={{color: "var(--danger)"}}>
                    <span><i className="fa fa-triangle-exclamation me-2"/>{apiErrorMessage(query.error, "No se pudieron cargar las alertas.")}</span>
                    <button type="button" className="btn btn-sm" disabled={query.isFetching} onClick={() => void query.refetch()}>Reintentar</button>
                </div>
            ) : alerts.length === 0 ? (
                <p className="text-sm" style={{color: "var(--text-tertiary)"}}><i className="fa fa-circle-check me-2"/>Ningún estudiante está en riesgo en este momento.</p>
            ) : (
                <ul className="divide-y" style={{borderColor: "var(--border-soft)"}}>
                    {alerts.map((alert) => (
                        <li key={`${alert.type}-${alert.studentId}-${alert.courseId}-${alert.assignmentId ?? ""}-${alert.periodCode ?? ""}`}
                            className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                            <SeverityPill severity={alert.severity}/>
                            <div className="min-w-0 flex-1">
                                <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${alert.studentId}`}
                                               className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline">{alert.studentName}</PermittedLink>
                                <span className="text-[var(--text-tertiary)]"> · </span>
                                <Link to={`/courses/${alert.courseId}`} className="hover:text-[var(--accent)] hover:underline">{alert.courseName} {alert.courseDivision}</Link>
                                <span className="block text-xs text-[var(--text-secondary)]">{alert.message}</span>
                            </div>
                            <span className="text-xs"><KindLabel kind={alert.type}/></span>
                        </li>
                    ))}
                </ul>
            )}
        </SurfaceCard>
    );
};
