import {Suspense, useEffect, useState} from "react";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {Link, useParams} from "react-router-dom";
import {toast} from "react-toastify";

import {lazyPage} from "../../app/routing/lazyPage.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {useDebouncedValue} from "../../hooks/useDebouncedValue.ts";
import {CourseAcademicAssignment, GradeType, GradeTypeLabel} from "../../domain/model/course/Course.ts";
import {CourseService} from "../../services/course/CourseService.ts";
import {Enrollment} from "../../domain/student/Enrollment.ts";
import {Page, Pagination} from "../../domain/filters/Page.ts";
import {EnrollmentService} from "../../services/student/enrollment/EnrollmentService.ts";
import {Pager} from "../../components/io/input/Pager.tsx";
import {EnrollmentStatusPill} from "../../components/io/output/pill/EnrollmentStatusPill.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {LoadingContent} from "../../components/io/output/LoadingContent.tsx";
import {TableState} from "../../components/ui/data/TableState.tsx";
import {FilterBar, SearchInput} from "../../components/ui/data/FilterBar.tsx";
import {DetailHeader} from "../../components/ui/detail/DetailHeader.tsx";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {StatusBadge} from "../../components/ui/detail/StatusBadge.tsx";
import {Badge} from "../../components/ui/Badge.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {Icon} from "../../components/ui/Icon.tsx";
import {Tabs} from "../../components/ui/Tabs.tsx";
import {SkeletonCard, SkeletonRows} from "../../components/ui/Skeleton.tsx";
import {CourseAssignmentModal} from "./CourseAssignmentModal.tsx";
import {PermittedLink} from "../../components/auth/PermittedLink.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {CourseWeekSchedule} from "./CourseWeekSchedule.tsx";
import {CourseEvaluationPeriods} from "./CourseEvaluationPeriods.tsx";
import {describeSlots} from "./template/schedule.ts";
import {ExportMenu} from "../../components/ui/ExportMenu.tsx";
import {ExportExcelButton} from "../../components/ui/data/ExportExcelButton.tsx";
import {downloadScheduleImage, downloadSchedulePdf, fileNameOf} from "./scheduleExport.ts";

const CourseGradesTab = lazyPage(() => import("./grades/CourseGradesTab.tsx"), "CourseGradesTab");
const CourseFinalGradesTab = lazyPage(() => import("./grades/CourseFinalGradesTab.tsx"), "CourseFinalGradesTab");
const StudentDocumentsModal = lazyPage(() => import("./StudentDocumentsModal.tsx"), "StudentDocumentsModal");


type TabKey = "subjects" | "schedule" | "evaluations" | "attendance" | "students" | "grades" | "finals";

/** Pestañas con `authority` solo aparecen a quien tiene el permiso. */
const TABS: Array<{ key: TabKey; label: string; icon: string; authority?: AuthorityKey }> = [
    {key: "subjects", label: "Materias y docentes", icon: "fa-book-open"},
    {key: "schedule", label: "Horario", icon: "fa-calendar-week"},
    {key: "evaluations", label: "Evaluaciones", icon: "fa-clipboard-check"},
    {key: "students", label: "Estudiantes", icon: "fa-user-graduate"},
    {key: "attendance", label: "Asistencia", icon: "fa-clipboard-user", authority: AuthorityKey.ATTENDANCE_VIEW},
    {key: "grades", label: "Calificaciones", icon: "fa-table-list", authority: AuthorityKey.GRADES_VIEW},
    {key: "finals", label: "Notas finales", icon: "fa-award", authority: AuthorityKey.GRADES_VIEW},
];

const courseService = CourseService.instance;
const CourseAttendanceTab = lazyPage(() => import("../attendance/CourseAttendanceTab.tsx"), "CourseAttendanceTab");
const enrollmentService = EnrollmentService.instance;
const EMPTY_ENROLLMENTS: Page<Enrollment> = Pagination.empty<Enrollment>();

