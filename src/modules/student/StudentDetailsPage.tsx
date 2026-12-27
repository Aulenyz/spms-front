import {useState} from "react";
import {useParams} from "react-router-dom";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import clsx from "clsx";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {StudentService} from "../../services/student/StudentService.ts";
import {EnrollmentService} from "../../services/student/enrollment/EnrollmentService.ts";
import {Pagination} from "../../domain/filters/Page.ts";
import {Student} from "../../domain/student/Student.ts";
import {EnrollmentStatus} from "../../domain/student/Enrollment.ts";
import {RelationshipLabel} from "../../domain/student/Guardian.ts";
import {Gender, Genders} from "../../domain/model/user/user.ts";
import {formatDate} from "../../domain/billing/Invoice.ts";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {DetailHeader} from "../../components/ui/detail/DetailHeader.tsx";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {Pager} from "../../components/io/input/Pager.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {StudentStatusPill} from "../../components/io/output/pill/StudentStatusPill.tsx";
import {EnrollmentStatusPill} from "../../components/io/output/pill/EnrollmentStatusPill.tsx";
import {StudentFileSummary} from "./file/StudentFileSummary.tsx";
import {StudentEditModal} from "./file/StudentEditModal.tsx";
import {EnrollmentActions, EnrollmentNotes} from "./enrollment/EnrollmentActions.tsx";
import {GradeTypePill} from "../../components/io/output/pill/GradeTypePill.tsx";
import {LoadError} from "../../components/ui/feedback/LoadError.tsx";
import {isNotFound} from "../../utils/apiError.ts";
import {Button} from "../../components/ui/Button.tsx";
import {CenterModal} from "../../components/shared/CenterModal.tsx";
import {GuardianForm} from "./guardians/GuardianForm.tsx";

type StudentDetails = Student;
type Tab = "file" | "guardians" | "enrollments";
const GUARDIANS_PAGE = 6;
const ENROLLMENTS_PAGE = 10;

const yearsOld = (birthDate: string) => {
    const [year, month, day] = birthDate.split("-").map(Number);
    const today = new Date();
    return today.getFullYear() - year - (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day) ? 1 : 0);
};

/**
 * Ficha del estudiante. El resumen (matrícula, género, nacimiento y estado) va en el encabezado y se ve
 * en todas las pestañas, junto al botón del estado de cuenta; representantes e inscripciones van cada
 * uno en su pestaña.
 */
