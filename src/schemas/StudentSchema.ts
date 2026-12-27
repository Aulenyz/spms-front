import {mixed, object, ObjectSchema, string} from "yup";
import {Messages} from "../domain/types/Messages.ts";
import {InitialCondition, StudentFormValues} from "../domain/student/Student.ts";
import {Gender} from "../domain/model/user/user.ts";

export const RNE_PATTERN = /^[A-Za-z0-9-]{6,20}$/;
const ACTA_PATTERN = /^[A-Za-z0-9 ./-]{1,20}$/;
const BLOOD_PATTERN = /^(A|B|AB|O)[+-]$/i;
const PHONE_PATTERN = /^[0-9+()\- ]{7,32}$/;
export const MAX_AGE_YEARS = 30;
const MIN_AGE_YEARS = 1;
/** Letras (con acentos), espacios, apóstrofo, punto y guion. */
const NAME_PATTERN = /^\p{L}[\p{L}\p{M} .'’-]*$/u;
const NAME_MESSAGE = "Usa solo letras, espacios, guiones o apóstrofos.";

/** Fecha más reciente permitida para nacer: hoy menos la edad mínima. */
const latestBirthDate = () => {
    const limit = today();
    limit.setFullYear(limit.getFullYear() - MIN_AGE_YEARS);
    return limit;
};

const today = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const parse = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
};

/** Fecha más antigua permitida para nacer (yyyy-mm-dd): hoy menos 30 años. */
export const earliestBirthDate = (): string => {
    const limit = today();
    limit.setFullYear(limit.getFullYear() - MAX_AGE_YEARS);
    return [limit.getFullYear(), String(limit.getMonth() + 1).padStart(2, "0"), String(limit.getDate()).padStart(2, "0")].join("-");
};

/** Texto opcional que, si se llena, debe cumplir el patrón. */
const optionalPattern = (pattern: RegExp, message: string) =>
    string().default("").test("pattern", message, (value) => !value || pattern.test(value.trim()));

const optionalText = (max: number) => string().default("").max(max, Messages.LengthOfN(max));

export const StudentSchema: ObjectSchema<StudentFormValues> = object({
    firstname: string().trim().required(Messages.RequiredField).min(2, "Debe tener entre 2 y 64 caracteres.").max(64, "Debe tener entre 2 y 64 caracteres.")
        .matches(NAME_PATTERN, {message: NAME_MESSAGE, excludeEmptyString: true}),
    lastname: string().trim().required(Messages.RequiredField).min(2, "Debe tener entre 2 y 64 caracteres.").max(64, "Debe tener entre 2 y 64 caracteres.")
        .matches(NAME_PATTERN, {message: NAME_MESSAGE, excludeEmptyString: true}),
    gender: mixed<Gender>().oneOf(Object.values(Gender)).required(Messages.RequiredField),
    birthDate: string().required(Messages.RequiredField)
        .test("not-future", "La fecha de nacimiento no puede ser futura.", (value) => !value || parse(value) <= today())
        .test("min-age", `El estudiante debe tener al menos ${MIN_AGE_YEARS} año.`,
            (value) => !value || parse(value) > today() || parse(value) <= latestBirthDate())
        .test("max-age", `La fecha de nacimiento no puede ser de hace más de ${MAX_AGE_YEARS} años.`,
            (value) => !value || parse(value) >= parse(earliestBirthDate())),
    rne: optionalPattern(RNE_PATTERN, "El RNE debe tener entre 6 y 20 letras, números o guiones."),
    birthCertificateBook: optionalPattern(ACTA_PATTERN, "Solo letras, números, espacios, punto, barra y guion (máximo 20)."),
    birthCertificateFolio: optionalPattern(ACTA_PATTERN, "Solo letras, números, espacios, punto, barra y guion (máximo 20)."),
    initialCondition: mixed<InitialCondition | "">().oneOf([...Object.values(InitialCondition), ""]).default(""),
    health: object({
        bloodType: optionalPattern(BLOOD_PATTERN, "Usa A, B, AB u O con + o - (ej. O+)."),
        allergies: optionalText(500),
        medications: optionalText(500),
        healthConditions: optionalText(500),
        emergencyContactName: optionalText(150),
        emergencyContactRelationship: optionalText(50),
        emergencyContactPhone: string().default("")
            .test("pattern", "Solo dígitos, +, -, paréntesis y espacios (7 a 32 caracteres).", (value) => !value || PHONE_PATTERN.test(value.trim()))
            .when(["emergencyContactName", "emergencyContactRelationship"], ([name, relationship], schema) =>
                name?.trim() || relationship?.trim() ? schema.required("Indica el teléfono del contacto de emergencia.") : schema),
    }),
}) as unknown as ObjectSchema<StudentFormValues>;
