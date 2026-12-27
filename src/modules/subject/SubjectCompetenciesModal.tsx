import {FormEvent, useState} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {ConfirmDialog} from "../../components/overlay/ConfirmDialog.tsx";
import {FilterDropdown} from "../../components/ui/data/FilterBar.tsx";
import {EmptyState} from "../../components/ui/feedback/EmptyState.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {Competency, CompetencyUpdate} from "../../domain/model/academic/Competency.ts";
import {Subject} from "../../domain/model/course/Subject.ts";
import {CompetencyService} from "../../services/academic/CompetencyService.ts";
import {apiErrorDetail, apiErrorMessage} from "../../utils/apiError.ts";
import {ConfigField, ErrorNotice, FormSkeleton} from "../academic/ConfigField.tsx";
import {useGradeLevels} from "../academic/useAcademicCatalog.ts";

const service = CompetencyService.instance;
const KEY = ["academic", "competencies"] as const;
const CODE = /^[A-Za-z0-9._-]+$/;

const validate = (values: CompetencyUpdate): string => {
    if (!CODE.test(values.code.trim())) return "El código solo admite letras, números, punto, guion y guion bajo.";
    if (!values.description.trim()) return "La descripción es obligatoria.";
    if (!Number.isInteger(values.position) || values.position < 1 || values.position > 99) return "El orden va de 1 a 99.";
    if (!Number.isInteger(values.weightGroup) || values.weightGroup < 1 || values.weightGroup > 9) return "El grupo va de 1 a 9.";
    return "";
};

const EditForm = ({competency, onClose}: {competency: Competency; onClose: () => void}) => {
    const queryClient = useQueryClient();
    const [values, setValues] = useState<CompetencyUpdate>({
        code: competency.code, description: competency.description, position: competency.position,
        weightGroup: competency.weightGroup, active: competency.active,
    });
    const [error, setError] = useState("");
    const [confirming, setConfirming] = useState(false);
    const set = <K extends keyof CompetencyUpdate>(key: K, value: CompetencyUpdate[K]) => setValues((current) => ({...current, [key]: value}));
    const save = useMutation({
        mutationFn: () => service.save(competency.id, {...values, code: values.code.trim(), description: values.description.trim()}),
        onSuccess: async () => {
            await queryClient.invalidateQueries({queryKey: KEY});
            toast.success("Competencia actualizada con éxito.");
            onClose();
        },
        onError: (failure) => setError(apiErrorDetail(failure, "No se pudo guardar la competencia.")),
    });
    const submit = (event: FormEvent) => {
        event.preventDefault();
        const invalid = validate(values);
        setError(invalid);
        if (invalid) return;
        if (competency.active && !values.active) setConfirming(true);
        else save.mutate();
    };

    return (
        <>
            <form noValidate onSubmit={submit} className="space-y-3 rounded-xl border border-line bg-surface-muted p-3">
                {error && <ErrorNotice>{error}</ErrorNotice>}
                <div className="grid gap-3 sm:grid-cols-3">
                    <ConfigField label="Código" required>
                        <input className="input input-sm w-full" maxLength={20} autoFocus value={values.code}
                               onChange={(event) => set("code", event.target.value)}/>
                    </ConfigField>
                    <ConfigField label="Orden" required>
                        <input type="number" min={1} max={99} className="input input-sm w-full" value={values.position || ""}
                               onChange={(event) => set("position", Number(event.target.value))}/>
                    </ConfigField>
                    <ConfigField label="Grupo" required>
                        <input type="number" min={1} max={9} className="input input-sm w-full" value={values.weightGroup || ""}
                               onChange={(event) => set("weightGroup", Number(event.target.value))}/>
                    </ConfigField>
                </div>
                <ConfigField label="Descripción" required>
                    <textarea className="textarea w-full" rows={3} maxLength={500} value={values.description}
                              onChange={(event) => set("description", event.target.value)}/>
                </ConfigField>
                <label className="flex items-center gap-2 text-sm text-fg">
                    <input type="checkbox" className="checkbox checkbox-sm" checked={values.active}
                           onChange={(event) => set("active", event.target.checked)}/>
                    Activa (se usa en las planillas)
                </label>
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={save.isPending} onClick={onClose}>Cancelar</button>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={save.isPending} aria-busy={save.isPending}>
                        {save.isPending ? "Guardando..." : "Guardar"}
                    </button>
                </div>
            </form>
            <ConfirmDialog isOpen={confirming} title="Inactivar competencia"
                           description={`${competency.code} dejará de usarse en las planillas de notas. Puedes activarla de nuevo.`}
                           confirmLabel="Inactivar"
                           onConfirm={() => {
                               setConfirming(false);
                               save.mutate();
                           }}
                           onCancel={() => setConfirming(false)}/>
        </>
    );
};

