import {useState} from "react";
import {useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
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
            toast.success("Ficha del estudiante actualizada con éxito.");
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
        <LeftModal title="Editar estudiante" isOpen className="h-full w-[min(420px,100vw)]" onClose={close}>
            <form noValidate className="flex h-full min-h-0 flex-col" onSubmit={(event) => {
                event.preventDefault();
                setFormError(null);
                void handleSubmit((values) => save.mutate(values))(event);
            }}>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon="fa-user-pen">{`Matrícula ${student.document}. Acta, RNE y salud son opcionales.`}</FormIntro>
                    {formError && <ErrorNotice>{formError}</ErrorNotice>}
                    <StudentFileFields form={form} showHealth={canEditHealth} compact/>
                </div>
                <FormFooter onCancel={close} pending={save.isPending}/>
            </form>
            <DiscardChangesDialog isOpen={confirmingClose} onKeep={() => setConfirmingClose(false)} onDiscard={onClose}/>
        </LeftModal>
    );
};

/** Edición de la ficha del estudiante (PUT /students/{id}); el formulario se monta solo con el panel abierto. */
export const StudentEditModal = ({open, ...props}: Props & {open: boolean}) => open ? <EditForm {...props}/> : null;
