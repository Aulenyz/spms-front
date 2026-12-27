import {useState} from "react";
import {Link, useParams} from "react-router-dom";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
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
import {Tabs} from "../../components/ui/Tabs.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {GuardianForm} from "./guardians/GuardianForm.tsx";

type StudentDetails = Student;
type Tab = "file" | "guardians" | "enrollments";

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
    const [guardiansPagination, setGuardiansPagination] = useState(() => Pagination.ofSize(10));
    const [enrollmentsPagination, setEnrollmentsPagination] = useState(() => Pagination.ofSize(10));

    const studentQuery = useQuery({
        queryKey: [...queryKeys.students.all, "details", id],
        queryFn: ({signal}) => StudentService.instance.withSignal(signal).getOne(id) as Promise<StudentDetails>,
        meta: {errorMessage: "No se pudo cargar el estudiante."},
    });
    const guardiansQuery = useQuery({
        queryKey: [...queryKeys.students.all, "guardians", id, guardiansPagination.page, guardiansPagination.size],
        queryFn: ({signal}) => StudentService.instance.withSignal(signal)
            .guardiansPage(studentId, guardiansPagination),
        enabled: tab === "guardians",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los representantes."},
    });
    const enrollmentsQuery = useQuery({
        queryKey: [...queryKeys.enrollments.all, "by-student", id, enrollmentsPagination.page, enrollmentsPagination.size],
        queryFn: ({signal}) => EnrollmentService.instance.withSignal(signal)
            .getAll({studentId, sort: "date,desc"}, enrollmentsPagination),
        enabled: tab === "enrollments",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las inscripciones."},
    });

    const student = studentQuery.data;
    if (studentQuery.isPending) return <LoadingContent loading className="min-h-[320px]"><span/></LoadingContent>;
    if (!student) {
        return isNotFound(studentQuery.error)
            ? <EmptyState title="Estudiante no encontrado" icon="fa-user-graduate" description="Vuelve al listado e intenta de nuevo."
                          action={<Button asChild variant="secondary" size="sm"><Link to="/students/list">Volver</Link></Button>}/>
            : <LoadError title="No se pudo cargar el estudiante" error={studentQuery.error} onRetry={() => void studentQuery.refetch()}/>;
    }

    const name = [student.firstname, student.lastname].filter(Boolean).join(" ");
    const guardians = guardiansQuery.data?.content ?? [];
    const enrollments = enrollmentsQuery.data?.content ?? [];

    return (
        <div className="space-y-6">
            <DetailHeader
                backTo="/students/list"
                backLabel="Volver"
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

            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
                <Tabs.List aria-label="Secciones del estudiante">
                    {tabs.filter((item) => item.visible).map((item) => (
                        <Tabs.Trigger key={item.key} value={item.key} icon={item.icon}>{item.label}</Tabs.Trigger>
                    ))}
                </Tabs.List>

                <Tabs.Content value={tab} className="space-y-4">
                    {tab === "file" && <StudentFileSummary student={student}/>}

                    {tab === "guardians" && (
                        <DetailSection title="Representantes" description="Todas las personas que representan al estudiante y pueden pagar por él." flush
                                       actions={canAddGuardian && (
                                           <Button variant="secondary" size="sm" leadingIcon="fa-user-plus" onClick={() => setAddingGuardian(true)}>
                                               Agregar representante
                                           </Button>
                                       )}>
                            <div className="relative overflow-x-auto p-3 sm:p-4 lg:p-5">
                                <table className="table-shell" aria-busy={guardiansQuery.isPending || undefined}>
                                    <caption className="sr-only">Representantes del estudiante</caption>
                                    <thead>
                                    <tr>
                                        <th scope="col">Nombre</th>
                                        <th scope="col">Parentesco</th>
                                        <th scope="col">Cédula</th>
                                        <th scope="col">Teléfono</th>
                                        <th scope="col">Correo</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    <TableState colSpan={5}
                                                loading={guardiansQuery.isPending}
                                                failed={guardiansQuery.isError && !guardiansQuery.data}
                                                error={guardiansQuery.error}
                                                onRetry={() => void guardiansQuery.refetch()}
                                                errorTitle="No se pudieron cargar los representantes"
                                                empty={!guardiansQuery.isPending && !guardiansQuery.isError && guardians.length === 0}
                                                emptyTitle="Sin representantes registrados"
                                                emptyDescription="Todavía no hay personas vinculadas a este estudiante."
                                                icon="fa-user-group"/>
                                    {guardians.map(({guardian, relationship}) => (
                                        <tr key={guardian.id}>
                                            <td><strong>{guardian.firstname} {guardian.lastname}</strong></td>
                                            <td>{RelationshipLabel[relationship] ?? relationship}</td>
                                            <td className="whitespace-nowrap">{guardian.document || "—"}</td>
                                            <td className="whitespace-nowrap">{guardian.phone || "—"}</td>
                                            <td>{guardian.email || "—"}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                            {guardiansQuery.data && guardians.length > 0 && (
                                <div className="px-3 pb-3 sm:px-4 lg:px-5">
                                    <Pager page={guardiansQuery.data}
                                           onChange={(page) => setGuardiansPagination((prev) => ({...prev, page}))}
                                           onPageSizeChange={(size) => setGuardiansPagination((prev) => ({...prev, page: 0, size}))}/>
                                </div>
                            )}
                        </DetailSection>
                    )}

                    {tab === "enrollments" && (
                        <DetailSection title="Inscripciones" description="Cursos en los que ha estado inscrito, del más reciente al más antiguo." flush>
                            <div className="relative overflow-x-auto p-3 sm:p-4 lg:p-5">
                                <table className="table-shell" aria-busy={enrollmentsQuery.isPending || undefined}>
                                    <caption className="sr-only">Inscripciones del estudiante</caption>
                                    <thead>
                                    <tr>
                                        <th scope="col">Año escolar</th>
                                        <th scope="col">Curso</th>
                                        <th scope="col">Fecha</th>
                                        <th scope="col">Estado</th>
                                        <th scope="col" className="max-md:!static"><span className="sr-only">Acciones</span></th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    <TableState colSpan={5}
                                                loading={enrollmentsQuery.isPending}
                                                failed={enrollmentsQuery.isError && !enrollmentsQuery.data}
                                                error={enrollmentsQuery.error}
                                                onRetry={() => void enrollmentsQuery.refetch()}
                                                errorTitle="No se pudieron cargar las inscripciones"
                                                empty={!enrollmentsQuery.isPending && !enrollmentsQuery.isError && enrollments.length === 0}
                                                emptyTitle="Sin inscripciones"
                                                emptyDescription="Este estudiante todavía no se ha inscrito en ningún curso."
                                                icon="fa-file-signature"/>
                                    {enrollments.map((enrollment) => (
                                        <tr key={enrollment.id} className={enrollment.status === EnrollmentStatus.WITHDRAWN ? "opacity-75" : undefined}>
                                            <td className="whitespace-nowrap"><strong>{enrollment.period?.name ?? "—"}</strong></td>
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
                                            {/* Con varias acciones la columna no se fija en teléfono: taparía la tabla. */}
                                            <td className="text-right"><EnrollmentActions enrollment={enrollment}/></td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            </div>
                            {enrollmentsQuery.data && enrollments.length > 0 && (
                                <div className="px-3 pb-3 sm:px-4 lg:px-5">
                                    <Pager page={enrollmentsQuery.data}
                                           onChange={(page) => setEnrollmentsPagination((prev) => ({...prev, page}))}
                                           onPageSizeChange={(size) => setEnrollmentsPagination((prev) => ({...prev, page: 0, size}))}/>
                                </div>
                            )}
                        </DetailSection>
                    )}
                </Tabs.Content>
            </Tabs>

            <LeftModal title="Agregar representante" isOpen={addingGuardian} className="h-full w-[min(420px,100vw)]"
                       onClose={() => setAddingGuardian(false)}>
                <GuardianForm panel studentId={student.id} studentName={name} onCancel={() => setAddingGuardian(false)}
                              onSaved={() => {
                                  setAddingGuardian(false);
                                  setGuardiansPagination((prev) => ({...prev, page: 0}));
                              }}/>
            </LeftModal>
            <StudentEditModal open={editing} student={student} canEditHealth={canEditHealth} onClose={() => setEditing(false)}/>
        </div>
    );
};
