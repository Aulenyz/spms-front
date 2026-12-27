import {ReactNode, useState} from "react";
import {Link, useParams} from "react-router-dom";
import {keepPreviousData, useQuery, useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {AccountService, InvoiceService, ReceiptService} from "../../../services/billing/BillingService.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {formatDate, money, invoiceLink, receiptLink} from "../../../domain/billing/Invoice.ts";
import {DetailHeader} from "../../../components/ui/detail/DetailHeader.tsx";
import {DetailSection} from "../../../components/ui/detail/DetailSection.tsx";
import {LoadingContent} from "../../../components/io/output/LoadingContent.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {TableDetailAction} from "../../../components/ui/data/TableDetailAction.tsx";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";
import {Tabs} from "../../../components/ui/Tabs.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {EmptyState} from "../../../components/ui/feedback/EmptyState.tsx";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {ExportExcelButton} from "../../../components/ui/data/ExportExcelButton.tsx";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {InvoiceStatusPill, PaymentMethodTag, ReceiptStatusPill} from "../components/BillingPills.tsx";
import {RegisterPaymentModal} from "../payment/RegisterPaymentModal.tsx";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {StudentService} from "../../../services/student/StudentService.ts";
import {RelationshipLabel} from "../../../domain/student/Guardian.ts";
import {LoadError} from "../../../components/ui/feedback/LoadError.tsx";
import {isNotFound} from "../../../utils/apiError.ts";
import {isForbidden} from "../../../utils/apiError.ts";

type Tab = "movements" | "invoices" | "receipts";
const TABS: {key: Tab; label: string; icon: string}[] = [
    {key: "movements", label: "Movimientos", icon: "fa-list"},
    {key: "invoices", label: "Facturas", icon: "fa-file-invoice-dollar"},
    {key: "receipts", label: "Recibos", icon: "fa-receipt"},
];
const PAGE_SIZE = 10;

/** Lista de una pestaña: tabla con su carga, error o vacío y la paginación, igual en las tres. */
const PagedSection = <T, >({title, description, query, empty, actions, onPage, columns, children}: {
    title: string;
    description?: string;
    query: {data?: Page<T>; error: unknown; isPending: boolean; isError: boolean; refetch: () => unknown};
    empty: string;
    actions: ReactNode;
    onPage: (page: number) => void;
    /** Celdas `th` del encabezado. */
    columns: ReactNode[];
    children: (row: T) => ReactNode;
}) => {
    const rows = query.data?.content ?? [];
    return (
        <DetailSection title={title} description={description} actions={actions} flush>
            <div className="p-3 sm:p-4 lg:p-5">
                <div className="relative overflow-x-auto">
                    <table className="table-shell" aria-busy={query.isPending || undefined}>
                        <caption className="sr-only">{title}</caption>
                        <thead><tr>{columns}</tr></thead>
                        <tbody>
                        <TableState colSpan={columns.length}
                                    loading={query.isPending}
                                    failed={query.isError && rows.length === 0}
                                    error={query.error}
                                    onRetry={() => void query.refetch()}
                                    errorTitle="No se pudo cargar esta lista"
                                    empty={!query.isPending && !query.isError && rows.length === 0}
                                    emptyTitle={empty}
                                    emptyDescription=""/>
                        {rows.map(children)}
                        </tbody>
                    </table>
                </div>
            </div>
            {query.data && rows.length > 0 && (
                <div className="px-3 pb-3 sm:px-4 lg:px-5">
                    <Pager page={query.data} onChange={onPage}/>
                </div>
            )}
        </DetailSection>
    );
};

/**
 * Estado de cuenta de un estudiante: los totales vienen del servidor en una sola consulta y cada lista
 * (movimientos, facturas y recibos) se pide aparte, filtrada por el estudiante y de 10 en 10.
 */
export const AccountStatementPage = () => {
    const {studentId = ""} = useParams();
    const {hasAuthority} = useAuthContext();
    const canSeeReceipts = hasAuthority(AuthorityKey.PAYMENTS_VIEW);
    const tabs = TABS.filter((item) => item.key !== "receipts" || canSeeReceipts);
    const queryClient = useQueryClient();
    const [tab, setTab] = useState<Tab>("movements");
    const [paying, setPaying] = useState(false);
    const [movementsPage, setMovementsPage] = useState(0);
    const [invoicesPage, setInvoicesPage] = useState(0);
    const [receiptsPage, setReceiptsPage] = useState(0);
    const studentFilter = {studentId: Number(studentId)};
    const pageOf = (page: number): Pagination => ({...Pagination.ofSize(PAGE_SIZE), page});

    // Un estudiante puede tener varios representantes: se muestran todos con su parentesco
    const guardiansQuery = useQuery({
        queryKey: [...queryKeys.students.all, "guardians", studentId],
        queryFn: ({signal}) => StudentService.instance.withSignal(signal).guardians(Number(studentId)),
        meta: {silent: true},
    });
    const statementQuery = useQuery({
        queryKey: queryKeys.accounts.statement(studentId),
        queryFn: ({signal}) => AccountService.instance.withSignal(signal).statement(studentId),
        meta: {errorMessage: "No se pudo cargar el estado de cuenta."},
    });
    const movementsQuery = useQuery({
        queryKey: [...queryKeys.accounts.statement(studentId), "movements", movementsPage],
        queryFn: ({signal}) => AccountService.instance.withSignal(signal).movements(studentId, pageOf(movementsPage)),
        enabled: tab === "movements",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los movimientos."},
    });
    const invoicesQuery = useQuery({
        queryKey: queryKeys.invoices.list({filters: studentFilter, page: invoicesPage, size: PAGE_SIZE}),
        queryFn: ({signal}) => InvoiceService.instance.withSignal(signal).search(studentFilter, pageOf(invoicesPage)),
        enabled: tab === "invoices",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las facturas."},
    });
    const receiptsQuery = useQuery({
        queryKey: queryKeys.payments.list({filters: studentFilter, page: receiptsPage, size: PAGE_SIZE}),
        queryFn: ({signal}) => ReceiptService.instance.withSignal(signal).search(studentFilter, pageOf(receiptsPage)),
        enabled: tab === "receipts",
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los recibos."},
    });
    const statement = statementQuery.data;

    if (statementQuery.isPending) return <LoadingContent loading className="min-h-[320px]"><span/></LoadingContent>;
    if (!statement) {
        return isNotFound(statementQuery.error)
            ? <EmptyState title="Estudiante no encontrado" icon="fa-scale-balanced" description="Revisa el enlace."/>
            : <LoadError title="No se pudo cargar el estado de cuenta" error={statementQuery.error} onRetry={() => void statementQuery.refetch()}/>;
    }

    const fileName = (list: string) => `${list}-${statement.student.name}`;

    return (
        <div className="space-y-6">
            <DetailHeader
                backTo="/accounts/list"
                backLabel="Volver"
                avatar={statement.student.name}
                title={statement.student.name}
                subtitle={<>
                    <PermittedLink authority={AuthorityKey.STUDENTS_VIEW} to={`/students/${statement.student.id}`}
                                   className="hover:text-[var(--accent)] hover:underline">Matrícula {statement.student.document}</PermittedLink>
                    {guardiansQuery.isError && !guardiansQuery.data && (
                        <span className="block">
                            {isForbidden(guardiansQuery.error) ? "Tu rol no permite ver los representantes." : (
                                <>No se pudieron cargar los representantes.{" "}
                                    <button type="button" className="table-link" onClick={() => void guardiansQuery.refetch()}>Reintentar</button></>
                            )}
                        </span>
                    )}
                    {(guardiansQuery.data ?? []).length > 0 && (
                        <span className="block">
                            {(guardiansQuery.data ?? []).length === 1 ? "Representante: " : "Representantes: "}
                            {(guardiansQuery.data ?? []).map(({guardian, relationship}) =>
                                `${guardian.firstname} ${guardian.lastname} (${RelationshipLabel[relationship] ?? relationship})`).join(" · ")}
                        </span>
                    )}
                </>}
                badges={<span className="text-sm">
                    {Number(statement.due) > 0
                        ? <StatusDot tone={Number(statement.overdue) > 0 ? "danger" : "warning"}>
                            {Number(statement.overdue) > 0 ? "Con atraso" : "Con saldo"}
                        </StatusDot>
                        : <StatusDot tone="success">Al día</StatusDot>}
                </span>}
                actions={Number(statement.due) > 0 && hasAuthority(AuthorityKey.COLLECTION_CREATE) ? (
                    <Button size="sm" leadingIcon="fa-receipt" onClick={() => setPaying(true)}>
                        Registrar pago
                    </Button>
                ) : undefined}
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {label: "Facturado", value: statement.billed, tone: undefined},
                    {label: "Pagado", value: statement.paid, tone: "var(--success)"},
                    {label: "Saldo", value: statement.due, tone: Number(statement.due) > 0 ? "var(--text-primary)" : undefined},
                    {label: "Vencido", value: statement.overdue, tone: Number(statement.overdue) > 0 ? "var(--danger)" : undefined},
                ].map((item) => (
                    <div key={item.label} className="rounded-[20px] border px-5 py-4" style={{borderColor: "var(--border-soft)", background: "var(--surface)"}}>
                        <span className="text-xs font-semibold uppercase tracking-[0.08em]" style={{color: "var(--text-tertiary)"}}>{item.label}</span>
                        <strong className="mt-1 block text-2xl" style={{color: item.tone ?? "var(--text-secondary)"}}>{money.format(item.value)}</strong>
                    </div>
                ))}
            </div>

            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
                <Tabs.List aria-label="Listas del estado de cuenta">
                    {tabs.map((item) => <Tabs.Trigger key={item.key} value={item.key} icon={item.icon}>{item.label}</Tabs.Trigger>)}
                </Tabs.List>

                <Tabs.Content value="movements">
                    <PagedSection title="Movimientos" description="Cargos y pagos, del más reciente al más antiguo, con el saldo acumulado."
                                  query={movementsQuery} empty="Sin movimientos." onPage={setMovementsPage}
                                  actions={<ExportExcelButton dateRange fileName={fileName("movimientos")}
                                                              fetchFile={(range) => AccountService.instance.exportMovements(studentId, range!)}/>}
                                  columns={[
                                      <th key="date" scope="col">Fecha</th>,
                                      <th key="document" scope="col">Documento</th>,
                                      <th key="description" scope="col">Descripción</th>,
                                      <th key="charge" scope="col" className="text-right">Cargo</th>,
                                      <th key="payment" scope="col" className="text-right">Pago</th>,
                                      <th key="balance" scope="col" className="text-right">Saldo</th>,
                                  ]}>
                        {(movement) => (
                            <tr key={`${movement.type}-${movement.documentId}`}>
                                <td className="whitespace-nowrap"><strong>{formatDate(movement.date)}</strong></td>
                                <td className="whitespace-nowrap">
                                    {movement.type === "INVOICE"
                                        ? <Link to={invoiceLink(movement.document)} className="font-semibold hover:text-[var(--accent)]">{movement.document}</Link>
                                        : <PermittedLink authority={AuthorityKey.PAYMENTS_VIEW} to={receiptLink(movement.document)}
                                                         className="font-semibold hover:text-[var(--accent)]">{movement.document}</PermittedLink>}
                                </td>
                                <td><span className="block min-w-[12rem] whitespace-normal">{movement.description ?? "—"}</span></td>
                                <td className="whitespace-nowrap text-right">{movement.charge ? money.format(movement.charge) : ""}</td>
                                <td className="whitespace-nowrap text-right" style={{color: "var(--success)"}}>{movement.payment ? money.format(movement.payment) : ""}</td>
                                <td className="whitespace-nowrap text-right font-semibold">{money.format(movement.balance)}</td>
                            </tr>
                        )}
                    </PagedSection>
                </Tabs.Content>

                <Tabs.Content value="invoices">
                    <PagedSection title="Facturas" query={invoicesQuery} empty="Sin facturas." onPage={setInvoicesPage}
                                  actions={<ExportExcelButton dateRange fileName={fileName("facturas")}
                                                              fetchFile={(range) => InvoiceService.instance.exportExcel({...studentFilter, ...range})}/>}
                                  columns={[
                                      <th key="invoice" scope="col">Factura</th>,
                                      <th key="due-date" scope="col">Vence</th>,
                                      <th key="total" scope="col" className="text-right">Total</th>,
                                      <th key="due" scope="col" className="text-right">Saldo</th>,
                                      <th key="status" scope="col">Estado</th>,
                                      <th key="actions" scope="col"><span className="sr-only">Acciones</span></th>,
                                  ]}>
                        {(invoice) => (
                            <tr key={invoice.id}>
                                <td>
                                    <strong>{invoice.description || invoice.number}</strong>
                                    <span className="block text-xs text-[var(--text-tertiary)]">{invoice.number}</span>
                                </td>
                                <td className="whitespace-nowrap">{formatDate(invoice.dueDate)}</td>
                                <td className="whitespace-nowrap text-right">{money.format(invoice.total)}</td>
                                <td className="whitespace-nowrap text-right font-semibold">{money.format(invoice.due)}</td>
                                <td><InvoiceStatusPill status={invoice.status}/></td>
                                <td className="text-right">
                                    <TableDetailAction to={invoiceLink(invoice.number)} ariaLabel={`Detalles de ${invoice.number}`}/>
                                </td>
                            </tr>
                        )}
                    </PagedSection>
                </Tabs.Content>

                {canSeeReceipts && (
                    <Tabs.Content value="receipts">
                        <PagedSection title="Recibos" query={receiptsQuery} empty="Sin pagos registrados." onPage={setReceiptsPage}
                                      actions={<ExportExcelButton dateRange fileName={fileName("recibos")}
                                                                  fetchFile={(range) => ReceiptService.instance.exportExcel({...studentFilter, ...range})}/>}
                                      columns={[
                                          <th key="receipt" scope="col">Recibo</th>,
                                          <th key="date" scope="col">Fecha</th>,
                                          <th key="method" scope="col">Forma de pago</th>,
                                          <th key="amount" scope="col" className="text-right">Monto</th>,
                                          <th key="status" scope="col">Estado</th>,
                                          <th key="actions" scope="col"><span className="sr-only">Acciones</span></th>,
                                      ]}>
                            {(receipt) => (
                                <tr key={receipt.id}>
                                    <td><strong>{receipt.number}</strong></td>
                                    <td className="whitespace-nowrap">{formatDate(receipt.date)}</td>
                                    <td><PaymentMethodTag method={receipt.method}/></td>
                                    <td className="whitespace-nowrap text-right">{money.format(receipt.amount)}</td>
                                    <td><ReceiptStatusPill status={receipt.status}/></td>
                                    <td className="text-right">
                                        <TableDetailAction to={receiptLink(receipt.number)} ariaLabel={`Detalles de ${receipt.number}`}/>
                                    </td>
                                </tr>
                            )}
                        </PagedSection>
                    </Tabs.Content>
                )}
            </Tabs>

            <RegisterPaymentModal isOpen={paying} student={statement.student} onClose={() => {
                setPaying(false);
                void queryClient.invalidateQueries({queryKey: queryKeys.accounts.statement(studentId)});
            }}/>
        </div>
    );
};
