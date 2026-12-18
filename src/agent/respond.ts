import {
  DATA_SOURCE_NOTE,
  checkoutProduct as defaultProduct,
  mockBank as defaultBank,
  type BankSnapshot,
  type CheckoutProduct,
} from '../data/mockBank.ts';
import {
  comparePaymentOptions,
  creditCardStatus,
  getAccount,
  installmentTotal,
  installmentValue,
  pixAffordability,
  spendingAllCategories,
  spendingByCategory,
  topExpenses,
  totalBalance,
  totalIncome,
} from './calculations.ts';
import { formatBRL } from './format.ts';
import { detectIntent, type Intent } from './intents.ts';

export interface AgentReply {
  intent: Intent['kind'];
  text: string;
  source: string;
}

export const SUGGESTED_QUESTIONS = [
  'Qual é o meu saldo?',
  'Consigo pagar o notebook no Pix?',
  'Vale mais Pix ou parcelado?',
  'Quais foram meus maiores gastos?',
  'Quanto gastei com alimentação?',
  'Como está meu cartão?',
] as const;

const CAPABILITIES = [
  'saldo das contas',
  'se o Pix do notebook cabe na conta corrente',
  'Pix × parcelado',
  'maiores gastos',
  'gasto por categoria (alimentação, compras, assinaturas, saúde, transporte)',
  'situação do cartão',
];

const NO_DECISION =
  'A decisão é sua: eu só mostro os números para ajudar na escolha.';

export function respond(
  question: string,
  bank: BankSnapshot = defaultBank,
  product: CheckoutProduct = defaultProduct,
): AgentReply {
  const intent = detectIntent(question);
  return { intent: intent.kind, text: buildText(intent, bank, product), source: DATA_SOURCE_NOTE };
}

function buildText(intent: Intent, bank: BankSnapshot, product: CheckoutProduct): string {
  switch (intent.kind) {
    case 'balance': {
      const checking = getAccount(bank, 'checking');
      const savings = getAccount(bank, 'savings');
      return [
        'Seus saldos agora:',
        `• ${checking.name}: ${formatBRL(checking.balance)}`,
        `• ${savings.name}: ${formatBRL(savings.balance)}`,
        `Total (corrente + poupança): ${formatBRL(totalBalance(bank))}.`,
        'O cartão de crédito não entra nesse total: fatura é dívida, e limite não é dinheiro seu.',
      ].join('\n');
    }

    case 'pix_affordability': {
      const p = pixAffordability(bank, product);
      const lines = [
        `O ${product.name} no Pix sai por ${formatBRL(p.pixPrice)} (${product.pixDiscountPercent}% de desconto sobre ${formatBRL(product.price)}).`,
        `Saldo da conta corrente: ${formatBRL(p.checkingBalance)}.`,
      ];
      if (p.canAfford) {
        lines.push(`O saldo cobre o Pix e sobram ${formatBRL(p.remainingAfterPix)} na conta corrente.`);
      } else {
        lines.push(`O saldo da conta corrente não cobre o Pix: faltariam ${formatBRL(-p.remainingAfterPix)}.`);
      }
      lines.push(NO_DECISION);
      return lines.join('\n');
    }

    case 'compare_payment': {
      const c = comparePaymentOptions(bank, product);
      return [
        `Comparando as formas de pagar o ${product.name}:`,
        `• Pix: ${formatBRL(c.pixPrice)} de uma vez. Na conta corrente sobram ${formatBRL(c.checkingAfterPix)}.`,
        `• Parcelado no cartão: ${c.installmentCount}x de ${formatBRL(c.installmentValue)}, total de ${formatBRL(c.installmentTotal)}. ` +
          `O limite disponível cai de ${formatBRL(c.cardAvailableLimit)} para ${formatBRL(c.cardAvailableAfterInstallments)}, ` +
          `e a próxima fatura iria para cerca de ${formatBRL(c.nextBillWithFirstInstallment)} (fatura atual + 1ª parcela).`,
        `No Pix você paga ${formatBRL(c.pixSavingsVsInstallments)} a menos que no total parcelado.`,
        'Parcelar preserva o saldo agora, mas compromete o cartão pelos próximos meses.',
        NO_DECISION,
      ].join('\n');
    }

    case 'top_expenses': {
      const top = topExpenses(bank, 3);
      return [
        'Suas três maiores saídas recentes:',
        ...top.map((t, i) => `${i + 1}. ${t.description}: ${formatBRL(t.amount)} (${t.category})`),
      ].join('\n');
    }

    case 'category_spending': {
      const s = spendingByCategory(bank, intent.category);
      if (s.transactions.length === 0) {
        return `Não encontrei saídas na categoria ${intent.category} nos dados fictícios desta demonstração.`;
      }
      const detail = s.transactions.map((t) => `${t.description} ${formatBRL(t.amount)}`).join(' + ');
      return [
        `Você gastou ${formatBRL(s.total)} com ${intent.category}.`,
        `Composição: ${detail}.`,
      ].join('\n');
    }

    case 'spending_summary': {
      const all = spendingAllCategories(bank).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);
      const total = all.reduce((s, c) => s + c.total, 0);
      return [
        'Seus gastos recentes por categoria:',
        ...all.map((c) => `• ${c.category}: ${formatBRL(c.total)}`),
        `Total de saídas: ${formatBRL(total)}.`,
      ].join('\n');
    }

    case 'credit_card': {
      const card = creditCardStatus(bank);
      return [
        `Situação do ${card.name.toLowerCase()}:`,
        `• Fatura atual: ${formatBRL(card.currentBill)}`,
        `• Limite total: ${formatBRL(card.limit)}`,
        `• Limite disponível: ${formatBRL(card.available)}`,
        'Lembrete: a fatura é um valor a pagar (dívida), não saldo disponível.',
      ].join('\n');
    }

    case 'income': {
      const incomes = bank.transactions.filter((t) => t.direction === 'in');
      return [
        'Entradas recentes:',
        ...incomes.map((t) => `• ${t.description}: ${formatBRL(t.amount)} (${t.category})`),
        `Total de entradas: ${formatBRL(totalIncome(bank))}.`,
      ].join('\n');
    }

    case 'checkout_summary':
      return [
        `Compra em decisão: ${product.name}.`,
        `• Preço: ${formatBRL(product.price)}`,
        `• Pix (${product.pixDiscountPercent}% de desconto): ${formatBRL(product.pixPrice)}`,
        `• Parcelado: ${product.installmentPlan.count}x de ${formatBRL(installmentValue(product))} (total ${formatBRL(installmentTotal(product))})`,
      ].join('\n');

    case 'sensitive_data':
      return [
        'Eu nunca peço nem uso senha, token, CPF, chave Pix ou dados do cartão.',
        'Não informe esses dados aqui. Esta demonstração usa apenas dados fictícios.',
      ].join('\n');

    case 'advice_out_of_scope':
      return [
        'Não faço recomendação de investimento nem ofereço crédito ou empréstimo.',
        `Posso ajudar com: ${CAPABILITIES.join('; ')}.`,
      ].join('\n');

    case 'help':
      return [
        'Olá! Sou o assistente financeiro do checkout. Respondo com base nos seus dados (fictícios nesta demonstração).',
        `Pergunte sobre: ${CAPABILITIES.join('; ')}.`,
      ].join('\n');

    case 'unknown':
      return [
        'Não tenho essa informação nos dados fictícios desta demonstração.',
        `Posso ajudar com: ${CAPABILITIES.join('; ')}.`,
      ].join('\n');
  }
}
