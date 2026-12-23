import {Shift} from "../academic/Academic.ts";

export type SchoolSector = "PUBLIC" | "PRIVATE" | "SEMI_OFFICIAL";
export type SchoolZone = "URBAN" | "URBAN_MARGINAL" | "URBAN_TOURIST" | "RURAL" | "RURAL_ISOLATED" | "RURAL_TOURIST";

export const SchoolSectorLabel: Record<SchoolSector, string> = {
    PUBLIC: "Público",
    PRIVATE: "Privado",
    SEMI_OFFICIAL: "Semioficial",
};

export const SchoolZoneLabel: Record<SchoolZone, string> = {
    URBAN: "Urbana",
    URBAN_MARGINAL: "Urbana marginal",
    URBAN_TOURIST: "Urbana turística",
    RURAL: "Rural",
    RURAL_ISOLATED: "Rural aislada",
    RURAL_TOURIST: "Rural turística",
};

/** Perfil del colegio; todos los campos vienen vacíos (y `id` nulo) hasta que se guarda por primera vez. */
export interface SchoolProfile {
    id?: number | null;
    /** Nombre y logo vienen de la organización: siempre están presentes. */
    name?: string;
    logo?: string;
    sigerdCode?: string | null;
    cartographyCode?: string | null;
    regional?: string | null;
    district?: string | null;
    sector?: SchoolSector | null;
    zone?: SchoolZone | null;
    directorName?: string | null;
    shifts?: Shift[];
}

export interface SchoolProfileRequest {
    sigerdCode: string;
    cartographyCode: string;
    regional: string;
    district: string;
    sector: SchoolSector | null;
    zone: SchoolZone | null;
    directorName: string;
    shiftIds: number[];
    /** Dirección de la imagen ya subida; sin ella el logo no cambia. */
    logo?: string;
}
