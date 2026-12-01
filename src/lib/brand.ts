export const BRAND = {
  name: "Top Açaíteria",
  instagram: "@topacaiteriaoficial",
  address: "Praça da Emancipação, 120C, Campo Alegre, Itatiaia - RJ",
  openingHours: "Terça-feira a domingo, das 15h30 às 22h",
  logoUrl: "/images/logo-top.png",
  colors: {
    purpleDeep: "#160829",
    purplePrimary: "#4A148C",
    purpleVibrant: "#7E22CE",
    yellowAccent: "#FACC15",
    yellowBright: "#FDE047",
    creamWhite: "#FAF7FF",
  },
} as const;

export function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format((cents || 0) / 100);
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  RECEIVED: "Pedido recebido",
  PAYMENT_PENDING: "Pagamento pendente",
  PAYMENT_CONFIRMED: "Pagamento confirmado",
  ACCEPTED: "Pedido aceito",
  PREPARING: "Em preparação",
  READY: "Pronto",
  OUT_FOR_DELIVERY: "Saiu para entrega",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelado",
};

export const ORDER_STATUS_FLOW = [
  "RECEIVED",
  "PAYMENT_CONFIRMED",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;
