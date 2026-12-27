import {useState} from "react";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {PermittedLink} from "../../../components/auth/PermittedLink.tsx";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {AccountService} from "../../../services/billing/BillingService.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {AccountBalance, formatDate, money} from "../../../domain/billing/Invoice.ts";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {TableDetailAction} from "../../../components/ui/data/TableDetailAction.tsx";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {useDebouncedValue} from "../../../hooks/useDebouncedValue.ts";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {FilterDropdown, ListToolbar} from "../components/ListToolbar.tsx";

const EMPTY_PAGE: Page<AccountBalance> = Pagination.empty<AccountBalance>();

export const ListAccountPage = () => {
    const {hasAuthority} = useAuthContext();
    const [term, setTerm] = useState("");
    const [withDebt, setWithDebt] = useState(true);
    const [pagination, setPagination] = useState<Pagination>(Pagination.ofSize(10));
    const debouncedTerm = useDebouncedValue(term);

    const accountsQuery = useQuery({
        queryKey: queryKeys.accounts.list({term: debouncedTerm, withDebt, pagination}),
        queryFn: ({signal}) => AccountService.instance.withSignal(signal).balances(debouncedTerm, withDebt, pagination),
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los estados de cuenta."},
    });
    const accounts = accountsQuery.data ?? EMPTY_PAGE;

    return (
        <div className="space-y-6">
            <PageHeader title="Listado de estados de cuenta"
                        description="Cuánto se le ha facturado a cada estudiante, cuánto ha pagado y cuánto debe."/>

            <DataTableCard
                title="Estados de cuenta"
                description="Ordenados de mayor a menor deuda."
                filters={
                    <ListToolbar term={term} placeholder="Nombre o documento"
                                 onTerm={(value) => {
                                     setTerm(value);
                                     setPagination((current) => ({...current, page: 0}));
                                 }}>
                        <FilterDropdown text="Saldo" value={withDebt ? "debt" : ""} wide portal
                                        options={[{value: "", description: "Todos los saldos"}, {value: "debt", description: "Con deuda"}]}
                                        onChange={(value) => {
                                            setWithDebt(value === "debt");
                                            setPagination((current) => ({...current, page: 0}));
                                        }}/>
                    </ListToolbar>
                }
                footer={<Pager page={accounts} onChange={(page) => setPagination((current) => ({...current, page}))}
                               onPageSizeChange={(size) => setPagination((current) => ({...current, page: 0, size}))}/>}
            >
                <div className="relative overflow-x-auto [container-type:inline-size]">
                    <table className="table-shell" aria-busy={accountsQuery.isPending || undefined}>
                        <caption className="sr-only">Listado de estados de cuenta</caption>
                        <thead>
                        <tr>
                            <th scope="col">Estudiante</th>
                            <th scope="col" className="text-right">Facturado</th>
                            <th scope="col" className="text-right">Pagado</th>
                            <th scope="col" className="text-right">Saldo</th>
                            <th scope="col" className="text-right">Vencido</th>
                            <th scope="col" className="whitespace-nowrap">Debe desde</th>
                            <th scope="col"><span className="sr-only">Acciones</span></th>
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={7}
                                    loading={accountsQuery.isPending}
                                    failed={accountsQuery.isError && accounts.content.length === 0}
                                    error={accountsQuery.error}
                                    onRetry={() => void accountsQuery.refetch()}
                                    errorTitle="No se pudieron cargar los estados de cuenta"
                                    empty={!accountsQuery.isPending && !accountsQuery.isError && accounts.content.length === 0}
                                    emptyTitle={withDebt ? "Nadie tiene deudas" : "No hay estados de cuenta"}
                                    emptyDescription={withDebt ? "Todas las facturas están al día." : "Aparecen al facturar a un estudiante."}
                                    icon="fa-scale-balanced"/>

                        {accounts.content.map((account) => (
                            <tr key={account.studentId}>
                                <td className="whitespace-nowrap">
                                    <PermittedLink authority={AuthorityKey.INVOICES_VIEW} to={`/accounts/${account.studentId}`} className="hover:underline">
                                        <strong>{account.firstname} {account.lastname}</strong>
                                    </PermittedLink>
                                    <span className="block text-xs text-[var(--text-tertiary)]">
                                        {account.document}{account.openInvoices > 0 && ` · ${account.openInvoices} ${account.openInvoices === 1 ? "factura pendiente" : "facturas pendientes"}`}
                                    </span>
                                </td>
                                <td className="whitespace-nowrap text-right">{money.format(account.billed)}</td>
                                <td className="whitespace-nowrap text-right">{money.format(account.paid)}</td>
                                <td className="whitespace-nowrap text-right font-semibold">{money.format(account.due)}</td>
                                <td className="whitespace-nowrap text-right" style={{color: Number(account.overdue) > 0 ? "var(--danger)" : undefined}}>
                                    {Number(account.overdue) > 0 ? money.format(account.overdue) : "—"}
                                </td>
                                <td className="whitespace-nowrap">{account.oldestDueDate ? formatDate(account.oldestDueDate) : "Al día"}</td>
                                <td className="text-right">
                                    {hasAuthority(AuthorityKey.INVOICES_VIEW) && (
                                        <TableDetailAction to={`/accounts/${account.studentId}`} ariaLabel="Ver estado de cuenta"/>
                                    )}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>
        </div>
    );
};
