import {FormEvent, useState} from "react";
import {useBillingSettings} from "../../billing/useBillingSettings.ts";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {TaxCategory} from "../../../domain/model/product/Product.ts";
import {TaxCategoryService} from "../../../services/product/TaxCategoryService.ts";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {PageToolbar} from "../../../components/ui/data/PageToolbar.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {FormField} from "../../../components/forms/FormField.tsx";
import {FormFooter} from "../../../components/forms/FormFooter.tsx";
import {FormIntro} from "../../../components/forms/FormIntro.tsx";
import {ConfirmDialog} from "../../../components/overlay/ConfirmDialog.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {LeftModal} from "../../../components/shared/LeftModal.tsx";
import {apiErrorDetail} from "../../../utils/apiError.ts";

const taxService = TaxCategoryService.instance;
const percent = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;
/**
 * Impuestos que se aplican a los conceptos de pago. Los del sistema (Exento, ITBIS 18%) solo permiten
 * cambiar el nombre; los demás se crean, editan y activan o inactivan aquí.
 */
export const ListTaxPage = () => {
    const {taxesEnabled} = useBillingSettings();
    const {hasAuthority} = useAuthContext();
    const canEdit = hasAuthority(AuthorityKey.CATALOG_EDIT);
    const queryClient = useQueryClient();
    const [editing, setEditing] = useState<TaxCategory | null | undefined>(undefined);
    const taxesQuery = useQuery({
        queryKey: queryKeys.taxes,
        queryFn: ({signal}) => taxService.withSignal(signal).list(),
        meta: {errorMessage: "No se pudieron cargar los impuestos."},
    });
    // Con los impuestos desactivados no se lista ninguno: la tabla explica cómo activarlos.
    const taxes = taxesEnabled ? taxesQuery.data ?? [] : [];
    const columns = canEdit ? 5 : 4;

    return (
        <div className="space-y-6">
            <PageHeader title="Listado de impuestos"
                        description="Los impuestos que se aplican a cada concepto de pago. La educación suele estar exenta de ITBIS."/>

            {taxesEnabled && canEdit && (
                <PageToolbar>
                    <Button size="sm" leadingIcon="fa-plus" onClick={() => setEditing(null)}>
                        Nuevo impuesto
                    </Button>
                </PageToolbar>
            )}

            <DataTableCard title="Impuestos" description="Los que tienen candado son del sistema y no se modifican.">
                <div className="relative overflow-x-auto [container-type:inline-size]">
                    <table className="table-shell" aria-busy={(taxesEnabled && taxesQuery.isPending) || undefined}>
                        <caption className="sr-only">Listado de impuestos</caption>
                        <thead>
                        <tr>
                            <th scope="col">Impuesto</th>
                            <th scope="col">Código</th>
                            <th scope="col" className="text-right">Tasa</th>
                            <th scope="col">Estado</th>
                            {canEdit && <th scope="col"><span className="sr-only">Acciones</span></th>}
                        </tr>
                        </thead>
                        <tbody>
                        {taxesEnabled ? (
                            <TableState colSpan={columns}
                                        loading={taxesQuery.isPending}
                                        failed={taxesQuery.isError && taxes.length === 0}
                                        error={taxesQuery.error}
                                        onRetry={() => void taxesQuery.refetch()}
                                        errorTitle="No se pudieron cargar los impuestos"
                                        empty={!taxesQuery.isPending && !taxesQuery.isError && taxes.length === 0}
                                        emptyTitle="Sin impuestos"
                                        emptyDescription="Crea el primer impuesto del colegio."
                                        icon="fa-percent"/>
                        ) : (
                            <TableState colSpan={columns} empty emptyTitle="Los impuestos están desactivados"
                                        emptyDescription="Actívalos en Configuración → Facturación si el colegio cobra ITBIS."
                                        icon="fa-percent"/>
                        )}

                        {taxes.map((tax) => (
                            <tr key={tax.id}>
                                <td>
                                    <strong>{tax.name}</strong>
                                    {tax.systemKey && (
                                        <span className="ms-2 text-xs text-[var(--text-tertiary)]" title="Del sistema">
                                            <i className="fa fa-lock" aria-hidden="true"/>
                                            <span className="sr-only">Del sistema</span>
                                        </span>
                                    )}
                                </td>
                                <td>{tax.code}</td>
                                <td className="text-right">{percent(tax.rate)}</td>
                                <td><StatusDot tone={tax.active ? "success" : "muted"}>{tax.active ? "Activo" : "Inactivo"}</StatusDot></td>
                                {canEdit && <td className="text-right">
                                    {tax.systemKey
                                        ? <span className="text-xs text-[var(--text-tertiary)]" title="Los impuestos del sistema no se modifican">Del sistema</span>
                                        : (
                                            <button type="button" className="table-link whitespace-nowrap max-sm:min-h-10 max-sm:min-w-10 max-sm:justify-center"
                                                    title="Editar" aria-label="Editar impuesto" onClick={() => setEditing(tax)}>
                                                <i className="fa fa-pen" aria-hidden="true"/>
                                                <span className="max-sm:sr-only">Editar</span>
                                            </button>
                                        )}
                                </td>}
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>

            <LeftModal title={editing ? "Editar impuesto" : "Nuevo impuesto"} isOpen={editing !== undefined}
                       onClose={() => setEditing(undefined)} className="w-[min(420px,100vw)]">
                {editing !== undefined && (
                    <TaxForm tax={editing} onDone={() => setEditing(undefined)}
                             onSaved={() => void queryClient.invalidateQueries({queryKey: queryKeys.taxes})}/>
                )}
            </LeftModal>
        </div>
    );
};

const TaxForm = ({tax, onDone, onSaved}: {tax: TaxCategory | null; onDone: () => void; onSaved: () => void}) => {
    const locked = Boolean(tax?.systemKey);
    const [code, setCode] = useState(tax?.code ?? "");
    const [name, setName] = useState(tax?.name ?? "");
    const [rate, setRate] = useState(tax ? String(Number((tax.rate * 100).toFixed(2))) : "");
    const [active, setActive] = useState(tax?.active ?? true);
    const [saving, setSaving] = useState(false);
    const [confirmingInactive, setConfirmingInactive] = useState(false);
    const rateValue = Number(rate);
    const valid = Boolean(code.trim() && name.trim()) && rate !== "" && rateValue >= 0 && rateValue <= 100;

    const save = async () => {
        setSaving(true);
        try {
            const payload = {code: code.trim(), name: name.trim(), rate: Number((rateValue / 100).toFixed(4)), active};
            if (tax) await taxService.updateTax(tax.id, payload);
            else await taxService.createTax(payload);
            toast.success(tax ? "Impuesto actualizado con éxito." : "Impuesto creado con éxito.");
            onSaved();
            onDone();
        } catch (error) {
            toast.error(apiErrorDetail(error, "No se pudo guardar el impuesto."));
        } finally {
            setSaving(false);
            setConfirmingInactive(false);
        }
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!valid) return;
        if (tax?.active && !active) setConfirmingInactive(true);
        else void save();
    };

    return (
        <>
            <form className="flex h-full min-h-0 flex-col" onSubmit={submit}>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4 pt-4">
                    <FormIntro icon={locked ? "fa-lock" : "fa-percent"}>
                        {locked ? "Impuesto del sistema: solo puedes cambiar el nombre." : "La tasa se aplica a los conceptos de pago que usen este impuesto."}
                    </FormIntro>
                    <FormField label="Nombre" required>
                        <input className="input input-sm" value={name} maxLength={64} onChange={(event) => setName(event.target.value)}/>
                    </FormField>
                    <div className="grid grid-cols-2 gap-3">
                        <FormField label="Código" required>
                            <input className="input input-sm uppercase" value={code} maxLength={20} disabled={locked}
                                   onChange={(event) => setCode(event.target.value)}/>
                        </FormField>
                        <FormField label="Tasa (%)" required
                                   error={rate !== "" && (rateValue < 0 || rateValue > 100) ? "Debe estar entre 0 y 100." : undefined}>
                            <input className="input input-sm" type="number" min={0} max={100} step="0.01" value={rate} disabled={locked}
                                   onChange={(event) => setRate(event.target.value)}/>
                        </FormField>
                    </div>
                    {!locked && (
                        <label className="flex items-center gap-3 rounded-xl border p-3 text-sm" style={{borderColor: "var(--border-soft)"}}>
                            <input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={active}
                                   onChange={(event) => setActive(event.target.checked)}/>
                            Activo
                        </label>
                    )}
                </div>
                <FormFooter onCancel={onDone} pending={saving} disabled={!valid}/>
            </form>

            <ConfirmDialog isOpen={confirmingInactive} title={`Inactivar ${tax?.name ?? "impuesto"}`}
                           description="Dejará de estar disponible para los conceptos de pago. Puedes activarlo de nuevo."
                           confirmLabel="Inactivar" loading={saving}
                           onConfirm={() => void save()} onCancel={() => setConfirmingInactive(false)}/>
        </>
    );
};
