import {useEffect, useState} from "react";
import {useSearchParams} from "react-router-dom";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {ReceiptService} from "../../../services/billing/BillingService.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {PaymentMethod, PaymentMethodLabel, Receipt, ReceiptStatus} from "../../../domain/billing/Invoice.ts";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {PageToolbar} from "../../../components/ui/data/PageToolbar.tsx";
import {ExportExcelButton} from "../../../components/ui/data/ExportExcelButton.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {Button} from "../../../components/ui/Button.tsx";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {useDebouncedValue} from "../../../hooks/useDebouncedValue.ts";
import {useAuthContext} from "../../../contexts/AuthContext.tsx";
import {AuthorityKey} from "../../../domain/model/user/authorities.ts";
import {FilterDropdown, ListToolbar} from "../components/ListToolbar.tsx";
import {RegisterPaymentModal} from "./RegisterPaymentModal.tsx";
import {RECEIPT_COLUMNS, ReceiptAccordionRow} from "./ReceiptAccordionRow.tsx";

const EMPTY_PAGE: Page<Receipt> = Pagination.empty<Receipt>();

export const ListReceiptPage = () => {
    const {hasAuthority} = useAuthContext();
    // ?q=NÚMERO llega desde otros enlaces: filtra por ese número y lo abre.
    const [searchParams] = useSearchParams();
    const linked = searchParams.get("q") ?? "";
    const [term, setTerm] = useState(linked);
    const [method, setMethod] = useState<PaymentMethod | "">("");
    // Un enlace puede apuntar a un recibo anulado: en ese caso no se filtra por estado.
    const [status, setStatus] = useState<ReceiptStatus | "">(linked ? "" : ReceiptStatus.PAID);
    const [pagination, setPagination] = useState<Pagination>(Pagination.ofSize(10));
    useEffect(() => {
        if (!linked) return;
        setTerm(linked);
        setMethod("");
        setStatus("");
        setPagination((current) => ({...current, page: 0}));
    }, [linked]);
    const [paying, setPaying] = useState(false);
    const [openId, setOpenId] = useState<number | null>(null);
    const debouncedTerm = useDebouncedValue(term);
    const filters = {term: debouncedTerm, method: method || undefined, status: status || undefined};

    const receiptsQuery = useQuery({
        queryKey: [...queryKeys.payments.all, "list", {filters, pagination}],
        queryFn: ({signal}) => ReceiptService.instance.withSignal(signal).search(filters, pagination),
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar los pagos."},
    });
    const receipts = receiptsQuery.data ?? EMPTY_PAGE;
    useEffect(() => {
        const match = receipts.content.find((receipt) => receipt.number === linked);
        if (match) setOpenId(match.id);
    }, [receipts, linked]);
    const resetPage = () => setPagination((current) => ({...current, page: 0}));

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de pagos"
                description="Cada pago genera un recibo que puedes imprimir o anular si hubo un error."
            />

            <PageToolbar>
                <ExportExcelButton dateRange fileName="recibos"
                                   fetchFile={(range) => ReceiptService.instance.exportExcel({...filters, ...range})}/>
                {hasAuthority(AuthorityKey.COLLECTION_CREATE) && (
                    <Button size="sm" leadingIcon="fa-receipt" onClick={() => setPaying(true)}>
                        Registrar pago
                    </Button>
                )}
            </PageToolbar>

            <DataTableCard
                title="Pagos"
                description="Los más recientes primero. Abre los detalles para ver los conceptos pagados."
                filters={
                    <ListToolbar term={term} placeholder="Recibo, estudiante o ref."
                                 onTerm={(value) => {
                                     setTerm(value);
                                     resetPage();
                                 }}>
                        <FilterDropdown text="Forma de pago" value={method} wide portal
                                        options={[{value: "", description: "Todas las formas"}, ...Object.values(PaymentMethod).map((value) => ({value, description: PaymentMethodLabel[value]}))]}
                                        onChange={(value) => {
                                            setMethod(value as PaymentMethod | "");
                                            resetPage();
                                        }}/>
                        <FilterDropdown text="Estado" value={status} wide portal
                                        options={[{value: "", description: "Todos los estados"}, {value: ReceiptStatus.PAID, description: "Cobrados"}, {value: ReceiptStatus.VOIDED, description: "Anulados"}]}
                                        onChange={(value) => {
                                            setStatus(value as ReceiptStatus | "");
                                            resetPage();
                                        }}/>
                    </ListToolbar>
                }
                footer={<Pager page={receipts} onChange={(page) => setPagination((current) => ({...current, page}))}
                               onPageSizeChange={(size) => setPagination((current) => ({...current, page: 0, size}))}/>}
            >
                <div className="relative overflow-x-auto [container-type:inline-size]">
                    <table className="table-shell" aria-busy={receiptsQuery.isPending || undefined}>
                        <caption className="sr-only">Listado de pagos</caption>
                        <thead>
                        <tr>
                            <th scope="col">Recibo</th>
                            <th scope="col">Fecha</th>
                            <th scope="col" className="text-right">Total</th>
                            <th scope="col">Estado</th>
                            <th scope="col"><span className="sr-only">Acciones</span></th>
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={RECEIPT_COLUMNS}
                                    loading={receiptsQuery.isPending}
                                    failed={receiptsQuery.isError && receipts.content.length === 0}
                                    error={receiptsQuery.error}
                                    onRetry={() => void receiptsQuery.refetch()}
                                    errorTitle="No se pudieron cargar los pagos"
                                    empty={!receiptsQuery.isPending && !receiptsQuery.isError && receipts.content.length === 0}
                                    emptyTitle="No hay pagos para mostrar"
                                    emptyDescription="Registra un pago con el botón «Registrar pago»."
                                    icon="fa-hand-holding-dollar"/>

                        {receipts.content.map((receipt) => (
                            <ReceiptAccordionRow key={receipt.id} receipt={receipt} open={openId === receipt.id}
                                                 onToggle={() => setOpenId((current) => current === receipt.id ? null : receipt.id)}/>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>

            <RegisterPaymentModal isOpen={paying} onClose={() => setPaying(false)}/>
        </div>
    );
};
