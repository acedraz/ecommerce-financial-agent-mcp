/**
 * Dados bancários FICTÍCIOS da Etapa 1.
 *
 * Todos os valores estão em centavos de real (inteiros) para evitar erros de
 * arredondamento. Este é o único ponto de origem dos dados: na Etapa 2 ele
 * pode ser trocado por um provedor que consulte a API (Open Finance / Plaid
 * Sandbox) sem reescrever a interface, o agente ou o servidor MCP.
 */

export type Cents = number;

export type AccountType = 'checking' | 'savings';

export interface DepositAccount {
  id: string;
  type: AccountType;
  name: string;
  balance: Cents;
}

export interface CreditCard {
  id: string;
  name: string;
  limit: Cents;
  currentBill: Cents;
}

export type ExpenseCategory =
  | 'compras'
  | 'alimentação'
  | 'assinaturas'
  | 'saúde'
  | 'transporte';

export type IncomeCategory = 'renda';

export interface Transaction {
  id: string;
  description: string;
  amount: Cents;
  direction: 'out' | 'in';
  category: ExpenseCategory | IncomeCategory;
}

export interface InstallmentPlan {
  count: number;
  /** Valor de cada parcela, em ordem. Pode haver diferença de centavos na última. */
  installments: Cents[];
}

export interface CheckoutProduct {
  name: string;
  price: Cents;
  pixDiscountPercent: number;
  pixPrice: Cents;
  installmentPlan: InstallmentPlan;
}

export interface BankSnapshot {
  customerLabel: string;
  currency: 'BRL';
  accounts: DepositAccount[];
  creditCard: CreditCard;
  transactions: Transaction[];
}

export const DATA_SOURCE_NOTE =
  'Fonte: dados fictícios locais (Etapa 1) — em produção, via MCP com consentimento do cliente.';

export const DEMO_DISCLAIMER =
  'Dados fictícios de demonstração — nenhum dado bancário real é acessado.';

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  'compras',
  'alimentação',
  'assinaturas',
  'saúde',
  'transporte',
] as const;

export const mockBank: BankSnapshot = {
  customerLabel: 'Cliente de demonstração',
  currency: 'BRL',
  accounts: [
    { id: 'acc-checking', type: 'checking', name: 'Conta corrente', balance: 482035 },
    { id: 'acc-savings', type: 'savings', name: 'Poupança', balance: 1230000 },
  ],
  creditCard: {
    id: 'card-1',
    name: 'Cartão de crédito',
    limit: 800000,
    currentBill: 194020,
  },
  transactions: [
    { id: 'tx-1', description: 'Mercado Livre', amount: 28990, direction: 'out', category: 'compras' },
    { id: 'tx-2', description: 'Supermercado', amount: 64215, direction: 'out', category: 'alimentação' },
    { id: 'tx-3', description: 'Streaming de vídeo', amount: 3990, direction: 'out', category: 'assinaturas' },
    { id: 'tx-4', description: 'Farmácia', amount: 12840, direction: 'out', category: 'saúde' },
    { id: 'tx-5', description: 'Posto de combustível', amount: 25000, direction: 'out', category: 'transporte' },
    { id: 'tx-6', description: 'Restaurante', amount: 18600, direction: 'out', category: 'alimentação' },
    { id: 'tx-7', description: 'Salário', amount: 950000, direction: 'in', category: 'renda' },
  ],
};

/**
 * Compra em decisão no checkout.
 * Parcelado: 12x de R$ 330,66 com total de R$ 3.967,93 — como 12 × 330,66 =
 * 3.967,92, o centavo restante fica na última parcela (R$ 330,67), prática
 * comum de arredondamento em parcelamentos.
 */
export const checkoutProduct: CheckoutProduct = {
  name: 'Notebook 14 polegadas',
  price: 349900,
  pixDiscountPercent: 10,
  pixPrice: 314910,
  installmentPlan: {
    count: 12,
    installments: [...Array<Cents>(11).fill(33066), 33067],
  },
};
