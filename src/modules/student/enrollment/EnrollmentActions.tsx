import {FormEvent, ReactNode, useId, useState} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {CenterModal} from "../../../components/shared/CenterModal.tsx";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
import {DatePicker} from "../../../components/io/DatePicker.tsx";
import {ErrorNotice} from "../../academic/ConfigField.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {Enrollment, EnrollmentStatus} from "../../../domain/student/Enrollment.ts";
import {EnrollmentService} from "../../../services/student/enrollment/EnrollmentService.ts";
import {apiErrorMessage} from "../../../utils/apiError.ts";
import {formatDate} from "../../../domain/billing/Invoice.ts";
import {useCurrentPeriod} from "../../../hooks/queries/useCurrentPeriod.ts";
import {OptionsMenu} from "../../../components/ui/OptionsMenu.tsx";

const service = EnrollmentService.instance;
type Action = "withdraw" | "reinstate" | "transfer" | "section";

const todayIso = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
};

const studentName = (enrollment: Enrollment) => [enrollment.student?.firstname, enrollment.student?.lastname].filter(Boolean).join(" ");

/** Datos de baja y traslado de una inscripción, para mostrar bajo el estado. */
export const EnrollmentNotes = ({enrollment}: {enrollment: Enrollment}) => (
    <>
        {enrollment.status === EnrollmentStatus.WITHDRAWN && (
            enrollment.sectionChanged ? (
                <span className="mt-1 block max-w-xs text-xs text-fg-muted">
                    {enrollment.withdrawalReason} ({formatDate(enrollment.withdrawnAt)})
                </span>
            ) : (
                <span className="mt-1 block max-w-xs text-xs text-status-danger">
                    Retirado el {formatDate(enrollment.withdrawnAt)}{enrollment.withdrawalReason ? `: ${enrollment.withdrawalReason}` : ""}
                </span>
            )
        )}
        {enrollment.transferredFrom && (
            <span className="mt-1 block max-w-xs text-xs text-fg-muted">
                Traslado desde {enrollment.transferredFrom}{enrollment.transferNotes ? ` (${enrollment.transferNotes})` : ""}
            </span>
        )}
    </>
);

type ModalProps = {
    disabled?: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    /** Los formularios de datos van en el panel lateral; las decisiones cortas, en una ventana. */
    panel?: boolean;
    request: () => Promise<unknown>;
    /** Validación previa; devuelve el mensaje de error o null. */
    validate?: () => string | null;
    successMessage: string;
    children: ReactNode;
    onClose: () => void;
};

/** Marco común de los modales: envío, carga, error de la API y refresco de listas. */
const ActionModal = ({title, description, confirmLabel, danger, panel, request, validate, successMessage, children, onClose, disabled}: ModalProps) => {
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);
    const mutation = useMutation({
        mutationFn: request,
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({queryKey: queryKeys.enrollments.all}),
                queryClient.invalidateQueries({queryKey: queryKeys.students.all}),
            ]);
            toast.success(successMessage);
            onClose();
        },
        onError: (failure) => setError(apiErrorMessage(failure, "No se pudo completar la acción.")),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const invalid = validate?.() ?? null;
        setError(invalid);
        if (!invalid) mutation.mutate();
    };
    const close = () => !mutation.isPending && onClose();

    if (panel) return (
        <LeftModal title={title} isOpen className="h-full w-[min(420px,100vw)]" onClose={close}>
            <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={submit}>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon="fa-right-left">{description}</FormIntro>
                    {error && <ErrorNotice>{error}</ErrorNotice>}
                    {children}
                </div>
                <FormFooter onCancel={close} submitLabel={confirmLabel} pending={mutation.isPending} disabled={disabled}/>
            </form>
        </LeftModal>
    );

    return (
        <CenterModal title={title} description={description} isOpen className="max-w-lg" onClose={close}>
            <form noValidate className="space-y-4" onSubmit={submit}>
                {error && <ErrorNotice>{error}</ErrorNotice>}
                {children}
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={mutation.isPending} onClick={close}>Cancelar</button>
                    <button type="submit" className={`btn btn-sm ${danger ? "btn-danger" : "btn-primary"}`} disabled={mutation.isPending || disabled} aria-busy={mutation.isPending}>
                        {mutation.isPending ? "Procesando..." : confirmLabel}
                    </button>
                </div>
            </form>
        </CenterModal>
    );
};

