import {useState} from "react";
import {useQuery} from "@tanstack/react-query";

import {PageHeader} from "../../components/ui/layout/PageHeader.tsx";
import {SurfaceCard} from "../../components/ui/surfaces/SurfaceCard.tsx";
import {DetailSection} from "../../components/ui/detail/DetailSection.tsx";
import {InfoList} from "../../components/ui/detail/InfoList.tsx";
import {Badge} from "../../components/ui/Badge.tsx";
import {Button} from "../../components/ui/Button.tsx";
import {useAuthContext} from "../../contexts/AuthContext.tsx";
import {SchoolSectorLabel, SchoolZoneLabel} from "../../domain/model/organization/SchoolProfile.ts";
import {AuthorityKey} from "../../domain/model/user/authorities.ts";
import {SchoolProfileService} from "../../services/organization/SchoolProfileService.ts";
import {apiErrorMessage} from "../../utils/apiError.ts";
import {useShifts} from "../academic/useAcademicCatalog.ts";
import {ErrorNotice, FormSkeleton} from "../academic/ConfigField.tsx";
import {SchoolProfileWizard} from "./SchoolProfileWizard.tsx";
import {SchoolLogo} from "./SchoolLogo.tsx";
import {identificationItems, locationItems, SCHOOL_PROFILE_KEY, toFormValues} from "./schoolProfileModel.ts";

const service = SchoolProfileService.instance;

export const SchoolProfilePage = () => {
    const {hasAuthority} = useAuthContext();
    const canEdit = hasAuthority(AuthorityKey.SCHOOL_PROFILE_EDIT);
    const [editing, setEditing] = useState(false);

    const profileQuery = useQuery({
        queryKey: SCHOOL_PROFILE_KEY,
        queryFn: ({signal}) => service.withSignal(signal).current(),
        meta: {silent: true},
    });
    const shiftsQuery = useShifts();
    const profile = profileQuery.data;
    const values = toFormValues(profile);
    const shifts = shiftsQuery.data ?? [];
    const shiftList = (profile?.shifts ?? []).map((shift) => shift.name).join(", ");

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración académica"
                title="Perfil del colegio"
                description="Datos oficiales del centro educativo: logo, código SIGERD, ubicación administrativa, director y jornadas en las que opera."
            />

            {profileQuery.isPending ? (
                <SurfaceCard title="Datos del centro"><FormSkeleton rows={5}/></SurfaceCard>
            ) : profileQuery.isError ? (
                <ErrorNotice onRetry={() => void profileQuery.refetch()}>
                    {apiErrorMessage(profileQuery.error, "No se pudo cargar el perfil del colegio.")}
                </ErrorNotice>
            ) : (
                <>
                    {!profile?.id && (
                        <div role="status" className="rounded-xl border px-4 py-3 text-sm"
                             style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)", color: "var(--text-secondary)"}}>
                            <i className="fa fa-circle-info me-2" aria-hidden="true"/>
                            {canEdit
                                ? "Aún no se ha completado el perfil del colegio. Pulsa «Editar perfil» para llenar los datos que conozcas."
                                : "Aún no se ha completado el perfil del colegio."}
                        </div>
                    )}

                    <section className="overflow-hidden rounded-ds-lg border border-line bg-surface shadow-ds-card">
                        <div className="h-24 bg-gradient-to-r from-accent-soft to-surface-soft sm:h-28" aria-hidden="true"/>
                        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between">
                            <div className="-mt-12 flex min-w-0 flex-col gap-3 sm:-mt-14 sm:flex-row sm:items-end sm:gap-5">
                                <SchoolLogo src={profile?.logo} name={profile?.name} className="size-24 border-4 border-surface shadow-ds-card sm:size-28"/>
                                <div className="min-w-0 space-y-1 sm:pb-1">
                                    <h2 className="truncate text-2xl font-bold text-fg">{profile?.name ?? "Colegio"}</h2>
                                    <p className="text-sm text-fg-secondary">
                                        <i className="fa fa-user-tie me-2 text-fg-muted" aria-hidden="true"/>
                                        {values.directorName ? `Dirección: ${values.directorName}` : "Sin director indicado"}
                                    </p>
                                </div>
                            </div>
                            {canEdit && (
                                <Button variant="secondary" leadingIcon="fa-pen" className="self-start sm:self-end" onClick={() => setEditing(true)}>
                                    Editar perfil
                                </Button>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
                            {values.sigerdCode ? <Badge tone="accent" icon="fa-hashtag">{`SIGERD ${values.sigerdCode}`}</Badge> : <Badge>Sin código SIGERD</Badge>}
                            {values.sector && <Badge tone="info" icon="fa-landmark">{SchoolSectorLabel[values.sector]}</Badge>}
                            {values.zone && <Badge tone="neutral" icon="fa-location-dot">{`Zona ${SchoolZoneLabel[values.zone].toLowerCase()}`}</Badge>}
                            {(profile?.shifts ?? []).map((shift) => <Badge key={shift.id} tone="success" icon="fa-clock">{shift.name}</Badge>)}
                        </div>
                    </section>

                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <DetailSection title="Datos generales" description="Códigos con los que el Ministerio de Educación reconoce al centro.">
                            <InfoList items={identificationItems(values)}/>
                        </DetailSection>
                        <DetailSection title="Ubicación y jornadas" description="Regional, distrito, sector y zona del centro, y sus jornadas.">
                            <InfoList items={locationItems(values, shiftList)}/>
                        </DetailSection>
                    </div>

                    {!canEdit && (
                        <p className="text-xs" style={{color: "var(--text-tertiary)"}}>
                            Solo lectura: tu rol no tiene permiso para editar el perfil del colegio.
                        </p>
                    )}

                    {canEdit && (
                        <SchoolProfileWizard open={editing} onClose={() => setEditing(false)} profile={profile} shifts={shifts}
                                             shiftsPending={shiftsQuery.isPending} shiftsFailed={shiftsQuery.isError}
                                             onRetryShifts={() => void shiftsQuery.refetch()}/>
                    )}
                </>
            )}
        </div>
    );
};
