import {ReactNode} from "react";

/** Recuadro que abre los formularios de crear y editar. */
export const FormIntro = ({icon, title = "Datos principales", children}: { icon: string; title?: string; children: ReactNode }) => (
    <div className="rounded-[20px] border px-4 py-3" style={{borderColor: "var(--border-soft)", background: "var(--surface-muted)"}}>
        <div className="flex items-start gap-3">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  style={{background: "var(--accent-soft)", color: "var(--accent)"}}>
                <i className={`fa ${icon}`} aria-hidden="true"/>
            </span>
            <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{color: "var(--text-tertiary)"}}>{title}</p>
                <p className="mt-1 text-sm leading-6" style={{color: "var(--text-secondary)"}}>{children}</p>
            </div>
        </div>
    </div>
);
