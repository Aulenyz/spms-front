import {Link, useLocation} from "react-router-dom";
import {resolveRouteModule} from "../../../app/navigation/menu.ts";
import {Fragment, ReactNode} from "react";
import clsx from "clsx";

type PageHeaderProps = {
    eyebrow?: string;
    title: string;
    description?: string;
    actions?: ReactNode;
    className?: string;
    /** Clase Font Awesome; por defecto, el icono del módulo de la ruta actual. */
    icon?: string;
    breadcrumb?: {label: string; to?: string}[];
    /** Pestañas o navegación secundaria bajo el título. */
    tabs?: ReactNode;
};

export const PageHeader = ({eyebrow, title, description, actions, className, icon, breadcrumb, tabs}: PageHeaderProps) => {
    const {pathname} = useLocation();
    const module = resolveRouteModule(pathname);
    return (
        <section className={clsx("page-header", className)}>
            <div className="flex items-start gap-4">
                <span className="page-header-icon" aria-hidden="true">
                    <i className={`fa ${icon ?? module.icon}`}/>
                </span>
                <div className="space-y-2">
                    {breadcrumb && breadcrumb.length > 0 && (
                        <nav aria-label="Ruta de navegación" className="text-xs text-fg-secondary">
                            <ol className="flex flex-wrap items-center gap-1.5">
                                {breadcrumb.map((item, index) => (
                                    <Fragment key={`${item.label}-${index}`}>
                                        {index > 0 && <li aria-hidden="true">/</li>}
                                        <li aria-current={index === breadcrumb.length - 1 ? "page" : undefined}>
                                            {item.to ? <Link to={item.to} className="hover:underline">{item.label}</Link> : item.label}
                                        </li>
                                    </Fragment>
                                ))}
                            </ol>
                        </nav>
                    )}
                    {eyebrow && <span className="page-header-eyebrow">{eyebrow}</span>}
                    <div className="space-y-1">
                        <h1 className="page-title">{title}</h1>
                        {description && <p className="page-description">{description}</p>}
                    </div>
                    {tabs}
                </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </section>
    );
};
