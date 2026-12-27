import {useState} from "react";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "react-toastify";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {ReceiptService} from "../../../services/billing/BillingService.ts";
import {formatDate, money, PaymentMethodLabel, Receipt, ReceiptStatus, invoiceLink} from "../../../domain/billing/Invoice.ts";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {ReceiptStatusPill} from "../components/BillingPills.tsx";
import {VoidDialog} from "../components/VoidDialog.tsx";
import {printHtml, receiptHtml} from "../print/printDocuments.ts";
import {TableDetailAction} from "../../../components/ui/data/TableDetailAction.tsx";
import {DetailField as Field, DetailRow, PrintRowAction} from "../components/ExpandableRow.tsx";

/** Columnas de la tabla de pagos; la fila del detalle las ocupa todas. */
export const RECEIPT_COLUMNS = 5;

/** Un pago de la lista: "Detalles" lo abre en el lugar, en una fila extra. */
export const ReceiptAccordionRow = ({receipt, open, onToggle}: {receipt: Receipt; open: boolean; onToggle: () => void}) => {
    const queryClient = useQueryClient();
    const {hasAuthority} = useAuthContext();
    const [voiding, setVoiding] = useState(false);
    const [printing, setPrinting] = useState(false);

    const detailsQuery = useQuery({
        queryKey: queryKeys.payments.details(receipt.id),
        queryFn: ({signal}) => ReceiptService.instance.withSignal(signal).details(receipt.id),
        enabled: open,
        meta: {errorMessage: "No se pudo cargar el pago."},
    });
    const details = detailsQuery.data;
    const discounted = Boolean(details?.concepts.some((concept) => Number(concept.discountAmount ?? 0) > 0));

    const printReceipt = async () => {
        setPrinting(true);
        try {
            const loaded = await queryClient.fetchQuery({
                queryKey: queryKeys.payments.details(receipt.id),
                queryFn: () => ReceiptService.instance.details(receipt.id),
            });
            printHtml(receiptHtml(loaded));
        } catch {
            toast.error("No se pudo preparar el recibo para imprimir.");
        } finally {
            setPrinting(false);
        }
    };

    const voidReceipt = useMutation({
        mutationFn: (reason: string) => ReceiptService.instance.voidReceipt(receipt.id, reason),
        onSuccess: (saved) => {
            queryClient.setQueryData(queryKeys.payments.details(receipt.id), saved);
            [queryKeys.payments.all, queryKeys.invoices.all, queryKeys.accounts.all, queryKeys.enrollments.all]
                .forEach((queryKey) => void queryClient.invalidateQueries({queryKey}));
            setVoiding(false);
            toast.success("El saldo volvió a las facturas. Pago anulado con éxito.");
        },
        onError: (error) => toast.error((error as {message?: string})?.message ?? "No se pudo anular el pago."),
    });

    const voided = receipt.status !== ReceiptStatus.PAID;

    return (
        <>
            <tr>
                <td>
                    <button type="button" onClick={onToggle} className="block whitespace-nowrap text-left hover:underline">
                        <strong>{receipt.number}</strong>
                    </button>
                    <PermittedLink authority={AuthorityKey.INVOICES_VIEW} to={`/accounts/${receipt.student.id}`} title="Ver estado de cuenta del estudiante"
                                   className="hover:text-[var(--accent)] hover:underline">
                        {receipt.student.name}
                    </PermittedLink>
                </td>
                <td>
                    <span className="block whitespace-nowrap">{formatDate(receipt.date)}</span>
                    <span className="block whitespace-nowrap text-xs text-[var(--text-tertiary)]">{PaymentMethodLabel[receipt.method]}</span>
                </td>
                <td className={`whitespace-nowrap text-right font-semibold ${voided ? "line-through !text-[var(--text-tertiary)]" : ""}`}>
                    {money.format(receipt.amount)}
                </td>
                <td><ReceiptStatusPill status={receipt.status}/></td>
                <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                        <PrintRowAction busy={printing} ariaLabel={`Imprimir recibo ${receipt.number}`} onClick={() => void printReceipt()}/>
                        <TableDetailAction onClick={onToggle} expanded={open}
                                           ariaLabel={open ? `Cerrar ${receipt.number}` : `Ver detalle de ${receipt.number}`}/>
                    </div>
                </td>
            </tr>

            {open && (
                <DetailRow colSpan={RECEIPT_COLUMNS}>
                    {detailsQuery.isPending ? (
                        <p className="text-sm" style={{color: "var(--text-secondary)"}}><i className="fa fa-spinner fa-spin me-2"/>Cargando…</p>
                    ) : details && (
                        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3 xl:grid-cols-4">
                            <Field label="Estudiante">{receipt.student.name}</Field>
                            <Field label="Matrícula">{receipt.student.document}</Field>
                            <Field label="Pagado por">{receipt.guardian?.name}</Field>
                            <Field label="Forma de pago">{PaymentMethodLabel[receipt.method]}</Field>
                            <Field label="Referencia">{receipt.reference}</Field>
                            <Field label="Total recibido">{money.format(receipt.amount)}</Field>
                            <Field label="Recibido por">
                                {details.receivedById
                                    ? <PermittedLink authority={AuthorityKey.USER_DETAILS_VIEW} to={`/users/${details.receivedById}`}
                                                     className="hover:text-[var(--accent)] hover:underline">{details.receivedBy}</PermittedLink>
                                    : details.receivedBy}
                            </Field>
                            <Field label="Fecha de registro">{formatDate(receipt.createdAt)}</Field>
                            <div className="sm:col-span-3 xl:col-span-4">
                                <dt className="mb-1 text-xs" style={{color: "var(--text-tertiary)"}}>Conceptos pagados</dt>
                                <dd className="overflow-hidden rounded-xl border" style={{borderColor: "var(--border-soft)", background: "var(--surface)"}}>
                                    <div className="overflow-x-auto">
                                        <table className="table-shell">
                                            <caption className="sr-only">Conceptos pagados del recibo {receipt.number}</caption>
                                            <thead>
                                            <tr>
                                                <th scope="col">Concepto</th>
                                                <th scope="col">Factura</th>
                                                <th scope="col" className="text-right">Cant.</th>
                                                <th scope="col" className="text-right">Precio</th>
                                                {discounted && <th scope="col" className="text-right">Descuento</th>}
                                                <th scope="col" className="text-right max-md:!static">Importe</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {details.concepts.map((concept, index) => (
                                                <tr key={`${concept.invoiceId}-${index}`}>
                                                    <td><strong>{concept.description}</strong></td>
                                                    <td>
                                                        <PermittedLink authority={AuthorityKey.INVOICES_VIEW} to={invoiceLink(concept.invoiceNumber)}
                                                                       className="hover:text-[var(--accent)] hover:underline">
                                                            {concept.invoiceNumber}
                                                        </PermittedLink>
                                                    </td>
                                                    <td className="text-right">{Number(concept.quantity)}</td>
                                                    <td className="whitespace-nowrap text-right">{money.format(concept.unitPrice)}</td>
                                                    {discounted && <td className="whitespace-nowrap text-right">{money.format(concept.discountAmount ?? 0)}</td>}
                                                    <td className="whitespace-nowrap text-right font-semibold">{money.format(concept.amount)}</td>
                                                </tr>
                                            ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="flex flex-wrap justify-end gap-x-5 gap-y-1 border-t px-3 py-2 text-xs" style={{borderColor: "var(--border-soft)", color: "var(--text-secondary)"}}>
                                        {details.payments.map((payment) => (
                                            <span key={payment.id}>Abonado a {payment.invoiceNumber}: <strong style={{color: "var(--text-primary)"}}>{money.format(payment.amount)}</strong></span>
                                        ))}
                                    </div>
                                </dd>
                            </div>
                            {details.voidReason ? (
                                <Field label="Anulado" wide>
                                    <span style={{color: "var(--danger)"}}>
                                        {[formatDate(details.voidedAt), details.voidedBy && `por ${details.voidedBy}`, details.voidReason].filter(Boolean).join(" · ")}
                                    </span>
                                </Field>
                            ) : (
                                <Field label="Nota" wide>{details.notes}</Field>
                            )}
                            {!voided && hasAuthority(AuthorityKey.PAYMENT_VOID) && (
                                <div className="flex items-end justify-end sm:col-span-3 xl:col-span-4">
                                    <button type="button" className="btn btn-sm text-[var(--danger)]" onClick={() => setVoiding(true)}>
                                        <i className="fa fa-ban"/>Anular pago
                                    </button>
                                </div>
                            )}
                        </dl>
                    )}
                </DetailRow>
            )}

            <VoidDialog isOpen={voiding} title={`Anular ${receipt.number}`} loading={voidReceipt.isPending}
                        consequence="El monto vuelve a quedar pendiente en las facturas que pagó. Si pagaba una inscripción, la inscripción vuelve a pendiente."
                        onConfirm={(reason) => voidReceipt.mutate(reason)} onClose={() => setVoiding(false)}/>
        </>
    );
};