const WithdrawModal = ({enrollment, onClose}: {enrollment: Enrollment; onClose: () => void}) => {
    const id = useId();
    const [date, setDate] = useState(todayIso());
    const [reason, setReason] = useState("");
    const trimmed = reason.trim();
    return (
        <ActionModal
            title="Retirar estudiante"
            description={`${studentName(enrollment)} sale de ${enrollment.course.name} ${enrollment.course.division ?? ""}. Podrás reintegrarlo después.`}
            confirmLabel="Retirar"
            danger
            successMessage="Estudiante retirado del curso con éxito."
            validate={() => !date ? "La fecha de retiro es obligatoria." : !trimmed ? "El motivo del retiro es obligatorio." : null}
            request={() => service.withdraw(enrollment.id, {date, reason: trimmed})}
            onClose={onClose}>
            <DatePicker label="Fecha de retiro (primer día fuera)*" value={date} required
                        min={enrollment.date?.slice(0, 10)} max={todayIso()} onChange={setDate}
                        helper="Entre la fecha de inscripción y hoy, dentro del año escolar."/>
            <div>
                <label htmlFor={id} className="form-label">Motivo<span aria-hidden="true">*</span></label>
                <textarea id={id} className="textarea w-full" rows={3} maxLength={255} value={reason} autoFocus aria-required
                          onChange={(event) => setReason(event.target.value)}/>
                <p className="mt-1 text-xs text-fg-muted">{reason.length}/255</p>
            </div>
        </ActionModal>
    );
};

const ReinstateModal = ({enrollment, onClose}: {enrollment: Enrollment; onClose: () => void}) => {
    const id = useId();
    const [note, setNote] = useState("");
    return (
        <ActionModal
            title="Reintegrar estudiante"
            description={`${studentName(enrollment)} vuelve a ${enrollment.course.name} ${enrollment.course.division ?? ""} con fecha de hoy.`}
            confirmLabel="Reintegrar"
            successMessage="Estudiante reintegrado al curso con éxito."
            request={() => service.reinstate(enrollment.id, {note: note.trim() || undefined})}
            onClose={onClose}>
            <div>
                <label htmlFor={id} className="form-label">Nota (opcional)</label>
                <textarea id={id} className="textarea w-full" rows={3} maxLength={255} value={note} autoFocus
                          onChange={(event) => setNote(event.target.value)}/>
            </div>
        </ActionModal>
    );
};

const TransferModal = ({enrollment, onClose}: {enrollment: Enrollment; onClose: () => void}) => {
    const originId = useId();
    const notesId = useId();
    const [origin, setOrigin] = useState(enrollment.transferredFrom ?? "");
    const [notes, setNotes] = useState(enrollment.transferNotes ?? "");
    return (
        <ActionModal
            panel
            title={enrollment.transferredFrom ? "Editar traslado" : "Registrar traslado"}
            description={`Centro de origen de ${studentName(enrollment)}.`}
            confirmLabel="Guardar"
            successMessage="Traslado registrado con éxito."
            validate={() => origin.trim() ? null : "El centro de origen es obligatorio."}
            request={() => service.registerTransfer(enrollment.id, {transferredFrom: origin.trim(), notes: notes.trim() || undefined})}
            onClose={onClose}>
            <div>
                <label htmlFor={originId} className="form-label">Centro de origen<span aria-hidden="true">*</span></label>
                <input id={originId} className="input input-sm w-full" maxLength={150} value={origin} autoFocus aria-required
                       onChange={(event) => setOrigin(event.target.value)}/>
            </div>
            <div>
                <label htmlFor={notesId} className="form-label">Notas (opcional)</label>
                <textarea id={notesId} className="textarea w-full" rows={3} maxLength={500} value={notes}
                          onChange={(event) => setNotes(event.target.value)}/>
                <p className="mt-1 text-xs text-fg-muted">{notes.length}/500</p>
            </div>
        </ActionModal>
    );
};