/** Competencias de una materia por grado, con su corrección para quien puede editar el currículo. */
export const SubjectCompetenciesModal = ({subject, onClose}: {subject: Subject; onClose: () => void}) => {
    const {hasAuthority} = useAuthContext();
    const canEdit = hasAuthority(AuthorityKey.CURRICULUM_EDIT);
    const [gradeLevelId, setGradeLevelId] = useState<number | undefined>();
    const [editing, setEditing] = useState<number | null>(null);
    const grades = useGradeLevels();
    const query = useQuery({
        queryKey: [...KEY, subject.id, gradeLevelId ?? null],
        queryFn: ({signal}) => service.withSignal(signal).bySubject(subject.id!, gradeLevelId),
        meta: {silent: true},
    });

    const gradeOptions = [
        {value: "", description: "Todos los grados"},
        ...(grades.data ?? []).map((grade) => ({value: String(grade.id), description: grade.name})),
    ];

    return (
        <LeftModal title={`Competencias de ${subject.name}`} isOpen className="w-[min(620px,100vw)]" onClose={onClose}>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                <p className="text-sm text-fg-secondary">Competencias específicas que usan las planillas de notas.</p>
                <FilterDropdown text="Grado" value={gradeLevelId ? String(gradeLevelId) : ""} options={gradeOptions} wide
                                onChange={(value) => {
                                    setGradeLevelId(Number(value) || undefined);
                                    setEditing(null);
                                }}/>
                {query.isPending ? <FormSkeleton rows={3}/>
                    : query.isError ? <ErrorNotice onRetry={() => void query.refetch()}>{apiErrorMessage(query.error, "No se pudieron cargar las competencias.")}</ErrorNotice>
                    : !query.data.length ? <EmptyState icon="fa-list-check" title="Sin competencias configuradas" description="Las planillas usan la competencia General."/>
                    : (
                        <ul className="space-y-2">
                            {query.data.map((competency) => (
                                <li key={competency.id}>
                                    {editing === competency.id ? <EditForm competency={competency} onClose={() => setEditing(null)}/> : (
                                        <div className="flex items-start justify-between gap-3 rounded-xl border border-line p-3">
                                            <div className="min-w-0 text-sm">
                                                <p className="font-semibold text-fg">
                                                    {competency.isDefault ? "General" : competency.code} · {competency.gradeLevel.name}
                                                </p>
                                                <p className="text-fg-secondary">{competency.description}</p>
                                                <p className="text-xs text-fg-muted">
                                                    Orden {competency.position} · Grupo {competency.weightGroup}{!competency.active && " · Inactiva"}
                                                </p>
                                            </div>
                                            {canEdit && !competency.isDefault && (
                                                <button type="button" className="btn btn-xs shrink-0" onClick={() => setEditing(competency.id)}
                                                        aria-label={`Editar ${competency.code} de ${competency.gradeLevel.name}`}>
                                                    <i className="fa fa-pen me-1" aria-hidden="true"/>Editar
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
            </div>
        </LeftModal>
    );
};