export const StudentDetailsPage = () => {
    const {id = ""} = useParams();
    const {hasAuthority} = useAuthContext();
    const studentId = Number(id);
    const canEditHealth = hasAuthority(AuthorityKey.STUDENT_HEALTH_VIEW);
    const tabs: {key: Tab; label: string; icon: string; visible: boolean}[] = [
        {key: "file", label: "Ficha", icon: "fa-address-card", visible: true},
        {key: "guardians", label: "Representantes", icon: "fa-user-group", visible: true},
        {key: "enrollments", label: "Inscripciones", icon: "fa-file-signature", visible: hasAuthority(AuthorityKey.ENROLLMENTS_VIEW)},
    ];
    const [tab, setTab] = useState<Tab>("file")
    const [editing, setEditing] = useState(false);
    const [addingGuardian, setAddingGuardian] = useState(false);
    const canAddGuardian = hasAuthority(AuthorityKey.GUARDIAN_CREATE) || hasAuthority(AuthorityKey.COLLECTION_CREATE);
    // Las dos listas pueden crecer: se piden de a página
    const [guardiansPage, setGuardiansPage] = useState(0);
    const [enrollmentsPage, setEnrollmentsPage] = useState(0);

    const studentQuery = useQuery({
        queryKey: [...queryKeys.students.all, "details", id],
        queryFn: ({signal}) => StudentService.instance.withSignal(signal).getOne(id) as Promise<StudentDetails>,
        meta: {errorMessage: "No se pudo cargar el estudiante."},
    });
    const guardiansQuery = useQuery({
        queryKey: [...queryKeys.students.all, "guardians", id, guardiansPage],
        queryFn: ({signal}) => StudentService.instance.withSignal(signal)
            .guardiansPage(studentId, {...Pagination.ofSize(GUARDIANS_PAGE), page: guardiansPage}),
        enabled: tab === "guardians",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los representantes."},
    });
    const enrollmentsQuery = useQuery({
        queryKey: [...queryKeys.enrollments.all, "by-student", id, enrollmentsPage],
        queryFn: ({signal}) => EnrollmentService.instance.withSignal(signal)
            .getAll({studentId, sort: "date,desc"}, {...Pagination.ofSize(ENROLLMENTS_PAGE), page: enrollmentsPage}),
        enabled: tab === "enrollments",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las inscripciones."},
    });

    const student = studentQuery.data;
    if (studentQuery.isPending) return <LoadingContent loading className="min-h-[320px]"><span/></LoadingContent>;
    if (!student) {
        return isNotFound(studentQuery.error)
            ? <EmptyState title="Estudiante no encontrado" icon="fa-user-graduate" description="Vuelve al listado e intenta de nuevo."/>
            : <LoadError title="No se pudo cargar el estudiante" error={studentQuery.error} onRetry={() => void studentQuery.refetch()}/>;
    }

    const name = [student.firstname, student.lastname].filter(Boolean).join(" ");
    const guardians = guardiansQuery.data?.content ?? [];
    const enrollments = enrollmentsQuery.data?.content ?? [];

    return (
        <div className="space-y-6">
            <DetailHeader
                avatar={name}
                title={name}
                subtitle={[
                    `Matrícula ${student.document}`,
                    Genders[student.gender as Gender] ?? student.gender,
                    student.birthDate ? `Nació el ${formatDate(student.birthDate)} (${yearsOld(student.birthDate)} años)` : null,
                ].filter(Boolean).join(" · ")}
                badges={<StudentStatusPill status={student.status}/>}
                actions={(
                    <>
                        {hasAuthority(AuthorityKey.STUDENT_EDIT) && (
                            <button type="button" className="btn btn-sm whitespace-nowrap" onClick={() => setEditing(true)}>
                                <i className="fa fa-pen" aria-hidden="true"/>Editar
                            </button>
                        )}
                        {hasAuthority(AuthorityKey.INVOICES_VIEW) && (
                            <PermittedLink authority={AuthorityKey.INVOICES_VIEW} to={`/accounts/${student.id}`} className="btn btn-sm whitespace-nowrap">
                                <i className="fa fa-scale-balanced"/>Estado de cuenta
                            </PermittedLink>
                        )}
                    </>
                )}
            />

            <nav className="section-tabs w-fit">
                {tabs.filter((item) => item.visible).map((item) => (
                    <button key={item.key} type="button" onClick={() => setTab(item.key)}
                            className={clsx("section-tab", tab === item.key && "section-tab-active")}>
                        <i className={`fa ${item.icon}`}/><span>{item.label}</span>
                    </button>
                ))}
            </nav>

            {tab === "file" && <StudentFileSummary student={student}/>}

            {tab === "guardians" && (
                <DetailSection title="Representantes" description="Todas las personas que representan al estudiante y pueden pagar por él."
                               actions={canAddGuardian && (
                                   <Button variant="secondary" size="sm" leadingIcon="fa-user-plus" onClick={() => setAddingGuardian(true)}>
                                       Agregar representante
                                   </Button>
                               )}>
                    {guardiansQuery.isPending ? <LoadingContent loading className="py-8"><span/></LoadingContent>
                        : guardiansQuery.isError && !guardiansQuery.data ? <LoadError title="No se pudieron cargar los representantes" compact error={guardiansQuery.error} onRetry={() => void guardiansQuery.refetch()}/>
                        : guardians.length === 0 ? (
                            <p className="text-sm" style={{color: "var(--text-tertiary)"}}>Sin representantes registrados.</p>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {guardians.map(({guardian, relationship}) => (
                                    <article key={guardian.id} className="rounded-2xl border p-4" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}>
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="font-bold" style={{color: "var(--text-primary)"}}>{guardian.firstname} {guardian.lastname}</p>
                                            <span className="billing-pill billing-pill-info">{RelationshipLabel[relationship] ?? relationship}</span>
                                        </div>
                                        <ul className="mt-2 space-y-1 text-sm" style={{color: "var(--text-secondary)"}}>
                                            <li><i className="fa fa-id-card me-2 w-4 text-center text-xs"/>{guardian.document || "—"}</li>
                                            <li><i className="fa fa-phone me-2 w-4 text-center text-xs"/>{guardian.phone || "—"}</li>
                                            <li className="truncate"><i className="fa fa-envelope me-2 w-4 text-center text-xs"/>{guardian.email || "—"}</li>
                                        </ul>
                                    </article>
                                ))}
                            </div>
                        )}
                    {guardiansQuery.data && guardians.length > 0 && (
                        <div className="mt-4">
                            <Pager page={guardiansQuery.data} onChange={setGuardiansPage}/>
                        </div>
                    )}
                </DetailSection>
            )}

            {tab === "enrollments" && (
                <DetailSection title="Inscripciones" description="Cursos en los que ha estado inscrito, del más reciente al más antiguo." flush>
                    {enrollmentsQuery.isPending ? <LoadingContent loading className="py-8"><span/></LoadingContent>
                        : enrollmentsQuery.isError && !enrollmentsQuery.data ? <LoadError title="No se pudieron cargar las inscripciones" compact error={enrollmentsQuery.error} onRetry={() => void enrollmentsQuery.refetch()}/>
                        : enrollments.length === 0 ? (
                            <p className="p-5 text-sm" style={{color: "var(--text-tertiary)"}}>Sin inscripciones.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="table-shell min-w-[720px]">
                                    <thead><tr><th>Año escolar</th><th>Curso</th><th>Fecha</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
                                    <tbody>
                                    {enrollments.map((enrollment) => (
                                        <tr key={enrollment.id} className={enrollment.status === EnrollmentStatus.WITHDRAWN ? "opacity-75" : undefined}>
                                            <td className="whitespace-nowrap">{enrollment.period?.name ?? "—"}</td>
                                            <td>
                                                <span className="flex items-center gap-2 whitespace-nowrap">
                                                    <PermittedLink authority={AuthorityKey.COURSE_DETAILS_VIEW} to={`/courses/${enrollment.course.id}`}
                                                                   className="font-semibold hover:text-[var(--accent)] hover:underline" style={{color: "var(--text-primary)"}}>
                                                        {enrollment.course.name} {enrollment.course.division}
                                                    </PermittedLink>
                                                    {enrollment.course.type && <GradeTypePill type={enrollment.course.type}/>}
                                                </span>
                                                {enrollment.course.specialization?.name && (
                                                    <span className="block text-xs text-[var(--text-tertiary)]">{enrollment.course.specialization.name}</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap">{formatDate(enrollment.date)}</td>
                                            <td>
                                                <EnrollmentStatusPill status={enrollment.status} sectionChanged={enrollment.sectionChanged}/>
                                                <EnrollmentNotes enrollment={enrollment}/>
                                            </td>
                                            <td className="text-right"><EnrollmentActions enrollment={enrollment}/></td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    {enrollmentsQuery.data && enrollments.length > 0 && (
                        <div className="border-t px-4 py-3" style={{borderColor: "var(--border-soft)"}}>
                            <Pager page={enrollmentsQuery.data} onChange={setEnrollmentsPage}/>
                        </div>
                    )}
                </DetailSection>
            )}
            <CenterModal title="Agregar representante" description={name} isOpen={addingGuardian} className="max-w-2xl"
                         onClose={() => setAddingGuardian(false)}>
                <GuardianForm studentId={student.id} onCancel={() => setAddingGuardian(false)}
                              onSaved={() => {
                                  setAddingGuardian(false);
                                  setGuardiansPage(0);
                              }}/>
            </CenterModal>
            <StudentEditModal open={editing} student={student} canEditHealth={canEditHealth} onClose={() => setEditing(false)}/>
        </div>
    );
};
