import {Suspense, useMemo, useState} from "react";
import {DEFAULT_AVATAR, showDefaultAvatar} from "../../../assets/images/defaultAvatar.ts";
import clsx from "clsx";
import {NavLink, useLocation} from "react-router-dom";
import {toast} from "react-toastify";
import logo from "../../../assets/images/logo.webp";
import {navigationSections, secondaryQuickLinks} from "../../../app/navigation/menu.ts";
import {APP_DESCRIPTOR, APP_SHORT_NAME} from "../../../app/config/branding.ts";
import {lazyPage} from "../../../app/routing/lazyPage.ts";
import {useMountOnOpen} from "../../../hooks/useMountOnOpen.ts";
import {SchoolCalendarControls} from "./SchoolCalendarControls.tsx";
import {useBillingSettings} from "../../billing/useBillingSettings.ts";
import {AuthContextValue, useAuthContext} from "../../../contexts/AuthContext.tsx";
import {useAssistantStatus} from "../../assistant/useAiAssistant.ts";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";

// El modal de cobro (804 líneas y servicios de facturación) se descarga al abrirlo.
const RegisterPaymentModal = lazyPage(() => import("../../billing/payment/RegisterPaymentModal.tsx"), "RegisterPaymentModal");

type MainSidebarProps = {
    collapsed: boolean;
    mobileOpen: boolean;
    onCloseMobile: () => void;
    onToggleCollapse: () => void;
};