const SectionModal = ({enrollment, onClose}: {enrollment: Enrollment; onClose: () => void}) => {
    const sectionId = useId();
    const reasonId = useId();
    const [courseId, setCourseId] = useState("");
    const [reason, setReason] = useState("");
    const enrolledOn = enrollment.date.slice(0, 10);
    // Antes de que empiecen las clases la inscripción puede tener fecha posterior a hoy
    const latest = todayIso() < enrolledOn ? enrolledOn : todayIso();
    const [date, setDate] = useState(latest);
    const sections = useQuery({
        queryKey: [...queryKeys.enrollments.all, "sections", enrollment.id],
        queryFn: ({signal}) => service.withSignal(signal).sections(enrollment.id),
        meta: {silent: true},
    });
    return (
        <ActionModal
            title="Cambiar de sección"
            description={`${studentName(enrollment)} está en ${enrollment.course.name} ${enrollment.course.division ?? ""}. Pasa con sus notas y excusas, sin facturar de nuevo.`}
            confirmLabel="Cambiar"
            successMessage="Estudiante cambiado de sección con éxito."
            disabled={!sections.data?.length}
            validate={() => courseId ? null : "Elige la sección."}
            request={() => service.changeSection(enrollment.id, {courseId: Number(courseId), date, reason: reason.trim() || undefined})}
            onClose={onClose}>
            {sections.isError && <ErrorNotice>{apiErrorMessage(sections.error, "No se pudieron cargar las secciones.")}</ErrorNotice>}
            {sections.data?.length === 0 && <p className="text-sm text-fg-muted">No hay otra sección activa de este curso.</p>}
            <div>
                <label htmlFor={sectionId} className="form-label">Nueva sección<span aria-hidden="true">*</span></label>
                <select id={sectionId} className="select select-sm w-full" value={courseId} disabled={!sections.data?.length} aria-required
                        onChange={(event) => setCourseId(event.target.value)}>
                    <option value="">{sections.isLoading ? "Cargando..." : "Elige…"}</option>
                    {sections.data?.map((course) => (
                        <option key={course.id} value={course.id}>{[course.name, course.division].filter(Boolean).join(" ")}</option>
                    ))}
                </select>
            </div>
            <DatePicker label="Fecha del cambio*" value={date} required min={enrolledOn} max={latest} onChange={setDate}/>
            <div>
                <label htmlFor={reasonId} className="form-label">Motivo (opcional)</label>
                <textarea id={reasonId} className="textarea w-full" rows={2} maxLength={200} value={reason}
                          onChange={(event) => setReason(event.target.value)}/>
            </div>
        </ActionModal>
    );
};

/** Retirar, reintegrar, cambiar de sección y registrar traslado de una inscripción, según el estado y los permisos. */
export const EnrollmentActions = ({enrollment}: {enrollment: Enrollment}) => {
    const {hasAuthority} = useAuthContext();
    const [action, setAction] = useState<Action | null>(null);
    const withdrawn = enrollment.status === EnrollmentStatus.WITHDRAWN;
    const canWithdraw = hasAuthority(AuthorityKey.ENROLLMENT_WITHDRAW);
    const canTransfer = hasAuthority(AuthorityKey.ENROLLMENT_CREATE) && !withdrawn;
    const {data: period} = useCurrentPeriod({enabled: canTransfer, silent: true});
    const canChangeSection = canTransfer && period?.id === enrollment.period?.id;
    // La fila que dejó un cambio de sección no se reintegra: se vuelve con otro cambio
    const canReinstate = canWithdraw && withdrawn && !enrollment.sectionChanged;
    if (!canWithdraw && !canTransfer) return null;
    const close = () => setAction(null);

    return (
        <div className="flex justify-end">
            <OptionsMenu label={`Opciones de la inscripción de ${studentName(enrollment)}`} items={[
                {label: "Cambiar sección", icon: "fa-right-left", visible: canChangeSection, onSelect: () => setAction("section")},
                {label: "Reintegrar", icon: "fa-rotate-left", visible: canReinstate, onSelect: () => setAction("reinstate")},
                {
                    label: enrollment.transferredFrom ? "Editar traslado" : "Registrar traslado", icon: "fa-school",
                    visible: canTransfer, onSelect: () => setAction("transfer"),
                },
                {label: "Retirar", icon: "fa-user-minus", danger: true, visible: canWithdraw && !withdrawn, onSelect: () => setAction("withdraw")},
            ]}/>
            {action === "withdraw" && <WithdrawModal enrollment={enrollment} onClose={close}/>}
            {action === "reinstate" && <ReinstateModal enrollment={enrollment} onClose={close}/>}
            {action === "transfer" && <TransferModal enrollment={enrollment} onClose={close}/>}
            {action === "section" && <SectionModal enrollment={enrollment} onClose={close}/>}
        </div>
    );
};