const studentName = (enrollment: Enrollment) =>
    `${enrollment.student?.firstname ?? ""} ${enrollment.student?.lastname ?? ""}`.trim() || "Estudiante";

export const CourseDetailsPage = () => {
    const {id} = useParams<{ id: string }>();
    const queryClient = useQueryClient();
    const {hasAuthority} = useAuthContext();
    /** Asignar materias y docentes es editar la estructura académica, igual que en el curso base. */
    const canEditAssignments = hasAuthority(AuthorityKey.COURSE_TEMPLATE_EDIT);
    const [studentTerm, setStudentTerm] = useState("");
    const [studentPagination, setStudentPagination] = useState<Pagination>(Pagination.ofSize(10));
    const [showAssignmentModal, setShowAssignmentModal] = useState(false);
    const [assignmentToEdit, setAssignmentToEdit] = useState<CourseAcademicAssignment | null>(null);
    const [documentsOf, setDocumentsOf] = useState<Enrollment | null>(null);
    const canViewReports = hasAuthority(AuthorityKey.REPORTS_VIEW);
    const canViewAttendance = hasAuthority(AuthorityKey.ATTENDANCE_VIEW);
    const [savedTab, setTab] = useState<TabKey>(() => {
        const saved = id ? localStorage.getItem(`course-details-tab-${id}`) : null;
        return TABS.some((item) => item.key === saved) ? saved as TabKey : "subjects";
    });
    const courseQuery = useQuery({
        queryKey: [...queryKeys.courses.all, "detail", id],
        queryFn: ({signal}) => courseService.withSignal(signal).getOne(id),
        enabled: Boolean(id),
        meta: {errorMessage: "No se pudo cargar el detalle del curso."},
    });
    const course = courseQuery.data;
    const initialLevel = course?.type === GradeType.INITIAL;
    // Inicial no tiene notas finales numéricas: su resultado está en el acta y el informe de evaluación
    const visibleTabs = TABS.filter((item) => (!item.authority || hasAuthority(item.authority))
        && !(item.key === "finals" && initialLevel));
    const tab: TabKey = visibleTabs.some((item) => item.key === savedTab) ? savedTab : "subjects";

    useEffect(() => {
        // Sin el curso aún no se sabe qué pestañas tiene: no se pisa la guardada
        if (id && course) localStorage.setItem(`course-details-tab-${id}`, tab);
    }, [id, course, tab]);

    const debouncedStudentTerm: string = useDebouncedValue(studentTerm.trim(), 250);
    const enrollmentsQuery = useQuery({
        queryKey: [...queryKeys.enrollments.all, "by-course", id, debouncedStudentTerm, studentPagination],
        queryFn: ({signal}) => enrollmentService.withSignal(signal).byCourse(id as string, debouncedStudentTerm, studentPagination),
        enabled: Boolean(id) && tab === "students",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los estudiantes."},
    });
    const enrollments: Page<Enrollment> = enrollmentsQuery.data ?? EMPTY_ENROLLMENTS;
    const assignments = course?.academicAssignments ?? [];
    /** Un curso generado desde un curso base no cambia sus materias ni docentes: vienen de allá. */
    const managed = Boolean(course?.templateId);
    const withoutTeacher = assignments.filter((assignment) => !assignment.teacher).length;
    const editableAssignments = !managed && canEditAssignments;

    const reloadCourse = () => void queryClient.invalidateQueries({queryKey: queryKeys.courses.all});
    const hasSchedule = assignments.some((assignment) => assignment.slots?.length);

    /** Descarga el horario del curso como imagen o PDF apaisado, con todas las clases en una sola hoja. */
    const exportSchedule = async (kind: "image" | "pdf") => {
        if (!course) return;
        const title = `${course.name} ${course.division ?? ""}`.trim();
        const input = {
            title,
            subtitle: [course.type ? GradeTypeLabel[course.type] : null, course.specialization?.name].filter(Boolean).join(" · "),
            assignments,
        };
        try {
            await (kind === "pdf" ? downloadSchedulePdf : downloadScheduleImage)(input, `horario-${fileNameOf(title)}`);
        } catch (error) {
            const text = typeof error === "object" && error !== null ? (error as { message?: unknown }).message : undefined;
            toast.error(typeof text === "string" && text.trim() ? text : "No se pudo exportar el horario.");
        }
    };

    const openAssignmentModal = (assignment?: CourseAcademicAssignment | null) => {
        if (!editableAssignments) return;
        setAssignmentToEdit(assignment ?? null);
        setShowAssignmentModal(true);
    };

    if (courseQuery.isLoading) return (
        <div className="space-y-4" aria-busy="true">
            <SkeletonCard className="h-28"/>
            <SkeletonRows rows={4}/>
        </div>
    );
    const backButton = <Button asChild variant="secondary" size="sm"><Link to="/courses/list">Volver</Link></Button>;
    if (courseQuery.isError && !course) return (
        <EmptyState variant="error" title="No se pudo cargar el curso"
                    description="Revisa tu conexión e inténtalo de nuevo."
                    action={<>
                        {backButton}
                        <Button size="sm" variant="secondary" leadingIcon="fa-rotate-right" onClick={() => void courseQuery.refetch()}>Reintentar</Button>
                    </>}/>
    );
    if (!course) return <EmptyState title="No se encontró el curso"
                                    description="Vuelve al listado e intenta nuevamente." icon="fa-book" action={backButton}/>;

    const title = `${course.name} ${course.division ? `· Sección ${course.division}` : ""}`.trim();
    const subtitle = [course.type ? GradeTypeLabel[course.type] : null, course.specialization?.name].filter(Boolean).join(" · ");

    return (
        <div className="space-y-4">
            <DetailHeader
                backTo="/courses/list"
                backLabel="Volver"
                avatar={course.name}
                title={title}
                subtitle={subtitle || "Sin área especializada"}
                actions={canViewReports && id && <ExportExcelButton label="Acta final" fileName={`acta-${fileNameOf(title)}`}
                                                                    fetchFile={() => courseService.exportActa(id)}/>}
                badges={<>
                    <StatusBadge active={course.active}/>
                    <Badge>{`${assignments.length} ${assignments.length === 1 ? "materia" : "materias"}`}</Badge>
                    {withoutTeacher > 0 && <Badge tone="warning" icon="fa-user-slash">{`${withoutTeacher} sin docente`}</Badge>}
                </>}
            />

            <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
                <Tabs.List aria-label="Secciones del curso">
                    {visibleTabs.map((item) => (
                        <Tabs.Trigger key={item.key} value={item.key} icon={item.icon}>{item.label}</Tabs.Trigger>
                    ))}
                </Tabs.List>

                <Tabs.Content value={tab} className="space-y-4">
            {tab === "subjects" && (
                <DetailSection title="Materias y docentes" flush
                               actions={managed && course?.templateId ? (
                                   <Button asChild variant="secondary" size="sm">
                                       <Link to={`/courses/templates/${course.templateId}`}><Icon name="fa-layer-group"/>Ver curso base</Link>
                                   </Button>
                               ) : editableAssignments && (
                                   <Button size="sm" leadingIcon="fa-plus" onClick={() => openAssignmentModal()}>Agregar materia</Button>
                               )}>
                    <div className="relative overflow-x-auto p-3 sm:p-4 lg:p-5">
                        <table className="table-shell">
                            <caption className="sr-only">Materias y docentes del curso</caption>
                            <thead>
                            <tr>
                                <th scope="col">Materia</th>
                                <th scope="col">Docente</th>
                                <th scope="col">Horario</th>
                                {editableAssignments && <th scope="col"><span className="sr-only">Acciones</span></th>}
                            </tr>
                            </thead>
                            <tbody>
                            <TableState colSpan={editableAssignments ? 4 : 3}
                                        empty={assignments.length === 0}
                                        emptyTitle="Sin materias"
                                        emptyDescription={managed
                                            ? "Las materias y docentes se definen en el curso base y llegan con \"Generar o actualizar curso\"."
                                            : editableAssignments
                                                ? "Agrega materias y su docente a este curso."
                                                : "Este curso todavía no tiene materias asignadas."}
                                        icon="fa-book"/>
                            {assignments.map((assignment) => (
                                <tr key={assignment.id}>
                                    <td>
                                        <strong className="text-[var(--text-primary)]">{assignment.subject?.name ?? "Materia"}</strong>
                                        {assignment.subject?.code && <span className="ms-2 text-xs text-[var(--text-tertiary)]">{assignment.subject.code}</span>}
                                    </td>
                                    <td>
                                        {assignment.teacher
                                            ? <>
                                                <PermittedLink authority={AuthorityKey.USER_DETAILS_VIEW} to={`/users/${assignment.teacher.id}`}
                                                               className="hover:text-[var(--accent)] hover:underline">{assignment.teacher.name}</PermittedLink>
                                                <span className="block text-xs text-[var(--text-tertiary)]">{assignment.teacher.email}</span>
                                            </>
                                            : <span className="text-[var(--warning)]">Sin docente</span>}
                                    </td>
                                    <td className="text-sm">
                                        {assignment.slots?.length
                                            ? describeSlots(assignment.slots).map((line) => <span key={line} className="block whitespace-nowrap">{line}</span>)
                                            : <span className="text-[var(--text-tertiary)]">Sin horario</span>}
                                    </td>
                                    {editableAssignments && (
                                        <td className="text-right">
                                            <button type="button" className="table-link whitespace-nowrap max-sm:min-h-10 max-sm:min-w-10 max-sm:justify-center" title="Cambiar docente"
                                                    onClick={() => openAssignmentModal(assignment)}>
                                                <i className="fa fa-pen sm:hidden" aria-hidden="true"/>
                                                <span className="max-sm:sr-only">Cambiar docente</span>
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </DetailSection>
            )}

            {tab === "schedule" && (
                <DetailSection title="Horario" description="Clases de la semana de esta sección, tomadas del curso base al generar o actualizar el curso." flush
                               actions={hasSchedule && <ExportMenu options={[
                                   {label: "Imagen (PNG)", icon: "fa-image", description: "Imagen del tamaño de una hoja carta apaisada",
                                       onSelect: () => exportSchedule("image")},
                                   {label: "PDF", icon: "fa-file-pdf", description: "Una hoja carta apaisada, todo el horario",
                                       onSelect: () => exportSchedule("pdf")},
                               ]}/>}>
                    {hasSchedule ? (
                        <CourseWeekSchedule assignments={assignments}/>
                    ) : (
                        <div className="p-5">
                            <EmptyState title="Sin horario" icon="fa-calendar-week"
                                        description="Define los días y horas de cada materia en su curso base."/>
                        </div>
                    )}
                </DetailSection>
            )}

            {tab === "evaluations" && id && <CourseEvaluationPeriods courseId={id} templateId={course.templateId}
                                                                       canEdit={canEditAssignments}/>}

            {tab === "attendance" && canViewAttendance && id && (
                <Suspense fallback={<LoadingContent loading className="py-16"/>}>
                    <CourseAttendanceTab courseId={id} assignments={assignments}/>
                </Suspense>
            )}

            {tab === "grades" && id && (
                <Suspense fallback={<LoadingContent loading className="py-10"/>}>
                    <CourseGradesTab courseId={id} assignments={assignments}
                                     canReopen={hasAuthority(AuthorityKey.GRADES_REOPEN)}
                                     canEditDeadlines={hasAuthority(AuthorityKey.ACADEMIC_CONFIGURATION_EDIT)}/>
                </Suspense>
            )}

            {tab === "finals" && id && (
                <Suspense fallback={<LoadingContent loading className="py-10"/>}>
                    <CourseFinalGradesTab courseId={id}/>
                </Suspense>
            )}

            {tab === "students" && (
                <DetailSection title="Estudiantes inscritos" flush
                               actions={<div className="w-full sm:w-auto sm:[&_label]:w-72"><FilterBar>
                                   <SearchInput aria-label="Buscar estudiantes" placeholder="Buscar por nombre o matrícula" value={studentTerm}
                                                onChange={(event) => {
                                                    setStudentTerm(event.target.value);
                                                    setStudentPagination((prev) => ({...prev, page: 0}));
                                                }}/>
                               </FilterBar></div>}>
                    <div className="relative overflow-x-auto p-3 sm:p-4 lg:p-5">
                        <table className="table-shell" aria-busy={enrollmentsQuery.isLoading || undefined}>
                            <caption className="sr-only">Estudiantes inscritos en el curso</caption>
                            <thead>
                            <tr>
                                <th scope="col">Matrícula</th>
                                <th scope="col">Estudiante</th>
                                <th scope="col">Inscripción</th>
                                {canViewReports && <th scope="col"><span className="sr-only">Acciones</span></th>}
                            </tr>
                            </thead>
                            <tbody>
                            <TableState colSpan={canViewReports ? 4 : 3}
                                        loading={enrollmentsQuery.isLoading}
                                        failed={enrollmentsQuery.isError && !enrollmentsQuery.data}
                                        error={enrollmentsQuery.error}
                                        onRetry={() => void enrollmentsQuery.refetch()}
                                        errorTitle="No se pudieron cargar los estudiantes"
                                        empty={!enrollmentsQuery.isLoading && !enrollmentsQuery.isError && enrollments.content.length === 0}
                                        emptyTitle="Sin estudiantes"
                                        emptyDescription={debouncedStudentTerm ? "Nadie coincide con la búsqueda." : "Todavía no hay estudiantes inscritos en este curso."}
                                        icon="fa-user-graduate"/>
                            {enrollments.content.map((enrollment) => (
                                <tr key={enrollment.id}>
                                    <td><strong>{enrollment.student?.document ?? "—"}</strong></td>
                                    <td className="font-semibold text-[var(--text-primary)]">{studentName(enrollment)}</td>
                                    <td><EnrollmentStatusPill status={enrollment.status} sectionChanged={enrollment.sectionChanged}/></td>
                                    {canViewReports && (
                                        <td className="text-right">
                                            {enrollment.student && (
                                                <button type="button" className="table-link whitespace-nowrap max-sm:min-h-10 max-sm:min-w-10 max-sm:justify-center" title="Boletín y Registro de Grado"
                                                        aria-label={`Documentos de ${studentName(enrollment)}`} onClick={() => setDocumentsOf(enrollment)}>
                                                    <i className="fa fa-file-lines sm:hidden" aria-hidden="true"/>
                                                    <span className="max-sm:sr-only">Documentos</span>
                                                </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                    {enrollments.content.length > 0 && (
                        <div className="px-3 pb-3 sm:px-4 lg:px-5">
                            <Pager page={enrollments}
                                   onChange={(page) => setStudentPagination((prev) => ({...prev, page}))}
                                   onPageSizeChange={(size) => setStudentPagination((prev) => ({...prev, page: 0, size}))}/>
                        </div>
                    )}
                </DetailSection>
            )}

                </Tabs.Content>
            </Tabs>

            {documentsOf?.student && id && (
                <Suspense fallback={null}>
                    <StudentDocumentsModal courseId={id} studentId={documentsOf.student.id!} studentName={studentName(documentsOf)}
                                           initialLevel={initialLevel} onClose={() => setDocumentsOf(null)}/>
                </Suspense>
            )}

            <CourseAssignmentModal courseId={id} assignment={assignmentToEdit} open={editableAssignments && showAssignmentModal}
                                   onClose={() => setShowAssignmentModal(false)} onSaved={reloadCourse}/>
        </div>
    );
};
