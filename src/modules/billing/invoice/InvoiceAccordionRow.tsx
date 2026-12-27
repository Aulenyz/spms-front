import {useState} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {InvoiceService} from "../../../services/billing/BillingService.ts";
import {formatDate, Invoice, InvoiceStatus, money, PaymentMethodLabel, ReceiptStatus} from "../../../domain/billing/Invoice.ts";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {useCurrentOrganization} from "../../shared/main/navbarQueries.ts";
import {InvoiceStatusPill, ReceiptStatusPill} from "../components/BillingPills.tsx";
import {VoidDialog} from "../components/VoidDialog.tsx";
import {invoiceHtml, printHtml} from "../print/printDocuments.ts";
import {useBillingSettings} from "../useBillingSettings.ts";
import {RegisterPaymentModal} from "../payment/RegisterPaymentModal.tsx";
import {resolveLogo} from "../../shared/main/navbarUtils.ts";
import {TableDetailAction} from "../../../components/ui/data/TableDetailAction.tsx";
import {DetailField as Field, DetailRow, PrintRowAction} from "../components/ExpandableRow.tsx";

const OPEN = [InvoiceStatus.PENDING, InvoiceStatus.PARTIAL, InvoiceStatus.OVERDUE];

/** Columnas de la tabla de facturas; la fila del detalle las ocupa todas. */
export const INVOICE_COLUMNS = 5;

