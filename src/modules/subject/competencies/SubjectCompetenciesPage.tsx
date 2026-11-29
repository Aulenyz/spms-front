import {useMemo, useState} from "react";
import {Link, useParams, useSearchParams} from "react-router-dom";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {SurfaceCard} from "../../../components/ui/surfaces/SurfaceCard.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {CenterModal} from "../../../components/shared/CenterModal.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {GradeLevel} from "../../../domain/model/academic/Academic.ts";
import {SpecificCompetency} from "../../../domain/model/academic/Curriculum.ts";
import {CurriculumService} from "../../../services/academic/CurriculumService.ts";
import {EvaluationSchemeService} from "../../../services/academic/EvaluationSchemeService.ts";
import {SubjectService} from "../../../services/course/SubjectService.ts";
import {apiErrorCode, apiErrorMessage} from "../../../utils/apiError.ts";
import {useGradeLevels} from "../../academic/useAcademicCatalog.ts";
import {ErrorNotice, FormSkeleton} from "../../academic/ConfigField.tsx";
import {EVALUATION_SCHEMES_KEY} from "../../academic/evaluationSchemeConstants.ts";
import {CompetencyForm} from "./CompetencyForm.tsx";
import {competencyKeys} from "./competencyConstants.ts";

const curriculum = CurriculumService.instance;
const subjects = SubjectService.instance;

const byPosition = (a: SpecificCompetency, b: SpecificCompetency) =>
    (a.position ?? 999) - (b.position ?? 999) || a.id - b.id;

