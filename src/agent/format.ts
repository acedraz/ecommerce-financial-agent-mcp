import type { Cents } from '../data/mockBank.ts';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata centavos como moeda brasileira, ex.: 482035 → "R$ 4.820,35". */
export function formatBRL(cents: Cents): string {
  // Intl usa espaço não separável entre "R$" e o número; normalizamos para
  // espaço comum para facilitar leitura em terminais e testes.
  return brl.format(cents / 100).replace(/\u00a0/g, ' ');
}
