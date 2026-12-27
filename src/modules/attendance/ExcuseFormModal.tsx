import {useEffect, useState} from "react";
import {Controller, useForm} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";

import {LeftModal} from "../../components/shared/LeftModal.tsx";
import {FormFooter} from "../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../components/forms/FormIntro.tsx";
import {CourseSearchSelect} from "../../components/io/input/business/CourseSearchSelect.tsx";
import {DatePicker} from "../../components/io/DatePicker.tsx";
import {Course} from "../../domain/model/course/Course.ts";
import {EnrollmentStatus} from "../../domain/student/Enrollment.ts";
import {Pagination} from "../../domain/filters/Page.ts";
import {EnrollmentService} from "../../services/student/enrollment/EnrollmentService.ts";
import {AbsenceExcuseService} from "../../services/attendance/AttendanceService.ts";
import {PublicFileService} from "../../services/public/PublicFileService.ts";
import {queryKeys} from "../../app/query/queryKeys.ts";
import {AbsenceExcuseFormValues, AbsenceExcuseSchema} from "../../schemas/AbsenceExcuseSchema.ts";
import {excuseFailure, ExcuseField} from "./excuseErrors.ts";

const enrollmentService = EnrollmentService.instance;
const excuseService = AbsenceExcuseService.instance;
const fileService = PublicFileService.instance;

const EMPTY: Partial<AbsenceExcuseFormValues> = {startDate: "", endDate: "", reason: "", support: null};

const FieldError = ({id, message}: { id: string; message?: string }) =>
    message ? <p id={id} role="alert" className="mt-1 text-xs text-status-danger"><i className="fa fa-warning me-1" aria-hidden="true"/>{message}</p> : null;

const Label = ({id, htmlFor, children, required}: { id?: string; htmlFor?: string; children: string; required?: boolean }) => (
    <label id={id} htmlFor={htmlFor} className="form-label">
        {children}{required && <span aria-hidden="true">*</span>}
    </label>
);

