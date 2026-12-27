import {useEffect, useMemo, useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {useParams} from "react-router-dom";
import {toast} from "react-toastify";

import {queryKeys} from "../../../app/query/queryKeys.ts";
import {GradeTypeLabel} from "../../../domain/model/course/Course.ts";
import {CourseTemplateService, TemplateSubject} from "../../../services/course/CourseTemplateService.ts";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {ConfirmDialog} from "../../../components/overlay/ConfirmDialog.tsx";
import {Tabs} from "../../../components/ui/Tabs.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";
import {LoadingContent} from "../../../components/io/output/LoadingContent.tsx";
import {DetailHeader} from "../../../components/ui/detail/DetailHeader.tsx";
import {StatusBadge} from "../../../components/ui/detail/StatusBadge.tsx";
import {OptionsMenu} from "../../../components/ui/OptionsMenu.tsx";
import {UserAvatar} from "../../../components/ui/UserAvatar.tsx";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {DetailSection} from "../../../components/ui/detail/DetailSection.tsx";
import {TemplateEvaluationPeriods} from "./TemplateEvaluationPeriods.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {CourseTemplateForm} from "./CourseTemplateForm.tsx";
import {TemplateSubjectForm} from "./TemplateSubjectForm.tsx";
import {describeSlots, divisionsOf} from "./schedule.ts";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {isNotFound} from "../../../utils/apiError.ts";

const service = CourseTemplateService.instance;

type TabKey = "subjects" | "evaluations";
const TABS: Array<{ key: TabKey; label: string; icon: string }> = [
    {key: "subjects", label: "Materias y docentes", icon: "fa-book-open"},
    {key: "evaluations", label: "Períodos de evaluación", icon: "fa-clipboard-check"},
];
const message = (error: unknown, fallback: string) =>
    typeof error === "object" && error && typeof (error as { message?: unknown }).message === "string"
        ? (error as { message: string }).message : fallback;

/** Una materia está lista cuando cada sección tiene docente y al menos una clase. */
const isPlanned = (subject: TemplateSubject, divisions: string[]) => divisions.every((division) => {
    const section = subject.sections.find((item) => item.division === division);
    return Boolean(section?.teacher && section.slots.length);
});

/**
 * Plantilla de curso: sus materias y, por sección, el docente y el horario de cada una.
 */
export const CourseTemplateDetailsPage = () => {
    const {id} = useParams<{ id: string }>();
    const {hasAuthority} = useAuthContext();
    const queryClient = useQueryClient();
    const canView = hasAuthority(AuthorityKey.COURSE_TEMPLATE_DETAILS_VIEW);
    const canEdit = hasAuthority(AuthorityKey.COURSE_TEMPLATE_EDIT);
    const canGenerate = hasAuthority(AuthorityKey.COURSE_GENERATE);
    const canChangeStatus = hasAuthority(AuthorityKey.COURSE_TEMPLATE_STATUS_UPDATE);

    const [showEdit, setShowEdit] = useState(false);
    const [editing, setEditing] = useState<{subject: TemplateSubject | null; division?: string} | null>(null);
    const [subjectToRemove, setSubjectToRemove] = useState<TemplateSubject | null>(null);
    const [removing, setRemoving] = useState(false);
    const [confirmInactivate, setConfirmInactivate] = useState(false);
    const [confirmGenerate, setConfirmGenerate] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [togglingStatus, setTogglingStatus] = useState(false);
    const [tab, setTab] = useState<TabKey>(() => {
        const saved = id ? localStorage.getItem(`course-template-tab-${id}`) : null;
        return TABS.some((item) => item.key === saved) ? saved as TabKey : "subjects";
    });

    useEffect(() => {
        if (id) localStorage.setItem(`course-template-tab-${id}`, tab);
    }, [id, tab]);

    const templateKey = [...queryKeys.courseTemplates.all, "detail", id];
    const subjectsKey = [...queryKeys.courseTemplates.all, "subjects", id];
    const templateQuery = useQuery({
        queryKey: templateKey,
        queryFn: ({signal}) => service.withSignal(signal).getOne(id),
        enabled: Boolean(id),
        meta: {errorMessage: "No se pudo cargar el curso base."},
    });
    const subjectsQuery = useQuery({
        queryKey: subjectsKey,
        queryFn: ({signal}) => service.withSignal(signal).templateSubjects(id as string),
        enabled: Boolean(id) && canView,
        meta: {errorMessage: "No se pudieron cargar las materias."},
    });
    const template = templateQuery.data;
    const subjects = useMemo(() => subjectsQuery.data ?? [], [subjectsQuery.data]);
    const divisions = useMemo(() => divisionsOf(template?.count), [template?.count]);

    const removeSubject = async () => {
        if (!subjectToRemove) return;
        setRemoving(true);
        try {
            await service.deleteTemplateSubject(subjectToRemove.id);
            await queryClient.invalidateQueries({queryKey: subjectsKey});
            setSubjectToRemove(null);
            toast.success("Materia quitada del curso base con éxito.");
        } catch (error) {
            toast.error(message(error, "No se pudo quitar la materia."));
        } finally {
            setRemoving(false);
        }
    };

    const generateCourses = async () => {
        if (!id) return;
        setGenerating(true);
        try {
            const locked = (await service.generateCourses(id))?.lockedPeriods ?? [];
            void queryClient.invalidateQueries({queryKey: queryKeys.courses.all});
            setConfirmGenerate(false);
            toast.success("Curso generado o actualizado con éxito.");
            if (locked.length) toast.info(`${locked.join(", ")} ya ${locked.length === 1 ? "está cursado y no se cambió" : "están cursados y no se cambiaron"}. Solo se actualizan los períodos nuevos.`,
                {autoClose: 9000});
        } catch (error) {
            toast.error(message(error, "No se pudo generar o actualizar el curso."));
        } finally {
            setGenerating(false);
        }
    };

    const toggleStatus = async () => {
        if (!id) return;
        setTogglingStatus(true);
        try {
            const saved = await service.updateStatus(id);
            queryClient.setQueryData(templateKey, saved);
            void queryClient.invalidateQueries({queryKey: queryKeys.courseTemplates.all});
            setConfirmInactivate(false);
            toast.success(saved.active ? "Curso base activado con éxito." : "Curso base inactivado con éxito.");
        } catch (error) {
            toast.error(message(error, "No se pudo cambiar el estado del curso base."));
        } finally {
            setTogglingStatus(false);
        }
    };

    if (templateQuery.isLoading) return <LoadingContent loading className="py-16"/>;
    if (!template || !id) {
        return templateQuery.isError && !isNotFound(templateQuery.error)
            ? <LoadError title="No se pudo cargar el curso base" error={templateQuery.error} onRetry={() => void templateQuery.refetch()}/>
            : <EmptyState title="No se encontró el curso base" description="Vuelve al listado e intenta nuevamente." icon="fa-layer-group"/>;
    }

    const title = template.name ?? template.specialization?.name ?? "Curso base";
    const active = template.active !== false;

    return <div className="space-y-4">
        <DetailHeader
            avatar={title}
            title={title}
            subtitle={[template.type ? GradeTypeLabel[template.type] : null, template.specialization?.name].filter(Boolean).join(" · ") || "Sin área especializada"}
            badges={<StatusBadge active={active}/>}
            backTo="/courses/templates"
            backLabel="Volver"
            actions={<OptionsMenu label={`Opciones de ${title}`} items={[
                {label: "Editar curso base", icon: "fa-pen", visible: canEdit, onSelect: () => setShowEdit(true)},
                {label: "Generar o actualizar curso", icon: "fa-layer-group", visible: canGenerate && active, onSelect: () => setConfirmGenerate(true)},
                {
                    label: active ? "Inactivar" : "Activar", icon: "fa-toggle-on", visible: canChangeStatus, danger: active,
                    onSelect: () => active ? setConfirmInactivate(true) : toggleStatus(),
                },
            ]}/>}
        />

        <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
            <Tabs.List aria-label="Secciones del curso base">
                {TABS.map((item) => (
                    <Tabs.Trigger key={item.key} value={item.key} icon={item.icon}>{item.label}</Tabs.Trigger>
                ))}
            </Tabs.List>

            <Tabs.Content value="subjects">
                <DetailSection title="Materias"
                               description="Cada materia con el docente, los días y el horario de cada sección."
                               actions={canEdit && <button type="button" className="btn btn-sm btn-primary" onClick={() => setEditing({subject: null})}>
                                   <i className="fa fa-plus" aria-hidden="true"/>Agregar materia
                               </button>}
                               flush>
                    <div>
                        <table className="table-shell" aria-busy={subjectsQuery.isLoading || undefined}>
                            <caption className="sr-only">Materias del curso base</caption>
                            <thead>
                            <tr>
                                <th scope="col">Materia</th>
                                <th scope="col">Sección</th>
                                <th scope="col">Docente</th>
                                <th scope="col">Horario</th>
                                {canEdit && <th scope="col"><span className="sr-only">Acciones</span></th>}
                            </tr>
                            </thead>
                            <tbody>
                            <TableState colSpan={canEdit ? 5 : 4}
                                        loading={subjectsQuery.isLoading}
                                        failed={subjectsQuery.isError && !subjectsQuery.data}
                                        error={subjectsQuery.error}
                                        onRetry={() => void subjectsQuery.refetch()}
                                        errorTitle="No se pudieron cargar las materias"
                                        empty={!subjectsQuery.isLoading && !subjectsQuery.isError && subjects.length === 0}
                                        emptyTitle="Sin materias"
                                        emptyDescription="Agrega las materias y, para cada sección, su docente, días y horario."
                                        icon="fa-book-open"/>

                            {subjects.map((subject, index) => (
                                <SubjectRows key={subject.id} subject={subject} divisions={divisions} canEdit={canEdit}
                                             last={index === subjects.length - 1}
                                             onEdit={(division) => setEditing({subject, division})}
                                             onRemove={() => setSubjectToRemove(subject)}/>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </DetailSection>
            </Tabs.Content>

            {canView && (
                <Tabs.Content value="evaluations">
                    <TemplateEvaluationPeriods templateId={id} canEdit={canEdit}/>
                </Tabs.Content>
            )}
        </Tabs>

        <LeftModal title="Editar curso base" isOpen={canEdit && showEdit} onClose={() => setShowEdit(false)}
                   className="h-full w-[min(420px,100vw)] z-[9999]">
            <CourseTemplateForm initial={template} onDone={() => setShowEdit(false)}
                                onSaved={() => void queryClient.invalidateQueries({queryKey: templateKey})}/>
        </LeftModal>

        <LeftModal title={editing?.subject ? "Editar materia" : "Agregar materia"} isOpen={canEdit && editing !== null}
                   onClose={() => setEditing(null)} className="h-full w-[min(420px,100vw)]">
            {editing !== null && (
                <TemplateSubjectForm key={`${editing.subject?.id ?? "new"}-${editing.division ?? ""}`} templateId={id} divisions={divisions}
                                     initial={editing.subject} initialDivision={editing.division}
                                     onCancel={() => setEditing(null)}
                                     onSaved={(saved, division) => {
                                         void queryClient.invalidateQueries({queryKey: subjectsKey});
                                         toast.success(`${saved.name}: sección ${division} guardada con éxito.`);
                                         setEditing(null);
                                     }}/>
            )}
        </LeftModal>

        <ConfirmDialog title="Generar o actualizar curso" isOpen={confirmGenerate}
                       description={`Se crean las secciones de ${title} que falten en el año escolar y las que ya existen se ponen al día con este curso base: materias, docentes y períodos de evaluación. Lo ya cursado no se toca: los períodos con calificaciones o que ya terminaron quedan como están, igual que las materias con notas.`}
                       confirmLabel="Generar o actualizar" tone="primary" loading={generating}
                       onConfirm={() => void generateCourses()} onCancel={() => !generating && setConfirmGenerate(false)}/>

        <ConfirmDialog title="Inactivar curso base" isOpen={confirmInactivate}
                       description={`${title} dejará de generar cursos, ni a mano ni al abrir un nuevo período. Los cursos ya generados no cambian y puedes activarlo de nuevo cuando quieras.`}
                       confirmLabel="Inactivar" loading={togglingStatus}
                       onConfirm={() => void toggleStatus()} onCancel={() => !togglingStatus && setConfirmInactivate(false)}/>

        <ConfirmDialog title="Quitar materia" isOpen={Boolean(subjectToRemove)}
                       description={`¿Quitar ${subjectToRemove?.name ?? "la materia"} de este curso base, con sus docentes y horarios? Los cursos dejarán de tenerla cuando se vuelvan a generar.`}
                       confirmLabel="Quitar" loading={removing}
                       onConfirm={() => void removeSubject()} onCancel={() => !removing && setSubjectToRemove(null)}/>
    </div>;
};

/** Materia con su plan: una fila por sección con su docente y los días y horas de clase. */
const SubjectRows = ({subject, divisions, canEdit, last, onEdit, onRemove}: {
    subject: TemplateSubject; divisions: string[]; canEdit: boolean; last: boolean;
    onEdit: (division?: string) => void; onRemove: () => void;
}) => {
    const planned = isPlanned(subject, divisions);
    const rows: Array<string | undefined> = divisions.length ? divisions : [undefined];
    return (
        <>
            {rows.map((division, index) => {
                const section = subject.sections.find((item) => item.division === division);
                return (
                    <tr key={division ?? "none"}>
                        {index === 0 && (
                            <td rowSpan={rows.length} className={last ? "!border-b-0 !align-top" : "!align-top"}>
                                <div className="min-w-[9rem] max-w-xs space-y-0.5 whitespace-normal sm:min-w-[11rem]">
                                    <p className="flex flex-wrap items-baseline gap-x-2">
                                        <strong>{subject.name}</strong>
                                        {subject.code && <span className="text-xs font-semibold text-fg-muted">{subject.code}</span>}
                                    </p>
                                    {subject.description && <p className="line-clamp-2 text-xs">{subject.description}</p>}
                                    {!planned && <p className="text-xs"><StatusDot tone="warning">Por planificar</StatusDot></p>}
                                </div>
                            </td>
                        )}
                        <td className="whitespace-nowrap">{division ? `Sección ${division}` : "—"}</td>
                        <td className="whitespace-nowrap">
                            {section?.teacher ? (
                                <span className="flex items-center gap-2">
                                    <UserAvatar name={section.teacher.name} image={section.teacher.image}/>
                                    <PermittedLink authority={AuthorityKey.USER_DETAILS_VIEW} to={`/users/${section.teacher.id}`}
                                                   className="font-semibold hover:text-[var(--accent)] hover:underline">
                                        {section.teacher.name}
                                    </PermittedLink>
                                </span>
                            ) : division ? <span className="font-semibold text-[var(--danger)]">Sin docente</span> : "—"}
                        </td>
                        <td className="whitespace-nowrap">
                            {section?.slots.length
                                ? describeSlots(section.slots).map((line) => <p key={line}>{line}</p>)
                                : division ? <span className="text-[var(--danger)]">Sin horario</span> : "—"}
                        </td>
                        {canEdit && (
                            <td className="text-right">
                                <div className="flex justify-end gap-1">
                                    {index === 0 && (
                                        <button type="button" className="table-link whitespace-nowrap" title="Quitar materia"
                                                aria-label={`Quitar ${subject.name}`} onClick={onRemove}>
                                            <i className="fa fa-trash sm:hidden" aria-hidden="true"/>
                                            <span className="max-sm:sr-only">Quitar materia</span>
                                        </button>
                                    )}
                                    {division && (
                                        <button type="button" className="table-link whitespace-nowrap" title={`Editar sección ${division}`}
                                                aria-label={`Editar ${subject.name}, sección ${division}`} onClick={() => onEdit(division)}>
                                            <i className="fa fa-pen sm:hidden" aria-hidden="true"/>
                                            <span className="max-sm:sr-only">Editar</span>
                                        </button>
                                    )}
                                </div>
                            </td>
                        )}
                    </tr>
                );
            })}
        </>
    );
};
