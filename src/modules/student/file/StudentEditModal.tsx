import {useState} from "react";
import {useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {CenterModal} from "../../../components/shared/CenterModal.tsx";
import {DiscardChangesDialog} from "../../../components/overlay/DiscardChangesDialog.tsx";
import {ErrorNotice} from "../../academic/ConfigField.tsx";
import {Student, StudentFormValues} from "../../../domain/student/Student.ts";
import {StudentSchema} from "../../../schemas/StudentSchema.ts";
import {StudentService} from "../../../services/student/StudentService.ts";
import {StudentFileFields} from "./StudentFileFields.tsx";
import {applyStudentServerErrors, toStudentRequest, valuesFromStudent} from "./studentFileForm.ts";

type Props = {
    student: Student;
    /** Con STUDENT_HEALTH_VIEW se edita también Salud y emergencia. */
    canEditHealth: boolean;
    onClose: () => void;
};

const EditForm = ({student, canEditHealth, onClose}: Props) => {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);
    const form = useForm<StudentFormValues>({
        resolver: yupResolver(StudentSchema) as never,
        defaultValues: valuesFromStudent(student),
        mode: "onBlur",
    });
    const {handleSubmit, setError, formState: {isDirty}} = form;

    const save = useMutation({
        mutationFn: (values: StudentFormValues) => StudentService.instance
            .updateStudent(student.id, toStudentRequest(values, {includeHealth: canEditHealth, clearEmpty: true})),
        onSuccess: async () => {
            await queryClient.invalidateQueries({queryKey: queryKeys.students.all});
            toast.success("Ficha del estudiante actualizada.");
            onClose();
        },
        onError: (error) => setFormError(applyStudentServerErrors(error, setError, "No se pudo guardar la ficha del estudiante.")),
    });

    const [confirmingClose, setConfirmingClose] = useState(false);
    const close = () => {
        if (save.isPending) return;
        if (isDirty) setConfirmingClose(true);
        else onClose();
    };

    return (
        <CenterModal title="Editar estudiante" description={`Matrícula ${student.document}`} isOpen className="max-w-3xl" onClose={close}>
            <form noValidate className="space-y-4" onSubmit={(event) => {
                event.preventDefault();
                setFormError(null);
                void handleSubmit((values) => save.mutate(values))(event);
            }}>
                {formError && <ErrorNotice>{formError}</ErrorNotice>}
                <StudentFileFields form={form} showHealth={canEditHealth} keepsInitialCondition={Boolean(student.initialCondition)}/>
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-sm" disabled={save.isPending} onClick={close}>Cancelar</button>
                    <button type="submit" className="btn btn-sm btn-primary" disabled={save.isPending} aria-busy={save.isPending}>
                        {save.isPending ? "Guardando..." : "Guardar cambios"}
                    </button>
                </div>
            </form>
            <DiscardChangesDialog isOpen={confirmingClose} onKeep={() => setConfirmingClose(false)} onDiscard={onClose}/>
        </CenterModal>
    );
};

/** Edición de la ficha del estudiante (PUT /students/{id}); el formulario se monta solo con el modal abierto. */
export const StudentEditModal = ({open, ...props}: Props & {open: boolean}) => open ? <EditForm {...props}/> : null;