export const MainSidebar = ({
                                collapsed,
                                mobileOpen,
                                onCloseMobile,
                            }: MainSidebarProps) => {
    const location = useLocation();
    const {current, hasAuthority}: AuthContextValue = useAuthContext();
    const [showCollectionModal, setShowCollectionModal] = useState(false);
    const mountCollectionModal = useMountOnOpen(showCollectionModal);
    const [query, setQuery] = useState("");
    const [openSections, setOpenSections] = useState<string[]>([
        navigationSections[0]?.title ?? "",
        navigationSections[1]?.title ?? "",
    ]);

    const {taxesEnabled} = useBillingSettings();
    const assistantEnabled = Boolean(useAssistantStatus(hasAuthority(AuthorityKey.ASSISTANT_USE)).data?.enabled);

    const filteredSections = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();

        const visibleSections = navigationSections
            .map((section) => ({
                ...section,
                items: section.items.filter((item) => hasAuthority(item.authority)
                    && (item.feature !== "taxes" || taxesEnabled) && (item.feature !== "assistant" || assistantEnabled)),
            }))
            .filter((section) => section.items.length > 0);

        if (!normalizedQuery) {
            return visibleSections;
        }

        return visibleSections
            .map((section) => ({
                ...section,
                items: section.items.filter((item) => item.label.toLowerCase().includes(normalizedQuery)),
            }))
            .filter((section) => section.items.length > 0);
    }, [hasAuthority, query, taxesEnabled, assistantEnabled]);

    const visibleQuickLinks = useMemo(
        () => secondaryQuickLinks.filter((item) => hasAuthority(item.authority)),
        [hasAuthority]
    );

    const toggleSection = (title: string) => {
        setOpenSections((currentSections) => (
            currentSections.includes(title)
                ? currentSections.filter((sectionTitle) => sectionTitle !== title)
                : [...currentSections, title]
        ));
    };

    const handleQuickAction = (action?: string) => {
        if (action === "collection") {
            setShowCollectionModal(true);
            onCloseMobile();
            return;
        }

        toast.info("Esta sección aún no está disponible.");
    };

    return (
        <>
            <div
                className={clsx("app-sidebar-backdrop", {"app-sidebar-backdrop-visible": mobileOpen})}
                onClick={onCloseMobile}
            />

            <aside className={clsx("app-sidebar", {
                "app-sidebar-open": mobileOpen,
                "app-sidebar-collapsed": collapsed,
            })}>
                <div className={clsx("app-sidebar-panel", {"app-sidebar-collapsed": collapsed})}>

                    <div className="app-sidebar-header">
                        <NavLink to="/home" className="app-brand" onClick={onCloseMobile}>
                            <span className="app-brand-mark">
                                <img src={logo} alt={APP_SHORT_NAME} className="app-brand-mark-image"/>
                            </span>
                            {!collapsed && (
                                <span className="app-brand-copy">
                                    <strong>{APP_SHORT_NAME}</strong>
                                    <small>{APP_DESCRIPTOR}</small>
                                </span>
                            )}
                        </NavLink>
                    </div>

                    <div className="app-sidebar-body">
                        {/* La barra superior no tiene sitio para el año escolar en pantallas estrechas. */}
                        <div className="flex flex-wrap items-center gap-2 empty:hidden lg:hidden">
                            <SchoolCalendarControls/>
                        </div>

                        {!collapsed && (
                            <div className="sidebar-search-wrap">
                                <i className="fa fa-search sidebar-search-icon"/>
                                <input aria-label="Buscar módulo"
                                    type="text"
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Buscar módulo"
                                    className="sidebar-search-input"
                                />
                            </div>
                        )}

                        {filteredSections.map((section) => {
                            const isOpen = query ? true : openSections.includes(section.title);
                            const hasActiveItem = section.items.some((item) => (
                                item.to ? location.pathname.startsWith(item.to.replace("/list", "")) : false
                            ));

                            return (
                                <section key={section.title} data-tone={section.tone} className="sidebar-section sidebar-accordion">
                                    {!collapsed && (
                                        <button
                                            type="button"
                                            onClick={() => toggleSection(section.title)}
                                            className={clsx("sidebar-accordion-trigger", {
                                                "sidebar-accordion-trigger-active": hasActiveItem,
                                            })}
                                        >
                                            <span className="sidebar-accordion-title">
                                                <span className="sidebar-tone-dot"/>
                                                {section.title}
                                            </span>
                                            <i className={`fa ${isOpen ? "fa-chevron-up" : "fa-chevron-down"} text-[10px]`}/>
                                        </button>
                                    )}

                                    {(collapsed || isOpen) && (
                                        <div className="space-y-1.5">
                                            {section.items.map((item) => (
                                                item.to ? (
                                                    <NavLink
                                                        key={item.label}
                                                        to={item.to}
                                                        onClick={onCloseMobile}
                                                        aria-label={item.label}
                                                        title={collapsed ? item.label : undefined}
                                                        className={({isActive}) => clsx("sidebar-nav-item", {
                                                            "sidebar-nav-item-active": isActive,
                                                            "sidebar-nav-item-collapsed": collapsed,
                                                        })}
                                                    >
                                                        <span className="sidebar-nav-icon">
                                                            <i className={`fa ${item.icon}`}/>
                                                        </span>
                                                        {collapsed && (
                                                            <span
                                                                className="sidebar-collapsed-tooltip">{item.label}</span>
                                                        )}
                                                        {!collapsed && (
                                                            <span className="min-w-0">
                                                                <span className="sidebar-nav-label-row">
                                                                    <span
                                                                        className="sidebar-nav-label">{item.label}</span>
                                                                    {item.badge && <span
                                                                        className="sidebar-badge">{item.badge}</span>}
                                                                </span>
                                                            </span>
                                                        )}
                                                    </NavLink>
                                                ) : (
                                                    <button
                                                        key={item.label}
                                                        type="button"
                                                        onClick={() => handleQuickAction(item.action)}
                                                        aria-label={item.label}
                                                        title={collapsed ? item.label : undefined}
                                                        className={clsx("sidebar-nav-item w-full text-left", {
                                                            "sidebar-nav-item-collapsed": collapsed,
                                                        })}
                                                    >
                                                        <span className="sidebar-nav-icon">
                                                            <i className={`fa ${item.icon}`}/>
                                                        </span>
                                                        {collapsed && (
                                                            <span
                                                                className="sidebar-collapsed-tooltip">{item.label}</span>
                                                        )}
                                                        {!collapsed && (
                                                            <span className="min-w-0">
                                                                <span className="sidebar-nav-label-row">
                                                                    <span
                                                                        className="sidebar-nav-label">{item.label}</span>
                                                                    {item.badge && <span
                                                                        className="sidebar-badge">{item.badge}</span>}
                                                                </span>
                                                            </span>
                                                        )}
                                                    </button>
                                                )
                                            ))}
                                        </div>
                                    )}
                                </section>
                            );
                        })}

                        {!collapsed && visibleQuickLinks.length > 0 && (
                            <section className="sidebar-promo" data-tone="teal">
                                <span className="sidebar-section-title">Accesos</span>
                                <div className="grid gap-1.5">
                                            {visibleQuickLinks.map((item) => (
                                                item.to ? (
                                                    <NavLink
                                                        key={item.label}
                                                        to={item.to}
                                                        onClick={onCloseMobile}
                                                        className="sidebar-quick-link"
                                                    >
                                                        <span className="sidebar-nav-icon">
                                                            <i className={`fa ${item.icon}`}/>
                                                        </span>
                                                        <span className="sidebar-nav-label-row">
                                                            <span className="sidebar-nav-label">{item.label}</span>
                                                            {item.badge && <span className="sidebar-badge">{item.badge}</span>}
                                                        </span>
                                                    </NavLink>
                                                ) : (
                                                    <button
                                                        key={item.label}
                                                        type="button"
                                                        onClick={() => handleQuickAction()}
                                                        className="sidebar-quick-link"
                                                    >
                                                        <span className="sidebar-nav-icon">
                                                            <i className={`fa ${item.icon}`}/>
                                                        </span>
                                                        <span className="sidebar-nav-label-row">
                                                            <span className="sidebar-nav-label">{item.label}</span>
                                                            {item.badge && <span className="sidebar-badge">{item.badge}</span>}
                                                        </span>
                                                    </button>
                                                )
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    <div className="app-sidebar-footer">
                        <div className="app-user-card">
                            <img
                                src={current?.info.image || DEFAULT_AVATAR}
                                alt=""
                                onError={showDefaultAvatar}
                                className="h-11 w-11 shrink-0 rounded-2xl object-cover"
                            />
                            {!collapsed && (
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                        {current?.info.firstname} {current?.info.lastname}
                                    </p>
                                    <p className="truncate text-xs text-[var(--text-secondary)]">
                                        {current?.email ?? current?.username}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </aside>

            {mountCollectionModal && (
                <Suspense fallback={null}>
                    <RegisterPaymentModal isOpen={showCollectionModal} onClose={() => setShowCollectionModal(false)}/>
                </Suspense>
            )}
        </>
    );
};

export default MainSidebar;
