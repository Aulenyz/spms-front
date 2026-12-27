import {
    InvoiceStatus,
    InvoiceStatusLabel,
    InvoiceStatusTone,
    PaymentMethod,
    PaymentMethodIcon,
    PaymentMethodLabel,
    ReceiptStatus,
} from "../../../domain/billing/Invoice.ts";
import {StatusDot} from "../../../components/ui/data/StatusDot.tsx";

export const InvoiceStatusPill = ({status}: {status: InvoiceStatus}) => (
    <span className="text-sm">
        <StatusDot tone={InvoiceStatusTone[status]}>{InvoiceStatusLabel[status]}</StatusDot>
    </span>
);

export const ReceiptStatusPill = ({status}: {status: ReceiptStatus}) => (
    <span className="text-sm">
        <StatusDot tone={status === ReceiptStatus.PAID ? "success" : "muted"}>
            {status === ReceiptStatus.PAID ? "Cobrado" : "Anulado"}
        </StatusDot>
    </span>
);
export const PaymentMethodTag = ({method}: {method: PaymentMethod}) => (
    <span className="inline-flex items-center gap-1.5 text-sm" style={{color: "var(--text-secondary)"}}>
        <i className={`fa ${PaymentMethodIcon[method]} text-xs`} style={{color: "var(--text-tertiary)"}}/>
        {PaymentMethodLabel[method]}
    </span>
);
