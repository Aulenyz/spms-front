import {UseFormSetError} from "react-hook-form";
import {Gender} from "../../../domain/model/user/user.ts";
import {Student, StudentFormValues, StudentHealth, StudentRequest} from "../../../domain/student/Student.ts";
import {apiErrorMessage, apiFieldErrors, ApiError} from "../../../utils/apiError.ts";

const HEALTH_KEYS: (keyof StudentHealth)[] = [
    "bloodType", "allergies", "medications", "healthConditions",
    "emergencyContactName", "emergencyContactRelationship", "emergencyContactPhone",
];

const emptyHealth = (): StudentFormValues["health"] => ({
    bloodType: "", allergies: "", medications: "", healthConditions: "",
    emergencyContactName: "", emergencyContactRelationship: "", emergencyContactPhone: "",
});

export const emptyStudentValues = (): StudentFormValues => ({
    firstname: "",
    lastname: "",
    gender: undefined as unknown as Gender,
    birthDate: "",
    rne: "",
    birthCertificateBook: "",
    birthCertificateFolio: "",
    initialCondition: "",
    health: emptyHealth(),
});

/** Valores iniciales del formulario de edición a partir de la ficha. */
export const valuesFromStudent = (student: Student): StudentFormValues => ({
    firstname: String(student.firstname ?? ""),
    lastname: String(student.lastname ?? ""),
    gender: student.gender,
    birthDate: student.birthDate ?? "",
    rne: student.rne ?? "",
    birthCertificateBook: student.birthCertificateBook ?? "",
    birthCertificateFolio: student.birthCertificateFolio ?? "",
    initialCondition: student.initialCondition ?? "",
    health: {...emptyHealth(), ...student.health},
});

type PayloadOptions = {
    /** Solo con STUDENT_HEALTH_VIEW: sin el permiso la API rechaza el bloque `health`. */
    includeHealth: boolean;
    /** En edición el texto vacío se envía para limpiar el dato; al crear se omite. */
    clearEmpty: boolean;
};

export const toStudentRequest = (values: StudentFormValues, {includeHealth, clearEmpty}: PayloadOptions): StudentRequest => {
    const text = (value: string) => {
        const trimmed = value.trim();
        return trimmed || clearEmpty ? trimmed : undefined;
    };
    const request: StudentRequest = {
        firstname: values.firstname.trim(),
        lastname: values.lastname.trim(),
        gender: values.gender,
        birthDate: values.birthDate,
        rne: text(values.rne),
        birthCertificateBook: text(values.birthCertificateBook),
        birthCertificateFolio: text(values.birthCertificateFolio),
        initialCondition: values.initialCondition || (clearEmpty ? "" : undefined),
    };
    if (includeHealth) {
        const health: StudentHealth = {};
        for (const key of HEALTH_KEYS) health[key] = text(values.health[key]);
        request.health = health;
    }
    return request;
};

type FormField = Parameters<UseFormSetError<StudentFormValues>>[0];

/**
 * Lleva los rechazos de la API a los campos: el 409 es el RNE duplicado y el 400 trae los errores por campo.
 * Devuelve un mensaje general cuando no hay un campo al que asignarlo.
 */
export const applyStudentServerErrors = (error: unknown, setError: UseFormSetError<StudentFormValues>, fallback: string): string | null => {
    const {status} = (error ?? {}) as ApiError;
    if (status === 409) {
        setError("rne", {type: "server", message: apiErrorMessage(error, "Ya existe un estudiante con ese RNE.")});
        return null;
    }
    const fields = Object.entries(apiFieldErrors(error));
    let assigned = false;
    for (const [name, message] of fields) {
        const target = (HEALTH_KEYS as string[]).includes(name) ? `health.${name}` : name;
        if (target in emptyStudentValues() || target.startsWith("health.")) {
            setError(target as FormField, {type: "server", message});
            assigned = true;
        }
    }
    return assigned ? null : apiErrorMessage(error, fallback);
};
