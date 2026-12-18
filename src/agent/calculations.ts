import {
  EXPENSE_CATEGORIES,
  type BankSnapshot,
  type Cents,
  type CheckoutProduct,
  type ExpenseCategory,
  type Transaction,
} from '../data/mockBank.ts';

export function getAccount(bank: BankSnapshot, type: 'checking' | 'savings') {
  const account = bank.accounts.find((a) => a.type === type);
  if (!account) throw new Error(`Conta do tipo ${type} não encontrada nos dados.`);
  return account;
}

/** Saldo total das contas de depósito (corrente + poupança). Cartão não entra. */
export function totalBalance(bank: BankSnapshot): Cents {
  return bank.accounts.reduce((sum, a) => sum + a.balance, 0);
}

export function installmentTotal(product: CheckoutProduct): Cents {
  return product.installmentPlan.installments.reduce((sum, v) => sum + v, 0);
}

/** Valor da parcela "típica" (a primeira) para exibição "12x de R$ X". */
export function installmentValue(product: CheckoutProduct): Cents {
  return product.installmentPlan.installments[0];
}

export interface PixAffordability {
  pixPrice: Cents;
  checkingBalance: Cents;
  remainingAfterPix: Cents;
  canAfford: boolean;
}

export function pixAffordability(bank: BankSnapshot, product: CheckoutProduct): PixAffordability {
  const checkingBalance = getAccount(bank, 'checking').balance;
  const remainingAfterPix = checkingBalance - product.pixPrice;
  return {
    pixPrice: product.pixPrice,
    checkingBalance,
    remainingAfterPix,
    canAfford: remainingAfterPix >= 0,
  };
}

export interface PaymentComparison {
  listPrice: Cents;
  pixPrice: Cents;
  pixDiscount: Cents;
  installmentCount: number;
  installmentValue: Cents;
  installmentTotal: Cents;
  /** Quanto o Pix economiza em relação ao total parcelado. */
  pixSavingsVsInstallments: Cents;
  checkingAfterPix: Cents;
  cardAvailableLimit: Cents;
  /** Limite disponível imediatamente após parcelar (o total da compra é reservado). */
  cardAvailableAfterInstallments: Cents;
  /** Fatura atual somada à primeira parcela. */
  nextBillWithFirstInstallment: Cents;
  cardCoversInstallments: boolean;
}

export function comparePaymentOptions(bank: BankSnapshot, product: CheckoutProduct): PaymentComparison {
  const total = installmentTotal(product);
  const card = creditCardStatus(bank);
  return {
    listPrice: product.price,
    pixPrice: product.pixPrice,
    pixDiscount: product.price - product.pixPrice,
    installmentCount: product.installmentPlan.count,
    installmentValue: installmentValue(product),
    installmentTotal: total,
    pixSavingsVsInstallments: total - product.pixPrice,
    checkingAfterPix: getAccount(bank, 'checking').balance - product.pixPrice,
    cardAvailableLimit: card.available,
    cardAvailableAfterInstallments: card.available - total,
    nextBillWithFirstInstallment: card.currentBill + installmentValue(product),
    cardCoversInstallments: card.available >= total,
  };
}

export function expenses(bank: BankSnapshot): Transaction[] {
  return bank.transactions.filter((t) => t.direction === 'out');
}

export function topExpenses(bank: BankSnapshot, n = 3): Transaction[] {
  return [...expenses(bank)].sort((a, b) => b.amount - a.amount).slice(0, n);
}

export interface CategorySpending {
  category: ExpenseCategory;
  total: Cents;
  transactions: Transaction[];
}

export function spendingByCategory(bank: BankSnapshot, category: ExpenseCategory): CategorySpending {
  const txs = expenses(bank).filter((t) => t.category === category);
  return { category, total: txs.reduce((s, t) => s + t.amount, 0), transactions: txs };
}

export function spendingAllCategories(bank: BankSnapshot): CategorySpending[] {
  return EXPENSE_CATEGORIES.map((c) => spendingByCategory(bank, c));
}

export function totalIncome(bank: BankSnapshot): Cents {
  return bank.transactions.filter((t) => t.direction === 'in').reduce((s, t) => s + t.amount, 0);
}

export interface CreditCardStatus {
  name: string;
  limit: Cents;
  currentBill: Cents;
  available: Cents;
}

export function creditCardStatus(bank: BankSnapshot): CreditCardStatus {
  const { name, limit, currentBill } = bank.creditCard;
  return { name, limit, currentBill, available: limit - currentBill };
}
