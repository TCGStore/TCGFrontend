import type { CancellationReason, OrderStatus } from "@/graphql/generated";

const LABELS: Record<OrderStatus, string> = {
  PENDING: "Procesando",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status status-${status}`}>{LABELS[status]}</span>;
}

export function cancellationText(reason: CancellationReason | null): string {
  switch (reason) {
    case "OUT_OF_STOCK":
      return "No alcanzó el stock para uno o más productos. No se hizo ningún cobro.";
    case "PAYMENT_DECLINED":
      return "El pago fue rechazado. No se hizo ningún cobro.";
    default:
      return "El pedido fue cancelado.";
  }
}
