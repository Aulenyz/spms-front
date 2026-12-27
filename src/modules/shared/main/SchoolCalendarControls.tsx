import {memo, Suspense, useCallback, useState} from "react";
import {configurationValue, formatShortDate} from "./navbarUtils.ts";
import {useSchoolCalendar} from "./useSchoolCalendar.ts";
import {lazyPage} from "../../../app/routing/lazyPage.ts";
import {useMountOnOpen} from "../../../hooks/useMountOnOpen.ts";

// Los modales (y react-datepicker) se descargan al abrirlos por primera vez, no con el shell.
const SchoolYearModal = lazyPage(() => import("./SchoolYearModal.tsx"), "SchoolYearModal");
const SettingsModal = lazyPage(() => import("./SettingsModal.tsx"), "SettingsModal");

/** Estado del calendario escolar, inicio de año escolar y acceso a la configuración (barra superior). */
export const SchoolCalendarControls = memo(() => {
    const {canConfigure, ready, settings, currentPeriod, automaticSchoolYear, hasActiveSchoolYear} = useSchoolCalendar();
    const [showSettings, setShowSettings] = useState(false);
    const [showSchoolYearForm, setShowSchoolYearForm] = useState(false);
    const closeSettings = useCallback(() => setShowSettings(false), []);
    const closeSchoolYearForm = useCallback(() => setShowSchoolYearForm(false), []);

    const startLabel = formatShortDate(configurationValue(settings, "SCHOOL_YEAR_START_DATE"));
    const mountSchoolYear = useMountOnOpen(showSchoolYearForm);
    const mountSettings = useMountOnOpen(showSettings);
    const endLabel = formatShortDate(currentPeriod?.end);

    return (
        <>
            {ready && (hasActiveSchoolYear || automaticSchoolYear) && <div
                className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
                title="Calendario escolar"
            >
                <span>
                    {hasActiveSchoolYear
                        ? (endLabel ? `Finaliza ${endLabel}` : "Año escolar activo")
                        : startLabel ? `Inicia ${startLabel}` : "Inicio automático configurado"}
                </span>
            </div>}

            {ready && !hasActiveSchoolYear && canConfigure && (
                <button type="button" className="btn btn-sm btn-primary max-md:hidden" onClick={() => setShowSchoolYearForm(true)}>
                    <i className="fa fa-calendar-plus me-1"/>Iniciar año escolar
                </button>
            )}

            {canConfigure && (
                <button
                    type="button"
                    className="icon-button max-md:hidden"
                    title="Configuración"
                    aria-label="Configuración"
                    onClick={() => setShowSettings(true)}
                >
                    <i className="fa fa-gear"/>
                </button>
            )}

            {/* En teléfono la administración es de solo consulta. */}
            {ready && (
                <p className="w-full text-xs md:hidden" style={{color: "var(--text-tertiary)"}}>
                    {!hasActiveSchoolYear && "Sin año escolar activo. "}La configuración se cambia desde una computadora o tableta.
                </p>
            )}

            {canConfigure && (mountSchoolYear || mountSettings) && (
                <Suspense fallback={null}>
                    {mountSchoolYear && <SchoolYearModal isOpen={showSchoolYearForm} onClose={closeSchoolYearForm}/>}
                    {mountSettings && <SettingsModal isOpen={showSettings} onClose={closeSettings}/>}
                </Suspense>
            )}
        </>
    );
});
