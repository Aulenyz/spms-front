import {useEffect, useState} from "react";
import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {useSearchParams} from "react-router-dom";
import {queryKeys} from "../../../app/query/queryKeys.ts";
import {InvoiceService} from "../../../services/billing/BillingService.ts";
import {Page, Pagination} from "../../../domain/filters/Page.ts";
import {Invoice, InvoiceStatus, InvoiceStatusLabel} from "../../../domain/billing/Invoice.ts";
import {PageHeader} from "../../../components/ui/layout/PageHeader.tsx";
import {PageToolbar} from "../../../components/ui/data/PageToolbar.tsx";
import {DataTableCard} from "../../../components/ui/data/DataTableCard.tsx";
import {TableState} from "../../../components/ui/data/TableState.tsx";
import {Pager} from "../../../components/io/input/Pager.tsx";
import {useDebouncedValue} from "../../../hooks/useDebouncedValue.ts";
import {FilterDropdown, ListToolbar} from "../components/ListToolbar.tsx";
import {ExportExcelButton} from "../../../components/ui/data/ExportExcelButton.tsx";
import {INVOICE_COLUMNS, InvoiceAccordionRow} from "./InvoiceAccordionRow.tsx";

const invoiceService = InvoiceService.instance;
const EMPTY_PAGE: Page<Invoice> = Pagination.empty<Invoice>();

export const ListInvoicePage = () => {
    // ?q=NÚMERO llega desde otros enlaces: filtra por ese número y lo abre.
    const [searchParams] = useSearchParams();
    const linked = searchParams.get("q") ?? "";
    const [term, setTerm] = useState(linked);
    const [status, setStatus] = useState<InvoiceStatus | "">("");
    const [open, setOpen] = useState(false);
    const [pagination, setPagination] = useState<Pagination>(Pagination.ofSize(10));
    const [openId, setOpenId] = useState<number | null>(null);
    useEffect(() => {
        if (!linked) return;
        setTerm(linked);
        setStatus("");
        setOpen(false);
        setPagination((current) => ({...current, page: 0}));
    }, [linked]);
    const debouncedTerm = useDebouncedValue(term);
    const filters = {term: debouncedTerm, status: status || undefined, open: open || undefined};

    const invoicesQuery = useQuery({
        queryKey: queryKeys.invoices.list({filters, pagination}),
        queryFn: ({signal}) => invoiceService.withSignal(signal).search(filters, pagination),
        placeholderData: keepPreviousData,
        meta: {errorMessage: "No se pudieron cargar las facturas."},
    });
    const invoices = invoicesQuery.data ?? EMPTY_PAGE;
    useEffect(() => {
        const match = invoices.content.find((invoice) => invoice.number === linked);
        if (match) setOpenId(match.id);
    }, [invoices, linked]);

    const resetPage = () => setPagination((current) => ({...current, page: 0}));

    return (
        <div className="space-y-6">
            <PageHeader
                title="Listado de facturas"
                description="Todo lo que se ha cobrado a los estudiantes: inscripciones, mensualidades y ventas."
            />

            <PageToolbar>
                <ExportExcelButton dateRange fileName="facturas"
                                   fetchFile={(range) => invoiceService.exportExcel({...filters, ...range})}/>
            </PageToolbar>

            <DataTableCard
                title="Facturas"
                description="Las más recientes primero. Abre los detalles para ver sus conceptos y pagos."
                filters={
                    <ListToolbar term={term} placeholder="Factura o estudiante"
                                 onTerm={(value) => {
                                     setTerm(value);
                                     resetPage();
                                 }}>
                        <FilterDropdown text="Estado" value={status} wide portal
                                        options={[{value: "", description: "Todos los estados"}, ...Object.values(InvoiceStatus)
                                            .filter((value) => value !== InvoiceStatus.CANCELLED)
                                            .map((value) => ({value, description: InvoiceStatusLabel[value]}))]}
                                        onChange={(value) => {
                                            setStatus(value as InvoiceStatus | "");
                                            resetPage();
                                        }}/>
                        <FilterDropdown text="Saldo" value={open ? "open" : ""} wide portal
                                        options={[{value: "", description: "Todos los saldos"}, {value: "open", description: "Con saldo"}]}
                                        onChange={(value) => {
                                            setOpen(value === "open");
                                            resetPage();
                                        }}/>
                    </ListToolbar>
                }
                footer={<Pager page={invoices} onChange={(page) => setPagination((current) => ({...current, page}))}
                               onPageSizeChange={(size) => setPagination((current) => ({...current, page: 0, size}))}/>}
            >
                <div className="relative overflow-x-auto [container-type:inline-size]">
                    <table className="table-shell" aria-busy={invoicesQuery.isPending || undefined}>
                        <caption className="sr-only">Listado de facturas</caption>
                        <thead>
                        <tr>
                            <th scope="col">Factura</th>
                            <th scope="col">Vence</th>
                            <th scope="col" className="text-right">Saldo</th>
                            <th scope="col">Estado</th>
                            <th scope="col"><span className="sr-only">Acciones</span></th>
                        </tr>
                        </thead>
                        <tbody>
                        <TableState colSpan={INVOICE_COLUMNS}
                                    loading={invoicesQuery.isPending}
                                    failed={invoicesQuery.isError && invoices.content.length === 0}
                                    error={invoicesQuery.error}
                                    onRetry={() => void invoicesQuery.refetch()}
                                    errorTitle="No se pudieron cargar las facturas"
                                    empty={!invoicesQuery.isPending && !invoicesQuery.isError && invoices.content.length === 0}
                                    emptyTitle="No hay facturas para mostrar"
                                    emptyDescription="Las facturas se crean al inscribir, al registrar un pago y con los cobros automáticos."
                                    icon="fa-file-invoice-dollar"/>

                        {invoices.content.map((invoice) => (
                            <InvoiceAccordionRow key={invoice.id} invoice={invoice} open={openId === invoice.id}
                                                 onToggle={() => setOpenId((current) => current === invoice.id ? null : invoice.id)}/>
                        ))}
                        </tbody>
                    </table>
                </div>
            </DataTableCard>
        </div>
    );
};
