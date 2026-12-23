import {InferType, mixed, number, array, object, string} from "yup";
import {SchoolSector, SchoolZone} from "../domain/model/organization/SchoolProfile.ts";
import {Messages} from "../domain/types/Messages.ts";

const sectors: (SchoolSector | "")[] = ["", "PUBLIC", "PRIVATE", "SEMI_OFFICIAL"];
const zones: (SchoolZone | "")[] = ["", "URBAN", "URBAN_MARGINAL", "URBAN_TOURIST", "RURAL", "RURAL_ISOLATED", "RURAL_TOURIST"];

// Los textos vacíos son válidos: la API los toma como "borrar el valor".
export const schoolProfileSchema = object({
    sigerdCode: string().trim().defined()
        .matches(/^[0-9]{5,8}$/, {excludeEmptyString: true, message: "El código SIGERD debe tener entre 5 y 8 dígitos."}),
    cartographyCode: string().trim().defined()
        .matches(/^[0-9A-Za-z-]{1,20}$/, {excludeEmptyString: true, message: "Solo letras, números y guiones (máximo 20)."}),
    regional: string().trim().defined().max(40, Messages.LengthOfN(40)),
    district: string().trim().defined().max(40, Messages.LengthOfN(40)),
    sector: mixed<SchoolSector | "">().oneOf(sectors, "Sector no válido.").defined(),
    zone: mixed<SchoolZone | "">().oneOf(zones, "Zona no válida.").defined(),
    directorName: string().trim().defined().max(120, Messages.LengthOfN(120)),
    shiftIds: array(number().required()).defined(),
    logo: string().defined(),
});

export type SchoolProfileFormValues = InferType<typeof schoolProfileSchema>;