export const SubjectCompetenciesPage = () => {
    const {id} = useParams<{ id: string }>();
    const [searchParams, setSearchParams] = useSearchParams();
    const {hasAuthority} = useAuthContext();
    const canEdit = hasAuthority(AuthorityKey.CURRICULUM_EDIT);
    const queryClient = useQueryClient();
    const [editing, setEditing] = useState<SpecificCompetency | "new" | null>(null);
    const [deleting, setDeleting] = useState<SpecificCompetency | null>(null);
    const [busy, setBusy] = useState(false);

    const subjectQuery = useQuery({
        queryKey: ["subjects", "detail", id],
        queryFn: ({signal}) => subjects.withSignal(signal).getOne(id),
        enabled: Boolean(id),
        meta: {silent: true},
    });
    const gradeLevelsQuery = useGradeLevels();
    const gradeLevels = useMemo(
        () => [...(gradeLevelsQuery.data ?? [])].sort((a, b) => a.educationLevelId - b.educationLevelId || a.ordinal - b.ordinal),
        [gradeLevelsQuery.data],
    );
    const requestedGrade = Number(searchParams.get("grade"));
    const gradeLevel: GradeLevel | undefined = gradeLevels.find((item) => item.id === requestedGrade) ?? gradeLevels[0];

    const competenciesQuery = useQuery({
        queryKey: competencyKeys.list(id ?? "", gradeLevel?.id ?? null),
        queryFn: ({signal}) => curriculum.withSignal(signal).competencies(id as string, gradeLevel?.id),
        enabled: Boolean(id && gradeLevel),
        meta: {silent: true},
    });
    const fundamentalQuery = useQuery({
        queryKey: competencyKeys.fundamental,
        queryFn: ({signal}) => curriculum.withSignal(signal).fundamentalCompetencies(),
        staleTime: 60 * 60 * 1000,
        meta: {silent: true},
    });
    const schemesQuery = useQuery({
        queryKey: EVALUATION_SCHEMES_KEY,
        queryFn: ({signal}) => EvaluationSchemeService.instance.withSignal(signal).list(),
        meta: {silent: true},
    });
    const scheme = schemesQuery.data?.find((item) => item.educationLevel.id === gradeLevel?.educationLevelId);
    const groupWeights = scheme?.formulaType === "WEIGHTED_COMPETENCY_GROUPS" ? scheme.groupWeights ?? [] : [];

    const competencies = useMemo(() => [...(competenciesQuery.data ?? [])].sort(byPosition), [competenciesQuery.data]);
    const defaults = competencies.filter((item) => item.isDefault);
    const regular = competencies.filter((item) => !item.isDefault);
    const groupCounts = useMemo(() => {
        const counts = new Map<number, number>();
        regular.filter((item) => item.active).forEach((item) => counts.set(item.weightGroup ?? 1, (counts.get(item.weightGroup ?? 1) ?? 0) + 1));
        return counts;
    }, [regular]);

    const refresh = () => queryClient.invalidateQueries({queryKey: competencyKeys.all});
    const groupLabel = (group?: number | null) => {
        const rule = groupWeights[(group ?? 1) - 1];
        return rule ? `Grupo ${group ?? 1} · ${rule.weight}%` : `Grupo ${group ?? 1}`;
    };
    const groupHint = groupWeights.length
        ? `Grupos del esquema: ${groupWeights.map((rule, index) => `${index + 1} = ${rule.weight}% (${rule.competencies} CE)`).join(", ")}.`
        : undefined;

    const move = async (item: SpecificCompetency, delta: -1 | 1) => {
        const from = regular.findIndex((candidate) => candidate.id === item.id);
        const to = from + delta;
        if (from < 0 || to < 0 || to >= regular.length || busy) return;
        const next = [...regular];
        [next[from], next[to]] = [next[to], next[from]];
        setBusy(true);
        try {
            for (const [index, candidate] of next.entries()) {
                if (candidate.position === index + 1) continue;
                await curriculum.updateCompetency(candidate.id, {
                    fundamentalCompetencyId: candidate.fundamentalCompetency?.id ?? null,
                    code: candidate.code,
                    description: candidate.description,
                    position: index + 1,
                    weightGroup: candidate.weightGroup ?? 1,
                    active: candidate.active,
                });
            }
        } catch (error) {
            toast.error(apiErrorMessage(error, "No se pudo cambiar el orden."));
        } finally {
            await refresh();
            setBusy(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleting) return;
        setBusy(true);
        try {
            await curriculum.deleteCompetency(deleting.id);
            toast.success("Competencia eliminada.");
            setDeleting(null);
            await refresh();
        } catch (error) {
            const inUse = apiErrorCode(error) === "COMPETENCY_IN_USE";
            toast.error(inUse
                ? "La competencia ya tiene notas y no se puede eliminar. Desactívala para que deje de salir en la planilla."
                : apiErrorMessage(error, "No se pudo eliminar la competencia."));
            if (inUse) setDeleting(null);
        } finally {
            setBusy(false);
        }
    };

    const subjectName = subjectQuery.data?.name ?? competencies[0]?.subject.name;

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración académica"
                title={subjectName ? `Competencias de ${subjectName}` : "Competencias específicas"}
                description="Competencias específicas (CE) que los docentes califican en cada período. Se definen por materia y grado."
                actions={<Link to="/subjects/list" className="btn btn-sm"><i className="fa fa-arrow-left me-2" aria-hidden="true"/>Materias</Link>}
            />

            {subjectQuery.isError && <ErrorNotice onRetry={() => void subjectQuery.refetch()}>{apiErrorMessage(subjectQuery.error, "No se pudo cargar la materia.")}</ErrorNotice>}

            <SurfaceCard
                title="Competencias del grado"
                actions={<>
                    <label className="flex items-center gap-2 text-sm text-fg-secondary">
                        <span>Grado</span>
                        <select className="select select-sm" value={gradeLevel?.id ?? ""} disabled={!gradeLevels.length}
                                onChange={(event) => setSearchParams({grade: event.target.value}, {replace: true})}>
                            {gradeLevels.map((item) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </label>
                    {canEdit && gradeLevel && (
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => setEditing("new")}>
                            <i className="fa fa-plus me-2" aria-hidden="true"/>Nueva competencia
                        </button>
                    )}
                </>}
            >
                {gradeLevelsQuery.isError ? (
                    <ErrorNotice onRetry={() => void gradeLevelsQuery.refetch()}>{apiErrorMessage(gradeLevelsQuery.error, "No se pudieron cargar los grados.")}</ErrorNotice>
                ) : gradeLevelsQuery.isPending || competenciesQuery.isPending && Boolean(gradeLevel) ? (
                    <FormSkeleton rows={4}/>
                ) : competenciesQuery.isError ? (
                    <ErrorNotice onRetry={() => void competenciesQuery.refetch()}>{apiErrorMessage(competenciesQuery.error, "No se pudieron cargar las competencias.")}</ErrorNotice>
                ) : !gradeLevel ? (
                    <EmptyState icon="fa-graduation-cap" title="No hay grados configurados" description="Configura los niveles y grados del colegio para definir competencias."/>
                ) : (
                    <div className="space-y-4">
                        {scheme?.formulaType === "QUALITATIVE" && (
                            <p role="status" className="rounded-xl border border-line bg-status-info-soft px-4 py-3 text-sm text-fg">
                                El nivel {scheme.educationLevel.name} se evalúa de forma cualitativa: sus planillas no usan notas por competencia.
                            </p>
                        )}
                        {groupWeights.length > 0 && (
                            <ul className="flex flex-wrap gap-2 text-xs" aria-label="Cupo por grupo de peso">
                                {groupWeights.map((rule, index) => {
                                    const count = groupCounts.get(index + 1) ?? 0;
                                    const ok = count === rule.competencies;
                                    return (
                                        <li key={index} className={`rounded-full border px-3 py-1 font-semibold ${ok ? "border-status-success text-status-success" : "border-status-warning text-status-warning"}`}>
                                            <i className={`fa ${ok ? "fa-check" : "fa-triangle-exclamation"} me-1`} aria-hidden="true"/>
                                            Grupo {index + 1} ({rule.weight}%): {count} de {rule.competencies} CE
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {defaults.length > 0 && regular.length === 0 && (
                            <p role="status" className="rounded-xl border border-line bg-surface-muted px-4 py-3 text-sm text-fg-secondary">
                                Esta materia usa la competencia General que crea el sistema. Cuando crees competencias propias, la planilla dejará de usarla.
                            </p>
                        )}
                        {competencies.length === 0 ? (
                            <EmptyState icon="fa-list-check" title="Aún no hay competencias para este grado"
                                        description={canEdit ? "Crea la primera competencia; mientras tanto la planilla usa una competencia General." : "La planilla usa una competencia General hasta que se definan competencias."}/>
                        ) : (
                            <div className="overflow-x-auto" role="region" aria-label="Competencias específicas" tabIndex={0}>
                                <table className="table-shell w-full">
                                    <caption className="sr-only">Competencias específicas de {subjectName ?? "la materia"} en {gradeLevel.name}</caption>
                                    <thead>
                                    <tr>
                                        <th scope="col">Orden</th>
                                        <th scope="col">Código</th>
                                        <th scope="col">Descripción</th>
                                        <th scope="col">Competencia fundamental</th>
                                        <th scope="col">Peso</th>
                                        <th scope="col">Estado</th>
                                        {canEdit && <th scope="col">Acciones</th>}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {competencies.map((item) => {
                                        const index = regular.findIndex((candidate) => candidate.id === item.id);
                                        return (
                                            <tr key={item.id} className={item.active ? undefined : "opacity-60"}>
                                                <td className="tabular-nums">{item.isDefault ? "-" : item.position}</td>
                                                <td className="font-semibold">{item.code}</td>
                                                <td className="max-w-md whitespace-normal">{item.description}</td>
                                                <td>{item.fundamentalCompetency?.name ?? "-"}</td>
                                                <td>{item.isDefault ? "-" : groupLabel(item.weightGroup)}</td>
                                                <td>
                                                    {item.isDefault ? <span className="detail-badge">Por defecto</span>
                                                        : <span className={item.active ? "detail-badge detail-badge-success" : "detail-badge detail-badge-muted"}>{item.active ? "Activa" : "Inactiva"}</span>}
                                                </td>
                                                {canEdit && (
                                                    <td>
                                                        {item.isDefault ? <span className="text-xs text-fg-muted">No editable</span> : (
                                                            <div className="flex items-center gap-1">
                                                                <button type="button" className="icon-button" disabled={busy || index === 0}
                                                                        aria-label={`Subir ${item.code}`} title="Subir" onClick={() => void move(item, -1)}>
                                                                    <i className="fa fa-arrow-up" aria-hidden="true"/>
                                                                </button>
                                                                <button type="button" className="icon-button" disabled={busy || index === regular.length - 1}
                                                                        aria-label={`Bajar ${item.code}`} title="Bajar" onClick={() => void move(item, 1)}>
                                                                    <i className="fa fa-arrow-down" aria-hidden="true"/>
                                                                </button>
                                                                <button type="button" className="icon-button" aria-label={`Editar ${item.code}`} title="Editar" onClick={() => setEditing(item)}>
                                                                    <i className="fa fa-pen" aria-hidden="true"/>
                                                                </button>
                                                                <button type="button" className="icon-button" aria-label={`Eliminar ${item.code}`} title="Eliminar" onClick={() => setDeleting(item)}>
                                                                    <i className="fa fa-trash text-status-danger" aria-hidden="true"/>
                                                                </button>
                                                            </div>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </SurfaceCard>

            <CenterModal title={editing === "new" ? "Nueva competencia" : "Editar competencia"} description={gradeLevel?.name}
                         isOpen={canEdit && editing !== null && Boolean(gradeLevel)} className="max-w-lg" onClose={() => setEditing(null)}>
                {gradeLevel && editing && (
                    <CompetencyForm
                        key={editing === "new" ? "new" : editing.id}
                        subjectId={Number(id)}
                        gradeLevelId={gradeLevel.id}
                        initial={editing === "new" ? null : editing}
                        siblings={competencies}
                        fundamentalCompetencies={fundamentalQuery.data ?? []}
                        groupHint={groupHint}
                        onCancel={() => setEditing(null)}
                        onSaved={() => {
                            setEditing(null);
                            void refresh();
                        }}
                    />
                )}
            </CenterModal>

            <CenterModal title="Eliminar competencia" isOpen={canEdit && deleting !== null} className="max-w-md" onClose={() => !busy && setDeleting(null)}>
                <p className="text-sm text-fg-secondary">
                    Se eliminará la competencia <strong className="text-fg">{deleting?.code}</strong>. Si ya tiene notas no se podrá eliminar: desactívala en su lugar.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={busy} onClick={() => setDeleting(null)}>Cancelar</button>
                    <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => void confirmDelete()}>
                        {busy ? "Eliminando..." : "Eliminar"}
                    </button>
                </div>
            </CenterModal>
        </div>
    );
};