/** Registro de una excusa: curso, estudiante, rango de fechas, motivo y soporte opcional (imagen subida a /files/upload). */
export const ExcuseFormModal = ({open, onClose}: { open: boolean; onClose: () => void }) => {
    const queryClient = useQueryClient();
    const [course, setCourse] = useState<Course | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const {control, register, handleSubmit, reset, setValue, setError, clearErrors, watch, formState: {errors}} =
        useForm<AbsenceExcuseFormValues>({resolver: yupResolver(AbsenceExcuseSchema), defaultValues: EMPTY});

    useEffect(() => {
        if (!open) return;
        reset(EMPTY);
        setCourse(null);
        setFormError(null);
    }, [open, reset]);

    const startDate = watch("startDate");
    const support = watch("support");

    const enrollmentsQuery = useQuery({
        queryKey: [...queryKeys.enrollments.all, "excuse-students", course?.id],
        queryFn: ({signal}) => enrollmentService.withSignal(signal).byCourse(course!.id, "", Pagination.of(0, 200)),
        enabled: open && Boolean(course),
        meta: {errorMessage: "No se pudieron cargar los estudiantes del curso."},
    });
    const students = (enrollmentsQuery.data?.content ?? []).filter((item) => item.status !== EnrollmentStatus.WITHDRAWN);

    const save = useMutation({
        mutationFn: async (values: AbsenceExcuseFormValues) => {
            const supportUrl = values.support ? await fileService.upload(values.support) : undefined;
            return excuseService.register({
                studentId: values.studentId, courseId: values.courseId, startDate: values.startDate,
                endDate: values.endDate, reason: values.reason.trim(), supportUrl,
            });
        },
        onSuccess: () => {
            toast.success("Excusa registrada con éxito.");
            void queryClient.invalidateQueries({queryKey: queryKeys.excuses.all});
            void queryClient.invalidateQueries({queryKey: queryKeys.attendance.all});
            void queryClient.invalidateQueries({queryKey: queryKeys.alerts.all});
            onClose();
        },
        onError: (error) => {
            const failure = excuseFailure(error, "No se pudo registrar la excusa.");
            Object.entries(failure.fields).forEach(([field, message]) => setError(field as ExcuseField, {type: "server", message}));
            setFormError(failure.message);
        },
    });

    const submit = handleSubmit((values) => {
        setFormError(null);
        save.mutate(values);
    });

    return (
        <LeftModal title="Nueva excusa" isOpen={open} className="h-full w-[min(420px,100vw)]" onClose={() => !save.isPending && onClose()}>
            <form onSubmit={submit} noValidate className="flex h-full min-h-0 flex-col">
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon="fa-file-circle-check">
                        Las ausencias y tardanzas del rango con una excusa aprobada no cuentan en la asistencia.
                    </FormIntro>

                    {formError && (
                        <div role="alert" className="rounded-xl bg-status-danger-soft px-3 py-2 text-sm text-status-danger">
                            <i className="fa fa-triangle-exclamation me-2" aria-hidden="true"/>{formError}
                        </div>
                    )}

                    <div>
                        <Label required>Curso</Label>
                        <CourseSearchSelect value={course} hasError={Boolean(errors.courseId)} onChange={(next) => {
                            setCourse(next);
                            setValue("courseId", next?.id as number, {shouldValidate: Boolean(errors.courseId)});
                            setValue("studentId", undefined as unknown as number);
                        }}/>
                        <FieldError id="excuse-course-error" message={errors.courseId?.message}/>
                    </div>

                    <div>
                        <Label htmlFor="excuse-student" required>Estudiante</Label>
                        <select className="select" id="excuse-student" disabled={!course || enrollmentsQuery.isLoading} aria-required
                                aria-invalid={Boolean(errors.studentId)} aria-describedby={errors.studentId ? "excuse-student-error" : undefined}
                                {...register("studentId", {setValueAs: (value) => value === "" ? undefined : Number(value),
                                    onChange: () => clearErrors("studentId")})}>
                            <option value="">{!course ? "Elige primero el curso" : enrollmentsQuery.isLoading ? "Cargando..." : students.length ? "Elige el estudiante" : "El curso no tiene estudiantes"}</option>
                            {students.map((item) => (
                                <option key={item.student.id} value={item.student.id}>{`${item.student.lastname}, ${item.student.firstname}`}</option>
                            ))}
                        </select>
                        <FieldError id="excuse-student-error" message={errors.studentId?.message}/>
                    </div>

                    <div>
                        <Controller name="startDate" control={control} render={({field}) => (
                            <DatePicker label="Desde*" value={field.value ?? ""} placeholder="Fecha inicial"
                                        onChange={(value) => {field.onChange(value); clearErrors(["startDate", "endDate"]);}}/>
                        )}/>
                        <FieldError id="excuse-start-error" message={errors.startDate?.message}/>
                    </div>
                    <div>
                        <Controller name="endDate" control={control} render={({field}) => (
                            <DatePicker label="Hasta*" value={field.value ?? ""} min={startDate || undefined} placeholder="Fecha final"
                                        onChange={(value) => {field.onChange(value); clearErrors("endDate");}}/>
                        )}/>
                        <FieldError id="excuse-end-error" message={errors.endDate?.message}/>
                    </div>

                    <div>
                        <Label htmlFor="excuse-reason" required>Motivo</Label>
                        <textarea id="excuse-reason" rows={3} maxLength={500} className="input h-auto min-h-[5rem] w-full resize-none py-3"
                                  placeholder="Por qué faltó el estudiante" aria-required aria-invalid={Boolean(errors.reason)}
                                  aria-describedby={errors.reason ? "excuse-reason-error" : undefined}
                                  {...register("reason")}/>
                        <FieldError id="excuse-reason-error" message={errors.reason?.message}/>
                    </div>

                    <div>
                        <Label id="excuse-support-label" htmlFor="excuse-support">Soporte (opcional)</Label>
                        {/* El control nativo cubre el recuadro sin verse: conserva el clic, el teclado y arrastrar y soltar. */}
                        <div className="relative flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface p-3 transition-colors focus-within:border-accent focus-within:bg-accent-soft hover:border-accent">
                            <span className="btn btn-sm shrink-0" aria-hidden="true"><i className="fa fa-paperclip"/>Elegir archivo</span>
                            <span className="min-w-0 truncate text-sm text-fg-secondary" aria-hidden="true">
                                {support ? support.name : "Ningún archivo elegido"}
                            </span>
                            <input id="excuse-support" type="file" accept="image/*" className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                   aria-labelledby="excuse-support-label" aria-describedby="excuse-support-help"
                                   aria-invalid={Boolean(errors.support)}
                                   onChange={(event) => {
                                       setValue("support", event.target.files?.[0] ?? null, {shouldValidate: true});
                                   }}/>
                        </div>
                        <p id="excuse-support-help" className="mt-1 text-xs text-fg-muted">
                            Certificado o nota escaneada, en imagen (máximo 10 MB).
                        </p>
                        <FieldError id="excuse-support-error" message={errors.support?.message}/>
                    </div>
                </div>

                <FormFooter onCancel={onClose} pending={save.isPending} submitLabel="Registrar excusa"/>
            </form>
        </LeftModal>
    );
};
