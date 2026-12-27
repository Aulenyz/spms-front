import {useEffect, useState} from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {StudentService} from "../../../services/student/StudentService.ts";
import {Guardian, RelationshipLabel, StudentGuardian} from "../../../domain/student/Guardian.ts";
import {PersonRef} from "../../../domain/billing/Invoice.ts";
import {GuardianForm} from "../../student/guardians/GuardianForm.tsx";

const studentGuardiansKey = (studentId?: number) => ["students", "guardians", studentId ?? null] as const;

type Props = {
    student: PersonRef;
    payerId?: number;
    onPayer: (guardian: Guardian | undefined) => void;
};

/**
 * Representantes del estudiante: se cargan los que ya tiene, se pueden agregar varios (nuevos o ya
 * registrados en el colegio, buscándolos por cédula) y se elige quién paga. Es obligatorio.
 */
export const GuardiansStep = ({student, payerId, onPayer}: Props) => {
    const queryClient = useQueryClient();
    const [adding, setAdding] = useState(false);

    const guardiansQuery = useQuery({
        queryKey: studentGuardiansKey(student.id),
        queryFn: () => StudentService.instance.guardians(student.id),
        meta: {errorMessage: "No se pudieron cargar los representantes."},
    });
    const guardians: StudentGuardian[] = guardiansQuery.data ?? [];

    // Si ya tiene representantes, el primero paga por defecto; si no tiene, se abre el formulario.
    useEffect(() => {
        if (!guardiansQuery.data) return;
        if (guardiansQuery.data.length === 0) setAdding(true);
        else if (!payerId || !guardiansQuery.data.some((item) => item.guardian.id === payerId)) onPayer(guardiansQuery.data[0].guardian);
    }, [guardiansQuery.data, payerId, onPayer]);

    const saved = (list: StudentGuardian[], documentId: string) => {
        queryClient.setQueryData(studentGuardiansKey(student.id), list);
        const added = list.find((item) => item.guardian.document === documentId);
        if (added) onPayer(added.guardian);
        setAdding(false);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-base font-bold" style={{color: "var(--text-primary)"}}>Representantes de {student.name}</h3>
                    <p className="text-xs" style={{color: "var(--text-tertiary)"}}>Obligatorio. Elige quién paga; puede tener varios.</p>
                </div>
                {!adding && (
                    <button type="button" className="btn btn-sm" onClick={() => setAdding(true)}>
                        <i className="fa fa-user-plus"/>Agregar representante
                    </button>
                )}
            </div>

            {guardiansQuery.isPending ? (
                <p className="text-sm" style={{color: "var(--text-secondary)"}}><i className="fa fa-spinner fa-spin me-2"/>Cargando representantes…</p>
            ) : guardians.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Quién paga">
                    {guardians.map(({guardian, relationship}) => {
                        const selected = guardian.id === payerId;
                        return (
                            <button key={guardian.id} type="button" role="radio" aria-checked={selected} onClick={() => onPayer(guardian)}
                                    className="flex items-center gap-3 rounded-2xl border p-3 text-left transition"
                                    style={{borderColor: selected ? "var(--accent)" : "var(--border-soft)", background: selected ? "var(--accent-soft)" : "var(--surface)"}}>
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                                      style={{background: "var(--surface-muted)", color: "var(--text-secondary)"}}>
                                    {guardian.firstname[0]}{guardian.lastname[0]}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <strong className="block truncate text-sm" style={{color: "var(--text-primary)"}}>{guardian.firstname} {guardian.lastname}</strong>
                                    <span className="block truncate text-xs" style={{color: "var(--text-tertiary)"}}>
                                        {RelationshipLabel[relationship] ?? relationship} · {guardian.document}{guardian.phone && ` · ${guardian.phone}`}
                                    </span>
                                </span>
                                <span className="text-xs font-semibold" style={{color: selected ? "var(--accent)" : "var(--text-tertiary)"}}>
                                    {selected ? <><i className="fa fa-circle-check me-1"/>Paga</> : "Elegir"}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {adding && (
                <div className="space-y-4 rounded-2xl border p-4" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}>
                    <h4 className="text-sm font-bold" style={{color: "var(--text-primary)"}}>Agregar representante</h4>
                    <GuardianForm studentId={student.id} onSaved={saved}
                                  onCancel={guardians.length > 0 ? () => setAdding(false) : undefined}/>
                </div>
            )}
        </div>
    );
};
