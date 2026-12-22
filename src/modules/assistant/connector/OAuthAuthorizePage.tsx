import {useMemo, useState} from "react";
import {Navigate, useLocation, useNavigate} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {AssistantService} from "../../../services/assistant/AssistantService.ts";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {useCurrentOrganization} from "../../shared/main/navbarQueries.ts";
import {LoadingPage} from "../../../components/io/output/LoadingPage.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {Card} from "../../../components/ui/Card.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {APP_SHORT_NAME} from "../../../app/config/branding.ts";
import {rememberReturnTo} from "../../auth/returnTo.ts";
import {readCompanyId} from "../../../services/BaseService.ts";

/** Dónde termina la persona: la dirección de retorno de la app, con el error si no se aprueba. */
const deniedUrl = (redirectUri: string, state: string | null): string => {
    const target = new URL(redirectUri);
    target.searchParams.set("error", "access_denied");
    if (state) target.searchParams.set("state", state);
    return target.toString();
};

/**
 * Una app de IA pide conectarse a Aula en nombre de la persona (OAuth). La persona ve quién pide el acceso y en qué
 * organización; al aprobar vuelve a la app con un código de un solo uso. No se comparten contraseñas.
 */
export const OAuthAuthorizePage = () => {
    const {search} = useLocation();
    const navigate = useNavigate();
    const {validating, authenticated, hasAuthority} = useAuthContext();
    const organization = useCurrentOrganization();
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState<string>();

    const params = useMemo(() => new URLSearchParams(search), [search]);
    const clientId = params.get("client_id") ?? "";
    const redirectUri = params.get("redirect_uri") ?? "";
    const state = params.get("state");
    const codeChallenge = params.get("code_challenge") ?? "";
    const method = params.get("code_challenge_method") ?? "";
    const wellFormed = params.get("response_type") === "code" && !!clientId && !!redirectUri && !!codeChallenge && method === "S256";

    const ready = authenticated && !!readCompanyId();
    const client = useQuery({
        queryKey: ["assistant", "connector", "client", clientId],
        queryFn: () => AssistantService.instance.connectorClient(clientId),
        enabled: wellFormed && ready,
        retry: false,
        meta: {silent: true},
    });

    if (validating) return <LoadingPage/>;
    if (!authenticated) return <Navigate to="/auth/login" replace/>;
    if (!readCompanyId()) {
        rememberReturnTo(`/oauth/authorize${search}`);
        return <Navigate to="/auth/select-organization" replace/>;
    }

    const registered = client.data?.redirectUris.includes(redirectUri) ?? false;
    const host = (() => {
        try {
            return new URL(redirectUri).host || new URL(redirectUri).protocol;
        } catch {
            return redirectUri;
        }
    })();

    const allow = async () => {
        setBusy(true);
        setFailure(undefined);
        try {
            const {redirectUrl} = await AssistantService.instance.authorizeConnector({
                clientId, redirectUri, state: state ?? undefined, codeChallenge, codeChallengeMethod: method,
            });
            window.location.assign(redirectUrl);
        } catch (error) {
            setFailure((error as {message?: string})?.message ?? "No se pudo aprobar la conexión.");
            setBusy(false);
        }
    };

    const cancel = () => {
        if (registered) window.location.assign(deniedUrl(redirectUri, state));
        else navigate("/", {replace: true});
    };

    const switchOrganization = () => {
        rememberReturnTo(`/oauth/authorize${search}`);
        navigate("/auth/select-organization");
    };

    const invalid = !wellFormed || client.isError || (client.isSuccess && !registered);
    const allowed = hasAuthority(AuthorityKey.ASSISTANT_USE);

    return (
        <main className="flex min-h-screen items-center justify-center bg-surface-muted p-4">
            <Card as="section" elevated className="w-full max-w-md space-y-5" aria-labelledby="oauth-title">
                <header className="space-y-2 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-xl text-white"
                          style={{background: "linear-gradient(145deg, #34d399, #059669)"}}>
                        <i className="fa fa-wand-magic-sparkles" aria-hidden="true"/>
                    </span>
                    <h1 id="oauth-title" className="text-xl font-semibold text-fg">Conectar Aula a tu IA</h1>
                </header>

                {invalid && (
                    <p role="alert" className="rounded-ds-lg border border-line bg-surface-soft p-3 text-sm text-fg-secondary">
                        Esta solicitud de conexión no es válida. Vuelve a la app de IA e inténtalo de nuevo.
                    </p>
                )}

                {!invalid && !allowed && (
                    <p role="alert" className="rounded-ds-lg border border-line bg-surface-soft p-3 text-sm text-fg-secondary">
                        Tu usuario no tiene permiso para usar el asistente en esta organización. Pídelo a quien administra {APP_SHORT_NAME}.
                    </p>
                )}

                {!invalid && allowed && (
                    <>
                        {client.isPending ? (
                            <p className="text-center text-sm text-fg-secondary">Verificando la aplicación…</p>
                        ) : (
                            <>
                                <p className="text-center text-sm text-fg-secondary">
                                    <strong className="text-fg">{client.data?.name}</strong> quiere conectarse a Aula en{" "}
                                    <strong className="text-fg">{organization.data?.name ?? "tu organización"}</strong>.
                                </p>
                                <ul className="space-y-1.5 rounded-ds-lg border border-line bg-surface-soft p-3 text-sm text-fg-secondary">
                                    <li><i className="fa fa-check me-2 text-status-success" aria-hidden="true"/>Consultar cobros, facturas y pagos</li>
                                    <li><i className="fa fa-check me-2 text-status-success" aria-hidden="true"/>Consultar notas, asistencia y cursos (los estudiantes aparecen como códigos, sin nombres)</li>
                                    <li><i className="fa fa-check me-2 text-status-success" aria-hidden="true"/>Explicarte cómo usar el sistema</li>
                                    <li><i className="fa fa-xmark me-2 text-status-danger" aria-hidden="true"/>No registra pagos ni cambia datos</li>
                                </ul>
                                <p className="text-xs text-fg-secondary">
                                    Solo verá lo que tu usuario puede ver. Las consultas las procesa la IA de esa app y gastan sus tokens.
                                    Volverás a <strong>{host}</strong>. Puedes quitar el acceso en cualquier momento desde esa app.
                                </p>
                            </>
                        )}
                        {failure && <p role="alert" className="text-sm text-status-danger">{failure}</p>}
                        <div className="flex flex-col gap-2 sm:flex-row-reverse">
                            <Button className="flex-1" onClick={allow} loading={busy} disabled={client.isPending}>Permitir</Button>
                            <Button className="flex-1" variant="secondary" onClick={cancel} disabled={busy}>Cancelar</Button>
                        </div>
                        <p className="text-center text-xs text-fg-secondary">
                            ¿Otra organización?{" "}
                            <button type="button" className="font-semibold underline" onClick={switchOrganization}>Cambiar de organización</button>
                        </p>
                    </>
                )}

                {(invalid || !allowed) && (
                    <Button className="w-full" variant="secondary" onClick={() => navigate("/", {replace: true})}>Ir a {APP_SHORT_NAME}</Button>
                )}
            </Card>
        </main>
    );
};
