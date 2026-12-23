import {
    SchoolProfile, SchoolProfileRequest, SchoolSector, SchoolSectorLabel, SchoolZone, SchoolZoneLabel,
} from "../../domain/model/organization/SchoolProfile.ts";
import {Shift} from "../../domain/model/academic/Academic.ts";
import {SchoolProfileFormValues} from "../../schemas/SchoolProfileSchema.ts";

export const toFormValues = (profile?: SchoolProfile): SchoolProfileFormValues => ({
    sigerdCode: profile?.sigerdCode ?? "",
    cartographyCode: profile?.cartographyCode ?? "",
    regional: profile?.regional ?? "",
    district: profile?.district ?? "",
    sector: profile?.sector ?? "",
    zone: profile?.zone ?? "",
    directorName: profile?.directorName ?? "",
    shiftIds: (profile?.shifts ?? []).map((shift) => shift.id),
    logo: profile?.logo ?? "",
});

/** El logo solo se envía si cambió: sin él, la API lo deja como está (y vacío restaura el logo predeterminado). */
export const toRequest = (values: SchoolProfileFormValues, profile?: SchoolProfile): SchoolProfileRequest => {
    const {logo, ...rest} = values;
    return {
        ...rest,
        sector: values.sector || null,
        zone: values.zone || null,
        ...(logo !== (profile?.logo ?? "") ? {logo} : {}),
    };
};

export type SchoolProfileStepKey = "general" | "location" | "photo" | "summary";

export const SCHOOL_PROFILE_STEPS: {key: SchoolProfileStepKey; label: string; title: string; description: string}[] = [
    {key: "general", label: "Datos", title: "Datos generales", description: "Códigos con los que el Ministerio de Educación reconoce al centro y su dirección."},
    {key: "location", label: "Ubicación", title: "Ubicación y jornadas", description: "Regional, distrito, sector y zona del centro, y las jornadas en las que opera."},
    {key: "photo", label: "Foto", title: "Foto del colegio", description: "Logo que se muestra en el sistema, los recibos y los correos."},
    {key: "summary", label: "Resumen", title: "Resumen", description: "Revisa los datos antes de guardar."},
];

/** Campos que se validan en cada paso; el resumen revisa todos al guardar. */
export const STEP_FIELDS: Record<SchoolProfileStepKey, (keyof SchoolProfileFormValues)[]> = {
    general: ["sigerdCode", "cartographyCode", "directorName"],
    location: ["regional", "district", "sector", "zone", "shiftIds"],
    photo: ["logo"],
    summary: [],
};

export const stepOfField = (field: string): SchoolProfileStepKey | undefined =>
    (Object.keys(STEP_FIELDS) as SchoolProfileStepKey[]).find((key) => (STEP_FIELDS[key] as string[]).includes(field));

export const SCHOOL_PROFILE_KEY = ["school-profile"] as const;

export type SchoolProfileValues = {
    sigerdCode?: string | null;
    cartographyCode?: string | null;
    directorName?: string | null;
    regional?: string | null;
    district?: string | null;
    sector?: SchoolSector | "" | null;
    zone?: SchoolZone | "" | null;
};

const optionLabel = <T extends string>(labels: Record<T, string>, value?: T | "" | null) => value ? labels[value] : undefined;

/** Datos del perfil en pares etiqueta / valor, agrupados como en los pasos del formulario. */
export const identificationItems = (values: SchoolProfileValues) => [
    {label: "Código SIGERD", value: values.sigerdCode},
    {label: "Código de cartografía", value: values.cartographyCode},
    {label: "Director o directora", value: values.directorName, full: true},
];

export const locationItems = (values: SchoolProfileValues, shifts: string) => [
    {label: "Regional", value: values.regional},
    {label: "Distrito", value: values.district},
    {label: "Sector", value: optionLabel(SchoolSectorLabel, values.sector)},
    {label: "Zona", value: optionLabel(SchoolZoneLabel, values.zone)},
    {label: "Jornadas", value: shifts, full: true},
];

export const shiftNames = (shifts: Shift[], ids: number[]) => shifts.filter((shift) => ids.includes(shift.id)).map((shift) => shift.name).join(", ");

