import {FormEvent, useRef, useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {Button} from "../../../components/ui/Button.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
import {Guardian, GuardianFormValues, Relationship, RelationshipLabel, StudentGuardian} from "../../../domain/student/Guardian.ts";
import {GuardianService} from "../../../services/student/guardian/GuardianService.ts";
import {StudentService} from "../../../services/student/StudentService.ts";
import {apiErrorCode, apiErrorDetail, apiErrorDetails, isNotFound} from "../../../utils/apiError.ts";

const EMPTY = {document: "", firstname: "", lastname: "", phone: "", email: "", relationship: "" as Relationship | ""};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOCUMENT = /^[\p{L}\p{N} -]+$/u;

type Lookup = {document: string; guardian: Guardian | null};

type GuardianFormProps = {
    /** Con estudiante, el representante queda vinculado a él; sin estudiante solo se registra. */
    studentId?: number;
    studentName?: string;
    onSaved: (guardians: StudentGuardian[], document: string) => void;
    onCancel?: () => void;
    /** Ocupa el panel lateral, con pie de formulario; sin esto va como bloque dentro de otra pantalla. */
    panel?: boolean;
};

const fullName = (firstname: string, lastname: string) => `${firstname} ${lastname}`.trim();

/**
 * Alta de un representante. La cédula se comprueba antes de guardar: si ya está registrada se muestra a
 * nombre de quién, y vincular a esa persona requiere confirmarlo.
 */
export const GuardianForm = ({studentId, studentName, onSaved, onCancel, panel}: GuardianFormProps) => {
    const queryClient = useQueryClient();
    const [values, setValues] = useState(EMPTY);
    const [found, setFound] = useState<Lookup | null>(null);
    const [lookingUp, setLookingUp] = useState(false);
    const [saving, setSaving] = useState(false);
    const [touched, setTouched] = useState(false);
    const [formError, setFormError] = useState("");
    const submitting = useRef(false);

    const linking = studentId !== undefined;
    const documentId = values.document.trim();
    const existing = found?.document === documentId ? found.guardian : null;
    const typedName = fullName(values.firstname.trim(), values.lastname.trim());

    const errors = {
        document: documentId.length < 5 ? "Escribe la cédula." : !DOCUMENT.test(documentId) ? "La cédula solo admite letras, números, espacios y guiones." : "",
        relationship: linking && !values.relationship ? "Elige el parentesco." : "",
        firstname: !existing && values.firstname.trim().length < 2 ? "Escribe el nombre." : "",
        lastname: !existing && values.lastname.trim().length < 2 ? "Escribe el apellido." : "",
        phone: !existing && values.phone.trim().length < 7 ? "Escribe un teléfono válido." : "",
        email: !existing && values.email.trim() && !EMAIL.test(values.email.trim()) ? "El correo no es válido." : "",
    };
    const set = (key: keyof typeof EMPTY, value: string) => {
        setValues((current) => ({...current, [key]: value}));
        setFormError("");
    };

    /** El representante con esa cédula, `null` si no hay ninguno o `undefined` si no se pudo comprobar. */
    const lookup = async (value: string): Promise<Guardian | null | undefined> => {
        if (found?.document === value) return found.guardian;
        setLookingUp(true);
        try {
            const guardian = await GuardianService.instance.findByDocument(value);
            setFound({document: value, guardian});
            return guardian;
        } catch (error) {
            if (!isNotFound(error)) return undefined;
            setFound({document: value, guardian: null});
            return null;
        } finally {
            setLookingUp(false);
        }
    };

    const save = async (guardian: Guardian | null) => {
        const data: GuardianFormValues = {
            document: documentId, firstname: values.firstname.trim(), lastname: values.lastname.trim(),
            phone: values.phone.trim(), email: values.email.trim() || undefined,
        };
        let linked: StudentGuardian[] = [];
        if (studentId === undefined) {
            await GuardianService.instance.createGuardian(data);
        } else {
            const relationship = values.relationship as Relationship;
            linked = await StudentService.instance.linkGuardian(studentId,
                guardian ? {guardianId: guardian.id, relationship} : {guardian: data, relationship});
        }
        void queryClient.invalidateQueries({queryKey: [...queryKeys.students.all, "guardians"]});
        void queryClient.invalidateQueries({queryKey: queryKeys.guardians.all});
        toast.success(guardian ? "Representante vinculado con éxito." : "Representante agregado con éxito.");
        onSaved(linked, documentId);
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setTouched(true);
        setFormError("");
        if (errors.document || errors.relationship || submitting.current) return;
        submitting.current = true;
        setSaving(true);
        try {
            const guardian = existing ?? await lookup(documentId);
            if (guardian === undefined) {
                setFormError("No se pudo comprobar si la cédula ya está registrada. Inténtalo de nuevo.");
                return;
            }
            // Recién encontrado: primero se muestra a nombre de quién está la cédula
            if (guardian && !existing) return;
            if (!guardian && Object.values(errors).some(Boolean)) return;
            if (guardian && !linking) return;
            await save(guardian);
        } catch (error) {
            // La cédula es de otra persona: se muestra para confirmar que es ella antes de vincularla
            if (apiErrorCode(error) === "GUARDIAN_DOCUMENT_CONFLICT") {
                const {guardianId, firstname, lastname} = apiErrorDetails(error) as {guardianId: number; firstname: string; lastname: string};
                setFound({document: documentId, guardian: {id: guardianId, document: documentId, firstname, lastname} as Guardian});
                return;
            }
            setFormError(apiErrorDetail(error, "No se pudo guardar el representante."));
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    };

    const error = (key: keyof typeof errors) => touched && errors[key]
        ? <span className="mt-1 block text-xs text-status-danger">{errors[key]}</span> : null;
    const label = (text: string, mark?: "required" | "optional") => (
        <span className="form-label">
            {text}
            {mark === "required" && <span aria-hidden="true">*</span>}
            {mark === "optional" && " (opcional)"}
        </span>
    );
    const grid = panel ? "grid gap-3" : "grid gap-3 sm:grid-cols-2";
    const linkLabel = existing && linking ? `Vincular a ${fullName(existing.firstname, existing.lastname)}` : null;
    const cannotSave = Boolean(existing) && !linking;

    const fields = (
        <>
            <div className={grid}>
                <label className="block">
                    {label("Cédula", "required")}
                    <input className="input input-bordered input-sm w-full" value={values.document} maxLength={20} autoFocus aria-required
                           placeholder="001-0000000-0"
                           onChange={(event) => set("document", event.target.value)}
                           onBlur={() => {
                               if (!errors.document) void lookup(documentId);
                           }}/>
                    {lookingUp && <span role="status" className="mt-1 block text-xs text-fg-muted">Buscando…</span>}
                    {error("document")}
                </label>
                {linking && (
                    <label className="block">
                        {label("Parentesco", "required")}
                        <select className="select select-bordered select-sm w-full" value={values.relationship} aria-required
                                onChange={(event) => set("relationship", event.target.value)}>
                            <option value="">Elige…</option>
                            {Object.values(Relationship).map((value) => <option key={value} value={value}>{RelationshipLabel[value]}</option>)}
                        </select>
                        {error("relationship")}
                    </label>
                )}
            </div>

            {existing ? (
                <p role="alert" className="rounded-xl bg-status-warning-soft px-4 py-3 text-sm text-status-warning">
                    <i className="fa fa-triangle-exclamation me-2" aria-hidden="true"/>
                    Esta cédula ya está registrada a nombre de <strong>{fullName(existing.firstname, existing.lastname)}</strong>
                    {existing.phone && ` (${existing.phone})`}.
                    {linking ? " Al vincularla se agrega a esa persona, sin cambiar sus datos." : " No se puede registrar dos veces."}
                    {typedName && typedName.toLocaleLowerCase("es") !== fullName(existing.firstname, existing.lastname).toLocaleLowerCase("es")
                        && ` El nombre que escribiste (${typedName}) no se guardará: si es otra persona, revisa la cédula.`}
                </p>
            ) : (
                <div className={grid}>
                    <label className="block">
                        {label("Nombre", "required")}
                        <input className="input input-bordered input-sm w-full" value={values.firstname} maxLength={64} aria-required
                               onChange={(event) => set("firstname", event.target.value)}/>
                        {error("firstname")}
                    </label>
                    <label className="block">
                        {label("Apellido", "required")}
                        <input className="input input-bordered input-sm w-full" value={values.lastname} maxLength={64} aria-required
                               onChange={(event) => set("lastname", event.target.value)}/>
                        {error("lastname")}
                    </label>
                    <label className="block">
                        {label("Teléfono", "required")}
                        <input className="input input-bordered input-sm w-full" value={values.phone} maxLength={32} inputMode="tel" aria-required
                               placeholder="809-000-0000" onChange={(event) => set("phone", event.target.value)}/>
                        {error("phone")}
                    </label>
                    <label className="block">
                        {label("Correo", "optional")}
                        <input type="email" className="input input-bordered input-sm w-full" value={values.email} maxLength={96}
                               onChange={(event) => set("email", event.target.value)}/>
                        {error("email")}
                    </label>
                </div>
            )}

            {formError && <p role="alert" className="text-sm text-status-danger">{formError}</p>}
        </>
    );

    if (panel) {
        return (
            <form onSubmit={(event) => void submit(event)} noValidate className="flex h-full min-h-0 flex-col">
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon="fa-user-plus">
                        {studentName
                            ? `Representante de ${studentName}. Si la cédula ya está registrada, verás a nombre de quién está.`
                            : "La cédula se comprueba antes de guardar, para no registrar dos veces a la misma persona."}
                    </FormIntro>
                    {fields}
                </div>
                <FormFooter onCancel={() => onCancel?.()} pending={saving} disabled={cannotSave} submitLabel={linkLabel ?? "Guardar"}/>
            </form>
        );
    }

    return (
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4">
            {fields}
            <div className="flex flex-wrap justify-end gap-2">
                {onCancel && <Button variant="secondary" size="sm" disabled={saving} onClick={onCancel}>Cancelar</Button>}
                <Button type="submit" size="sm" loading={saving} leadingIcon="fa-user-plus" disabled={cannotSave}>
                    {linkLabel ?? "Agregar representante"}
                </Button>
            </div>
        </form>
    );
};
