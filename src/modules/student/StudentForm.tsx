import {yupResolver} from "@hookform/resolvers/yup";
import {useState} from "react";
import {useForm} from "react-hook-form";
import {toast} from "react-toastify";
import {StudentFormValues} from "../../domain/student/Student.ts";
import {StudentSchema} from "../../schemas/StudentSchema.ts";
import {StudentService} from "../../services/student/StudentService.ts";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {ErrorNotice} from "../academic/ConfigField.tsx";
import {StudentFileFields} from "./file/StudentFileFields.tsx";
import {applyStudentServerErrors, emptyStudentValues, toStudentRequest} from "./file/studentFileForm.ts";

const studentService = StudentService.instance;

export const StudentForm = ({
                                onDone,
                                onSaved,
                            }: {
    onDone: () => void;
    onSaved?: () => void;
}) => {
    const {hasAuthority} = useAuthContext();
    const canEditHealth = hasAuthority(AuthorityKey.STUDENT_HEALTH_VIEW);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const form = useForm<StudentFormValues>({
        resolver: yupResolver(StudentSchema) as never,
        defaultValues: emptyStudentValues(),
        mode: "onChange",
    });
    const {handleSubmit, reset, setError, formState: {isValid}} = form;

    const submit = async (values: StudentFormValues) => {
        if (submitting) return;
        setSubmitting(true);
        setFormError(null);

        try {
            await studentService.createStudent(toStudentRequest(values, {includeHealth: canEditHealth, clearEmpty: false}));
            toast.success("Estudiante registrado correctamente.");
            reset();
            onSaved?.();
            onDone();
        } catch (error) {
            setFormError(applyStudentServerErrors(error, setError, "No se pudo registrar el estudiante."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            noValidate
            className="flex h-full min-h-0 flex-col"
            onSubmit={handleSubmit(submit)}
        >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
            <div
                className="rounded-[20px] border px-4 py-3"
                style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}
            >
                <div className="flex items-start gap-3">
                    <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{background: "var(--accent-soft)", color: "var(--accent)"}}
                    >
                        <i className="fa fa-user-plus"/>
                    </span>
                    <div>
                        <p
                            className="text-xs font-semibold uppercase tracking-[0.16em]"
                            style={{color: "var(--text-tertiary)"}}
                        >
                            Datos principales
                        </p>
                        <p className="mt-1 text-sm leading-6" style={{color: "var(--text-secondary)"}}>
                            La matrícula será generada automáticamente por el sistema. Acta, RNE y salud son opcionales.
                        </p>
                    </div>
                </div>
            </div>

            {formError && <ErrorNotice>{formError}</ErrorNotice>}
            <StudentFileFields form={form} showHealth={canEditHealth} compact/>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">
                <button type="button" className="btn btn-sm" onClick={onDone} disabled={submitting}>
                    Cancelar
                </button>
                <button type="submit" className="btn btn-sm btn-primary" disabled={submitting || !isValid}>
                    {submitting ? "Guardando..." : "Guardar"}
                    <i className="fa fa-save ms-2"/>
                </button>
            </div>
        </form>
    );
};
