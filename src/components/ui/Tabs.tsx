import {ComponentPropsWithoutRef, ReactNode} from "react";
import {Tabs as TabsPrimitive} from "radix-ui";
import {cn} from "../../lib/cn.ts";
import {Icon, IconName} from "./Icon.tsx";

/** Pestañas de contenido (flechas izquierda/derecha, `aria-selected` y panel asociado). Para pestañas que son rutas, usar `SectionTabs`. */
const TabsRoot = TabsPrimitive.Root;

const TabsList = ({className, ...props}: ComponentPropsWithoutRef<typeof TabsPrimitive.List>) => (
    <TabsPrimitive.List
        className={cn("inline-flex max-w-full gap-1 overflow-x-auto rounded-ds-lg border border-line bg-surface-soft p-1", className)}
        {...props}
    />
);

type TabsTriggerProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
    icon?: IconName;
    count?: number;
    children: ReactNode;
};

const TabsTrigger = ({icon, count, className, children, ...props}: TabsTriggerProps) => (
    <TabsPrimitive.Trigger
        className={cn(
            "inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-ds-md px-3 text-sm font-semibold text-fg-secondary",
            "transition-colors duration-fast hover:text-fg",
            "data-[state=active]:bg-surface data-[state=active]:text-accent-deep data-[state=active]:shadow-soft",
            className,
        )}
        {...props}
    >
        {icon && <Icon name={icon}/>}
        {children}
        {count !== undefined && (
            <span className="rounded-full bg-accent-soft px-1.5 text-2xs font-bold text-accent-deep">{count}</span>
        )}
    </TabsPrimitive.Trigger>
);

const TabsContent = ({className, ...props}: ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) => (
    <TabsPrimitive.Content className={cn("mt-4 focus-visible:outline-none", className)} {...props}/>
);

export const Tabs = Object.assign(TabsRoot, {List: TabsList, Trigger: TabsTrigger, Content: TabsContent});
