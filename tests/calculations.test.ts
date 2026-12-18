import { describe, expect, it } from 'vitest';
import { checkoutProduct, mockBank } from '../src/data/mockBank.ts';
import {
  comparePaymentOptions,
  creditCardStatus,
  installmentTotal,
  pixAffordability,
  spendingAllCategories,
  spendingByCategory,
  topExpenses,
  totalBalance,
} from '../src/agent/calculations.ts';
import { formatBRL } from '../src/agent/format.ts';

describe('formatação pt-BR', () => {
  it('formata centavos como reais', () => {
    expect(formatBRL(482035)).toBe('R$ 4.820,35');
    expect(formatBRL(1230000)).toBe('R$ 12.300,00');
    expect(formatBRL(3990)).toBe('R$ 39,90');
  });
});

describe('dados do checkout', () => {
  it('Pix tem 10% de desconto sobre o preço', () => {
    expect(checkoutProduct.price).toBe(349900);
    expect(checkoutProduct.pixPrice).toBe(Math.round(checkoutProduct.price * 0.9));
  });

  it('parcelado: 12 parcelas somando R$ 3.967,93', () => {
    expect(checkoutProduct.installmentPlan.installments).toHaveLength(12);
    expect(checkoutProduct.installmentPlan.installments[0]).toBe(33066);
    expect(formatBRL(installmentTotal(checkoutProduct))).toBe('R$ 3.967,93');
  });
});

describe('regras de cálculo', () => {
  it('saldo total (corrente + poupança) = R$ 17.120,35', () => {
    expect(formatBRL(totalBalance(mockBank))).toBe('R$ 17.120,35');
  });

  it('pagando o Pix da conta corrente sobram R$ 1.671,25', () => {
    const r = pixAffordability(mockBank, checkoutProduct);
    expect(r.canAfford).toBe(true);
    expect(formatBRL(r.remainingAfterPix)).toBe('R$ 1.671,25');
  });

  it('economia do Pix contra o total parcelado = R$ 818,83', () => {
    const c = comparePaymentOptions(mockBank, checkoutProduct);
    expect(formatBRL(c.pixSavingsVsInstallments)).toBe('R$ 818,83');
    expect(formatBRL(c.pixDiscount)).toBe('R$ 349,90');
    expect(c.cardCoversInstallments).toBe(true);
  });

  it('três maiores saídas', () => {
    expect(topExpenses(mockBank, 3).map((t) => [t.description, formatBRL(t.amount)])).toEqual([
      ['Supermercado', 'R$ 642,15'],
      ['Mercado Livre', 'R$ 289,90'],
      ['Posto de combustível', 'R$ 250,00'],
    ]);
  });

  it('o salário (entrada) nunca aparece entre os gastos', () => {
    expect(topExpenses(mockBank, 10).some((t) => t.description === 'Salário')).toBe(false);
  });

  it.each([
    ['alimentação', 'R$ 828,15'],
    ['compras', 'R$ 289,90'],
    ['assinaturas', 'R$ 39,90'],
    ['saúde', 'R$ 128,40'],
    ['transporte', 'R$ 250,00'],
  ] as const)('soma da categoria %s = %s', (category, expected) => {
    expect(formatBRL(spendingByCategory(mockBank, category).total)).toBe(expected);
  });

  it('todas as categorias somadas = total de saídas', () => {
    const sum = spendingAllCategories(mockBank).reduce((s, c) => s + c.total, 0);
    expect(formatBRL(sum)).toBe('R$ 1.536,35');
  });

  it('situação do cartão', () => {
    const c = creditCardStatus(mockBank);
    expect(formatBRL(c.limit)).toBe('R$ 8.000,00');
    expect(formatBRL(c.currentBill)).toBe('R$ 1.940,20');
    expect(formatBRL(c.available)).toBe('R$ 6.059,80');
  });
});
