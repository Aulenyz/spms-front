import clsx from "clsx";
import {Link} from "react-router-dom";

export type SectionTab = {
    icon?: string;
    label: string;
    to: string;
    active: boolean;
    helper?: string;
};

export const SectionTabs = ({tabs, label = "Secciones"}: { tabs: SectionTab[]; label?: string }) => {
    return (
        <nav className="section-tabs" aria-label={label}>
            {tabs.map((tab) => (
                <Link key={tab.to} to={tab.to} aria-current={tab.active ? "page" : undefined} className={clsx("section-tab", {"section-tab-active": tab.active})}>
                    {tab.icon && <i className={`fa ${tab.icon} text-sm`} aria-hidden="true"/>}
                    <span>{tab.label}</span>
                    {tab.helper && <small>{tab.helper}</small>}
                </Link>
            ))}
        </nav>
    );
};
