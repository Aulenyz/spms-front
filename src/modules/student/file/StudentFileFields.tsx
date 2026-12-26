import {ReactNode, useId} from "react";
import {FieldError, UseFormReturn} from "react-hook-form";
import {Gender, Genders} from "../../../domain/model/user/user.ts";
import {InitialCondition, InitialConditionLabel, StudentFormValues} from "../../../domain/student/Student.ts";
import {DatePicker} from "../../../components/io/DatePicker.tsx";
import {earliestBirthDate} from "../../../schemas/StudentSchema.ts";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const todayIso = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
};

type FieldProps = {
    label: string;
    error?: FieldError;
    hint?: string;
    full?: boolean;
    children: (props: {id: string; "aria-invalid"?: true; "aria-describedby"?: string}) => ReactNode;
};

/** Etiqueta, control y mensaje de error enlazados por id. */
const Field = ({label, error, hint, full, children}: FieldProps) => {
    const id = useId();
    const describedBy = error || hint ? `${id}-msg` : undefined;
    return (
        <div className={full ? "space-y-1 sm:col-span-2" : "space-y-1"}>
            <label htmlFor={id} className="block text-xs font-semibold text-fg-secondary">{label}</label>
            {children({id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy})}
            {error?.message
                ? <p id={`${id}-msg`} role="alert" className="text-xs font-semibold text-status-danger">{error.message}</p>
                : hint && <p id={`${id}-msg`} className="text-xs text-fg-muted">{hint}</p>}
        </div>
    );
};

const Section = ({title, description, compact, children}: {title: string; description?: string; compact?: boolean; children: ReactNode}) => (
    <fieldset className="space-y-3 rounded-2xl border border-line p-4">
        <legend className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-fg-muted">{title}</legend>
        {description && <p className="text-xs text-fg-secondary">{description}</p>}
        <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>{children}</div>
    </fieldset>
);

type Props = {
    form: UseFormReturn<StudentFormValues>;
    /** Muestra Salud y emergencia: solo con STUDENT_HEALTH_VIEW. */
    showHealth: boolean;
    /** Una sola columna, para el panel estrecho del alta. */
    compact?: boolean;
    /** La ficha ya tiene condición inicial: se puede cambiar por otra, la API no permite quitarla. */
    keepsInitialCondition?: boolean;
};

/** Secciones de la ficha del estudiante (Datos, Acta y RNE, Salud y emergencia), compartidas por el alta y la edición. */
export const StudentFileFields = ({form, showHealth, compact, keepsInitialCondition}: Props) => {
    const {register, setValue, watch, formState: {errors}} = form;
    const birthDate = watch("birthDate");
    const health = errors.health;

    return (
        <div className="space-y-4">
            <Section title="Datos" compact={compact}>
                <Field label="Nombre(s)*" error={errors.firstname}>
                    {(a) => <input {...a} className="input input-sm w-full" maxLength={64} {...register("firstname")}/>}
                </Field>
                <Field label="Apellido(s)*" error={errors.lastname}>
                    {(a) => <input {...a} className="input input-sm w-full" maxLength={64} {...register("lastname")}/>}
                </Field>
                <Field label="Género*" error={errors.gender}>
                    {(a) => (
                        <select {...a} className="input input-sm w-full" {...register("gender")}>
                            <option value="">Selecciona</option>
                            {Object.values(Gender).map((value) => (
                                <option key={value} value={value}>{Genders[value as keyof typeof Gender]}</option>
                            ))}
                        </select>
                    )}
                </Field>
                <div className="space-y-1">
                    <DatePicker label="Fecha de nacimiento*" value={birthDate ?? ""} required max={todayIso()} min={earliestBirthDate()}
                                onChange={(value) => setValue("birthDate", value, {shouldDirty: true, shouldValidate: true})}/>
                    {errors.birthDate?.message && <p role="alert" className="text-xs font-semibold text-status-danger">{errors.birthDate.message}</p>}
                </div>
            </Section>

            <Section title="Acta y RNE" compact={compact}>
                <Field label="RNE" error={errors.rne} hint="6 a 20 letras, números o guiones. No puede repetirse en el colegio.">
                    {(a) => <input {...a} className="input input-sm w-full" maxLength={20} autoComplete="off" {...register("rne")}/>}
                </Field>
                <Field label="Condición inicial" error={errors.initialCondition}
                       hint={keepsInitialCondition ? "Una vez indicada se puede cambiar, pero no quitar." : undefined}>
                    {(a) => (
                        <select {...a} className="input input-sm w-full" {...register("initialCondition")}>
                            {!keepsInitialCondition && <option value="">Sin indicar</option>}
                            {Object.values(InitialCondition).map((value) => (
                                <option key={value} value={value}>{InitialConditionLabel[value]}</option>
                            ))}
                        </select>
                    )}
                </Field>
                <Field label="Libro del acta" error={errors.birthCertificateBook}>
                    {(a) => <input {...a} className="input input-sm w-full" maxLength={20} {...register("birthCertificateBook")}/>}
                </Field>
                <Field label="Folio del acta" error={errors.birthCertificateFolio}>
                    {(a) => <input {...a} className="input input-sm w-full" maxLength={20} {...register("birthCertificateFolio")}/>}
                </Field>
            </Section>

            {showHealth && (
                <Section title="Salud y emergencia" compact={compact} description="Información sensible: solo la ven quienes tienen permiso para ello.">
                    <Field label="Tipo de sangre" error={health?.bloodType}>
                        {(a) => (
                            <select {...a} className="input input-sm w-full" {...register("health.bloodType")}>
                                <option value="">Sin indicar</option>
                                {BLOOD_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                            </select>
                        )}
                    </Field>
                    <Field label="Alergias" error={health?.allergies} full>
                        {(a) => <textarea {...a} className="textarea w-full" rows={2} maxLength={500} {...register("health.allergies")}/>}
                    </Field>
                    <Field label="Medicamentos" error={health?.medications} full>
                        {(a) => <textarea {...a} className="textarea w-full" rows={2} maxLength={500} {...register("health.medications")}/>}
                    </Field>
                    <Field label="Condiciones de salud" error={health?.healthConditions} full>
                        {(a) => <textarea {...a} className="textarea w-full" rows={2} maxLength={500} {...register("health.healthConditions")}/>}
                    </Field>
                    <Field label="Contacto de emergencia" error={health?.emergencyContactName}>
                        {(a) => <input {...a} className="input input-sm w-full" maxLength={150} {...register("health.emergencyContactName")}/>}
                    </Field>
                    <Field label="Parentesco" error={health?.emergencyContactRelationship}>
                        {(a) => <input {...a} className="input input-sm w-full" maxLength={50} {...register("health.emergencyContactRelationship")}/>}
                    </Field>
                    <Field label="Teléfono de emergencia" error={health?.emergencyContactPhone} hint="Obligatorio si hay contacto o parentesco.">
                        {(a) => <input {...a} type="tel" className="input input-sm w-full" maxLength={32} {...register("health.emergencyContactPhone")}/>}
                    </Field>
                </Section>
            )}
        </div>
    );
};
