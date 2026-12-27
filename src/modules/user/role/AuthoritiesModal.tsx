import {ChangeEvent, KeyboardEvent, UIEvent, useEffect, useMemo, useState} from "react";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import clsx from "clsx";
import {LoadingContent} from "../../../components/io/output/LoadingContent.tsx";
import {AuthorityService} from "../../../services/user/AuthorityService.ts";
import {RoleService} from "../../../services/user/RoleService.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {UserAuthority} from "../../../domain/model/user/user.ts";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {ConfirmDialog} from "../../../components/overlay/ConfirmDialog.tsx";
import {useFilterEmitter} from "../../../hooks/useFilterEmitter.ts";
import {useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {apiErrorDetail} from "../../../utils/apiError.ts";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {localizeAuthority} from "../../../domain/model/user/authorityLabels.ts";

type AuthoritiesModalProps = {
    open: boolean;
    onClose: () => void;
    roleName?: string;
    roleId: number;
    initialAuthorities: number[];
    onSaved: () => void;
};

const authorityService = AuthorityService.instance;
const roleService = RoleService.instance;

export const AuthoritiesModal = ({open, onClose, roleName, roleId, initialAuthorities, onSaved,}: AuthoritiesModalProps) => {
    const queryClient = useQueryClient();

    const [authorities, setAuthorities] = useState<Page<UserAuthority>>(Pagination.empty<UserAuthority>());
    const [page, setPage] = useState(0);
    const [selected, setSelected] = useState<number[]>([]);
    const [original, setOriginal] = useState<number[]>([]);
    const [search, setSearch] = useState<string>("");
    const [searchInput, setSearchInput] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [saving, setSaving] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    useEffect(() => {
        if (!open) return;
        // Se ignora la respuesta de una búsqueda que ya fue reemplazada por otra.
        let stale = false;
        setIsLoading(true);
        const pagination = Pagination.of(page, 30);
        const fetchAuthorities = search.trim() ? authorityService.search(search, pagination) : authorityService.getAll({sort: "createdAt,desc", ...pagination});
        fetchAuthorities.then((response) => {
            if (stale) return;
            setAuthorities((current) => ({
                ...response,
                content: page === 0 ? response.content : [...current.content, ...response.content],
            }));
            setHasMore(page + 1 < (response.page?.totalPages ?? 1));
        }).finally(() => {
            if (!stale) setIsLoading(false);
        });
        return () => {
            stale = true;
        };
    }, [open, page, search]);

    const query = useMemo(() => ({term: searchInput}), [searchInput]);
    useFilterEmitter(query, ({term}) => setSearch(term));

    useEffect(() => {
        if (!open) return;
        const init = initialAuthorities ?? [];
        setSelected(init);
        setOriginal(init);
    }, [open, initialAuthorities]);

    useEffect(() => {
        if (!open) {
            setSearch("");
            setSearchInput("");
            setAuthorities(Pagination.empty<UserAuthority>());
            setPage(0);
            setHasMore(true);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        setPage(0);
        setHasMore(true);
        setAuthorities(Pagination.empty<UserAuthority>());
    }, [open, search]);

    const handleCheckboxChange = (e: ChangeEvent<HTMLInputElement>, id: number) => {
        setSelected(prev => (e.target.checked ? [...prev, id] : prev.filter(x => x !== id)));
    };

    const handleSave = async () => {
        setSaving(true);
        const toAssign = selected.filter(id => !original.includes(id));
        const toUnassign = original.filter(id => !selected.includes(id));
        try {
            if (toAssign.length) await roleService.assign(roleId, toAssign);
            if (toUnassign.length) await roleService.unassign(roleId, toUnassign);
            void queryClient.invalidateQueries({queryKey: queryKeys.roles.all});
            toast.success("Permisos guardados con éxito.");
            onSaved();
            onClose();
        } catch (error: unknown) {
            toast.error(apiErrorDetail(error, "No se pudieron guardar los permisos."));
            void queryClient.invalidateQueries({queryKey: queryKeys.roles.all});
        } finally {
            setSaving(false);
        }
    };

    const removedCount = original.filter(id => !selected.includes(id)).length;

    /** Guardar quitando permisos se confirma antes. */
    const requestSave = () => removedCount ? setConfirming(true) : void handleSave();

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") setSearch(searchInput);
    };

    const handleScroll = (event: UIEvent<HTMLDivElement>) => {
        const element = event.currentTarget;
        if (isLoading || !hasMore || element.scrollTop + element.clientHeight < element.scrollHeight - 80) return;
        setPage((current) => current + 1);
    };

    return (
        <LeftModal isOpen={open} onClose={onClose} title="Permisos del rol" className="w-[min(420px,100vw)]">
            <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-4 pt-4">
                <p className="text-sm text-fg-secondary">
                    Rol <strong className="text-fg">{roleName}</strong>
                </p>

                <label className="input input-sm w-full shrink-0">
                    <i className="fa fa-search me-1" aria-hidden="true"/>
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                           onKeyDown={handleKeyDown} placeholder="Buscar permisos" aria-label="Buscar permisos"/>
                </label>

                <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                    {(isLoading || saving) && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface/70">
                            <LoadingContent loading className="py-10"/>
                        </div>
                    )}
                    <div className="flex-grow scrollable-y-auto" onScroll={handleScroll}>
                        {authorities.content.length > 0 ? (
                            <ul className="divide-y divide-[var(--border-soft)]">
                                {authorities.content.map(localizeAuthority).map((auth) => {
                                    const checked = selected.includes(auth.id);
                                    return (
                                        <li key={auth.id}
                                            className={clsx("flex cursor-pointer items-center gap-3 py-2 ps-2 transition-colors",
                                                checked ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-muted)]")}
                                            onClick={() =>
                                                handleCheckboxChange(
                                                    {target: {checked: !checked}} as ChangeEvent<HTMLInputElement>,
                                                    auth.id
                                                )
                                            }
                                        >
                                            <input aria-label={auth.name}
                                                   type="checkbox"
                                                   checked={checked}
                                                   onClick={(e) => e.stopPropagation()}
                                                   onChange={(e) => handleCheckboxChange(e, auth.id)}
                                                   className="ml-1 h-4 w-4 cursor-pointer accent-[var(--accent)]"
                                            />
                                            <div className="flex flex-1 flex-col leading-tight">
                                                <span className="text-[13px] font-medium text-fg">{auth.name}</span>
                                                <span className="text-xs text-fg-muted">
                                                    {auth.description || "Permiso del sistema."}
                                                </span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : !isLoading && (
                            <div className="flex h-48 items-center justify-center text-sm text-fg-muted">
                                No hay permisos disponibles.
                            </div>
                        )}
                    </div>

                    {hasMore && !isLoading && authorities.content.length > 0 && (
                        <div className="py-3 text-center text-xs font-semibold text-fg-muted">Desplázate para cargar más permisos</div>
                    )}
                </div>

                <p className="text-xs text-fg-muted md:hidden">En el teléfono solo puedes consultar los permisos.</p>
            </div>

            <FormFooter onCancel={onClose} onSubmit={requestSave} pending={saving} className="max-md:[&_.btn-primary]:hidden"/>

            <ConfirmDialog isOpen={confirming} title="Quitar permisos"
                           description={`Vas a quitar ${removedCount} ${removedCount === 1 ? "permiso" : "permisos"} del rol ${roleName ?? ""}. Los usuarios con este rol dejarán de tenerlos.`}
                           confirmLabel="Quitar y guardar"
                           onConfirm={() => {
                               setConfirming(false);
                               void handleSave();
                           }}
                           onCancel={() => setConfirming(false)}/>
        </LeftModal>
    );
};