/** Una factura de la lista: "Detalles" la abre en el lugar, en una fila extra, con sus conceptos y pagos. */
export const InvoiceAccordionRow = ({invoice, open, onToggle}: {invoice: Invoice; open: boolean; onToggle: () => void}) => {
    const queryClient = useQueryClient();
    const {hasAuthority} = useAuthContext();
    const {taxesEnabled, requiresNcf} = useBillingSettings();
    const {data: organization} = useCurrentOrganization();
    const [printing, setPrinting] = useState(false);
    const [voiding, setVoiding] = useState(false);
    const [paying, setPaying] = useState(false);

    const detailsQuery = useQuery({
        queryKey: queryKeys.invoices.details(invoice.id),
        queryFn: ({signal}) => InvoiceService.instance.withSignal(signal).details(invoice.id),
        enabled: open,
        meta: {errorMessage: "No se pudo cargar la factura."},
    });
    const details = detailsQuery.data;
    const isOpen = OPEN.includes(invoice.status);
    const hasPayments = Boolean(details?.payments.some((payment) => payment.status === ReceiptStatus.PAID));
    const discounted = Number(details?.discountAmount ?? 0) > 0;

    const print = async () => {
        setPrinting(true);
        try {
            const loaded = await queryClient.fetchQuery({
                queryKey: queryKeys.invoices.details(invoice.id),
                queryFn: () => InvoiceService.instance.details(invoice.id),
            });
            printHtml(invoiceHtml(loaded, taxesEnabled, {name: organization?.name ?? "", document: organization?.document, logo: resolveLogo(organization?.logo) ?? undefined}));
        } catch {
            toast.error("No se pudo preparar la factura para imprimir.");
        } finally {
            setPrinting(false);
        }
    };

    const voidInvoice = useMutation({
        mutationFn: (reason: string) => InvoiceService.instance.voidInvoice(invoice.id, reason),
        onSuccess: (saved) => {
            queryClient.setQueryData(queryKeys.invoices.details(invoice.id), saved);
            [queryKeys.invoices.all, queryKeys.accounts.all, queryKeys.enrollments.all]
                .forEach((queryKey) => void queryClient.invalidateQueries({queryKey}));
            setVoiding(false);
            toast.success("Factura anulada con éxito.");
        },
        onError: (error) => toast.error((error as {message?: string})?.message ?? "No se pudo anular la factura."),
    });

    return (
        <>
            <tr>
                <td>
                    <button type="button" onClick={onToggle} className="block whitespace-nowrap text-left hover:underline">
                        <strong>{invoice.number}</strong>
                    </button>
                    {invoice.student ? (
                        <PermittedLink authority={AuthorityKey.INVOICES_VIEW} to={`/accounts/${invoice.student.id}`}
                                       className="hover:text-[var(--accent)] hover:underline">
                            {invoice.student.name}
                        </PermittedLink>
                    ) : <span className="text-[var(--text-tertiary)]">Sin estudiante</span>}
                </td>
                <td>
                    <span className="block whitespace-nowrap">{formatDate(invoice.dueDate)}</span>
                    <span className="block max-w-[7rem] truncate text-xs text-[var(--text-tertiary)] xl:max-w-[14rem]" title={invoice.description}>{invoice.description || "—"}</span>
                </td>
                <td className="text-right">
                    <span className="block whitespace-nowrap font-semibold text-[var(--text-primary)]">{money.format(invoice.due)}</span>
                    <span className="block whitespace-nowrap text-xs text-[var(--text-tertiary)]">de {money.format(invoice.total)}</span>
                </td>
                <td><InvoiceStatusPill status={invoice.status}/></td>
                <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                        <PrintRowAction busy={printing} ariaLabel={`Imprimir factura ${invoice.number}`} onClick={() => void print()}/>
                        <TableDetailAction onClick={onToggle} expanded={open}
                                           ariaLabel={open ? `Cerrar ${invoice.number}` : `Ver detalle de ${invoice.number}`}/>
                    </div>
                </td>
            </tr>

            {open && (
                <DetailRow colSpan={INVOICE_COLUMNS}>
                    {detailsQuery.isPending ? (
                        <p className="text-sm" style={{color: "var(--text-secondary)"}}><i className="fa fa-spinner fa-spin me-2"/>Cargando…</p>
                    ) : details && (
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3 xl:grid-cols-4">
                            <Field label="Estudiante">{invoice.student?.name}</Field>
                            <Field label="Matrícula">{invoice.student?.document}</Field>
                            <Field label="Facturada a">{invoice.guardian?.name}</Field>
                            <Field label="Emitida">{formatDate(invoice.emittedAt)}</Field>
                            <Field label="Pagado">{money.format(invoice.paid)}</Field>
                            {discounted && <Field label="Descuento">{money.format(details.discountAmount!)}</Field>}
                            {details.createdBy && <Field label="Creada por">{details.createdBy}</Field>}
                            <Field label="Origen">{invoice.manual ? "Factura manual" : "Inscripción o cobro automático"}</Field>
                            {requiresNcf && <Field label="Comprobante fiscal">{invoice.ncf ?? "Sin NCF"}</Field>}

                            <div className="sm:col-span-3 xl:col-span-4">
                                <dt className="mb-1 text-xs" style={{color: "var(--text-tertiary)"}}>Conceptos</dt>
                                <dd className="overflow-x-auto rounded-xl border" style={{borderColor: "var(--border-soft)", background: "var(--surface)"}}>
                                    <table className="table-shell">
                                        <caption className="sr-only">Conceptos de la factura {invoice.number}</caption>
                                        <thead>
                                        <tr>
                                            <th scope="col">Concepto</th>
                                            <th scope="col" className="text-right">Cant.</th>
                                            <th scope="col" className="text-right">Precio</th>
                                            {discounted && <th scope="col" className="text-right">Descuento</th>}
                                            {taxesEnabled && <th scope="col" className="text-right">Impuesto</th>}
                                            <th scope="col" className="text-right max-md:!static">Importe</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {details.items.map((item) => (
                                            <tr key={item.id}>
                                                <td><strong>{item.description}</strong></td>
                                                <td className="text-right">{Number(item.quantity)}</td>
                                                <td className="whitespace-nowrap text-right">{money.format(item.unitPrice)}</td>
                                                {discounted && <td className="whitespace-nowrap text-right">{money.format(item.discountAmount ?? 0)}</td>}
                                                {taxesEnabled && <td className="whitespace-nowrap text-right">{money.format(item.taxAmount)}</td>}
                                                <td className="whitespace-nowrap text-right font-semibold">{money.format(item.amount)}</td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </dd>
                            </div>

                            <div className="sm:col-span-3 xl:col-span-4">
                                <dt className="mb-1 text-xs" style={{color: "var(--text-tertiary)"}}>Pagos</dt>
                                <dd className="text-sm">
                                    {details.payments.length === 0 ? (
                                        <span style={{color: "var(--text-tertiary)"}}>Todavía no tiene pagos.</span>
                                    ) : (
                                        <span className="flex flex-wrap gap-x-5 gap-y-1">
                                            {details.payments.map((payment) => (
                                                <span key={payment.id} className="inline-flex flex-wrap items-center gap-x-2">
                                                    <PermittedLink authority={AuthorityKey.PAYMENTS_VIEW} to="/payments/list"
                                                                   className="font-semibold hover:text-[var(--accent)] hover:underline">{payment.receiptNumber}</PermittedLink>
                                                    <span style={{color: "var(--text-secondary)"}}>
                                                        {formatDate(payment.date)} · {PaymentMethodLabel[payment.method]} · {money.format(payment.amount)}
                                                    </span>
                                                    <ReceiptStatusPill status={payment.status}/>
                                                </span>
                                            ))}
                                        </span>
                                    )}
                                </dd>
                            </div>

                            {details.voidReason && (
                                <Field label="Anulada" wide>
                                    <span style={{color: "var(--danger)"}}>
                                        {[details.voidedAt && formatDate(details.voidedAt), details.voidedBy && `por ${details.voidedBy}`, details.voidReason].filter(Boolean).join(" · ")}
                                    </span>
                                </Field>
                            )}

                            {isOpen && (
                                <div className="flex flex-wrap items-end justify-end gap-2 sm:col-span-3 xl:col-span-4">
                                    {hasAuthority(AuthorityKey.INVOICE_VOID) && !hasPayments && (
                                        <button type="button" className="btn btn-sm text-[var(--danger)]" onClick={() => setVoiding(true)}>
                                            <i className="fa fa-ban"/>Anular factura
                                        </button>
                                    )}
                                    {invoice.student && hasAuthority(AuthorityKey.COLLECTION_CREATE) && (
                                        <button type="button" className="btn btn-sm btn-primary" onClick={() => setPaying(true)}>
                                            <i className="fa fa-receipt"/>Registrar pago
                                        </button>
                                    )}
                                </div>
                            )}
                        </dl>
                    )}
                </DetailRow>
            )}

            <VoidDialog isOpen={voiding} title={`Anular ${invoice.number}`} loading={voidInvoice.isPending}
                        consequence="La factura deja de cobrarse. Si es la inscripción de un estudiante pendiente, esa inscripción se retira."
                        onConfirm={(reason) => voidInvoice.mutate(reason)} onClose={() => setVoiding(false)}/>
            {paying && (
                <RegisterPaymentModal isOpen={paying} student={invoice.student} invoiceId={invoice.id} onClose={() => {
                    setPaying(false);
                    void queryClient.invalidateQueries({queryKey: queryKeys.invoices.details(invoice.id)});
                }}/>
            )}
        </>
    );
};
