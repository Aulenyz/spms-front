import {useQuery} from "@tanstack/react-query";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {SurfaceCard} from "../../../components/ui/surfaces/SurfaceCard.tsx";
import {LoadingContent} from "../../../components/io/output/LoadingContent.tsx";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {AccountService} from "../../../services/billing/BillingService.ts";
import {formatDate, money, PaymentMethodLabel, receiptLink} from "../../../domain/billing/Invoice.ts";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";

/** Lo que está por resolver en cobros hoy, sea cual sea el rango del tablero. */
export const FinanceFollowUp = () => {
    const summaryQuery = useQuery({
        queryKey: queryKeys.accounts.summary,
        queryFn: ({signal}) => AccountService.instance.withSignal(signal).summary(),
        meta: {errorMessage: "No se pudo cargar el resumen financiero."},
    });
    const summary = summaryQuery.data;

    return (
        <LoadingContent loading={summaryQuery.isPending} className="min-h-[200px]">
            {summaryQuery.isError && !summary && (
                <LoadError title="No se pudo cargar el resumen de cobros" error={summaryQuery.error} onRetry={() => void summaryQuery.refetch()}/>
            )}
            {summary && (
                <div className="space-y-4">
                        {summary.pendingEnrollments > 0 && (
                            <PermittedLink authority={AuthorityKey.ENROLLMENTS_VIEW} to="/enrollments/list?status=PENDING" className="flex items-center gap-3 rounded-[18px] border px-4 py-3 text-sm"
                                  style={{borderColor: "var(--border-soft)", background: "var(--warning-soft)", color: "var(--warning)"}}>
                                <i className="fa fa-user-clock"/>
                                <span><strong>{summary.pendingEnrollments}</strong> {summary.pendingEnrollments === 1 ? "inscripción espera" : "inscripciones esperan"} el pago para confirmarse.</span>
                                <i className="fa fa-chevron-right ms-auto text-xs"/>
                            </PermittedLink>
                        )}

                        <div className="grid gap-4 xl:grid-cols-2">
                            <SurfaceCard title="Mayores saldos pendientes" description="Estudiantes que más deben.">
                                {summary.topDebtors.length === 0 ? (
                                    <p className="text-sm" style={{color: "var(--text-tertiary)"}}>Nadie tiene saldo pendiente.</p>
                                ) : (
                                    <ul className="divide-y" style={{borderColor: "var(--border-soft)"}}>
                                        {summary.topDebtors.map((account) => (
                                            <li key={account.studentId}>
                                                <PermittedLink authority={AuthorityKey.INVOICES_VIEW} to={`/accounts/${account.studentId}`} className="flex items-center justify-between gap-3 py-3 hover:text-[var(--accent)]">
                                                    <span>
                                                        <strong className="block text-sm" style={{color: "var(--text-primary)"}}>{account.firstname} {account.lastname}</strong>
                                                        <span className="text-xs" style={{color: "var(--text-tertiary)"}}>
                                                            {account.oldestDueDate ? `Debe desde ${formatDate(account.oldestDueDate)}` : ""}
                                                        </span>
                                                    </span>
                                                    <span className="text-right">
                                                        <strong className="block text-sm" style={{color: "var(--text-primary)"}}>{money.format(account.due)}</strong>
                                                        {Number(account.overdue) > 0 && <span className="text-xs" style={{color: "var(--danger)"}}>{money.format(account.overdue)} vencido</span>}
                                                    </span>
                                                </PermittedLink>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </SurfaceCard>

                            <SurfaceCard title="Últimos pagos" description="Recibos registrados más recientes.">
                                {summary.latestReceipts.length === 0 ? (
                                    <p className="text-sm" style={{color: "var(--text-tertiary)"}}>Aún no se han registrado pagos.</p>
                                ) : (
                                    <ul className="divide-y" style={{borderColor: "var(--border-soft)"}}>
                                        {summary.latestReceipts.map((receipt) => (
                                            <li key={receipt.id}>
                                                <PermittedLink authority={AuthorityKey.PAYMENTS_VIEW} to={receiptLink(receipt.number)} className="flex items-center justify-between gap-3 py-3 hover:text-[var(--accent)]">
                                                    <span>
                                                        <strong className="block text-sm" style={{color: "var(--text-primary)"}}>{receipt.student.name}</strong>
                                                        <span className="text-xs" style={{color: "var(--text-tertiary)"}}>
                                                            {receipt.number} · {formatDate(receipt.date)} · {PaymentMethodLabel[receipt.method]}
                                                        </span>
                                                    </span>
                                                    <strong className="text-sm" style={{color: "var(--success)"}}>{money.format(receipt.amount)}</strong>
                                                </PermittedLink>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </SurfaceCard>
                        </div>
                </div>
            )}
        </LoadingContent>
    );
};
