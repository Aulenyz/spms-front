import {environment} from "../../../environment/environment.ts";
import {joinURLParts} from "../../../utils/URIs.ts";
import {parseDate} from "../../../utils/dateUtils.ts";
import {OrganizationConfiguration} from "../../../services/configuration/OrganizationConfigurationService.ts";

export const formatShortDate = (value?: string) => {
    if (!value) return null;
    // parseDate lee yyyy-mm-dd como fecha local; new Date() la tomaría en UTC y mostraría el día anterior
    const date = parseDate(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat("es", {day: "2-digit", month: "short", year: "numeric"}).format(date);
};

export const resolveLogo = (value?: string | null) => {
    const raw = (value ?? "").toString().trim();
    // La API guarda una imagen de terceros que no se deja enlazar cuando el colegio no tiene logo.
    if (!raw || raw.includes("//static.vecteezy.com/")) return null;
    if (/^data:/i.test(raw)) return raw;
    if (/^https?:\/\//i.test(raw)) return raw;
    // Backend may return relative paths; normalize against api URL.
    return joinURLParts(environment.apiURL, raw.startsWith("/") ? raw : `/${raw}`);
};

export const resolveOrganizationHeaderValue = (organization?: { id?: string | number } | null) => {
    if (organization?.id === undefined || organization?.id === null) return "";
    return String(organization.id);
};

export const initialsOf = (name?: string) => (name ?? "")
    .trim()
    .split(" ")
    .map((word) => word.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const todayValue = () => new Date().toLocaleDateString("en-CA");

export const tomorrowValue = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toLocaleDateString("en-CA");
};

export const dayAfter = (value?: string) => {
    if (!value) return tomorrowValue();
    const date = new Date(`${value}T12:00:00`);
    date.setDate(date.getDate() + 1);
    return date.toLocaleDateString("en-CA");
};

export const addThreeMonths = (value?: string) => {
    const tomorrow = tomorrowValue();
    if (!value) return tomorrow;
    const date = new Date(`${value}T12:00:00`);
    date.setMonth(date.getMonth() + 3);
    const result = date.toLocaleDateString("en-CA");
    return result > tomorrow ? result : tomorrow;
};

/**
 * Fechas propuestas al iniciar un año escolar: las configuradas si sirven; si no, el calendario habitual
 * (de agosto a junio) en el que cae hoy. Fechas en formato yyyy-mm-dd.
 */
export const schoolYearDefaults = (today: string, configuredStart?: string, configuredEnd?: string) => {
    const year = Number(today.slice(0, 4));
    const month = Number(today.slice(5, 7));
    const lastYear = `${year - 1}${today.slice(4)}`;
    const firstYear = month >= 8 ? year : year - 1;
    // En julio no hay año en curso: empieza el día en que se inicia
    const usual = month === 7 ? today : `${firstYear}-08-01`;
    // Las fechas configuradas pueden ser las del año siguiente: solo sirven las dos juntas
    const useConfigured = Boolean(configuredStart && configuredStart <= today && configuredStart > lastYear);
    const start = useConfigured ? configuredStart! : usual;
    const minimumEnd = addThreeMonths(start);
    const usualEnd = `${Number(start.slice(0, 4)) + 1}-06-30`;
    const end = useConfigured && configuredEnd && configuredEnd >= minimumEnd ? configuredEnd : usualEnd >= minimumEnd ? usualEnd : minimumEnd;
    return {start, end};
};

export const configurationValue = (settings: OrganizationConfiguration[], name: string) =>
    settings.find((configuration) => configuration.name === name)?.value;
