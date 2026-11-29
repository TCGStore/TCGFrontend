interface Props {
  stock: { available: number; lowStock: boolean } | null;
}

/** stock es null cuando inventory-service no responde: el catálogo se muestra igual. */
export function StockLabel({ stock }: Props) {
  if (!stock) return <span className="stock stock-unknown">Stock no disponible</span>;
  if (stock.available <= 0) return <span className="stock stock-out">Agotado</span>;
  if (stock.lowStock)
    return (
      <span className="stock stock-low">
        {stock.available === 1 ? "Última unidad" : `Últimas ${stock.available}`}
      </span>
    );
  return <span className="stock stock-ok">{stock.available} disponibles</span>;
}

export function canBuy(stock: { available: number } | null): boolean {
  // Sin datos de stock se deja intentar: orders-service valida la reserva igual.
  return stock == null || stock.available > 0;
}
