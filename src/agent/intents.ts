import type { ExpenseCategory } from '../data/mockBank.ts';

export type Intent =
  | { kind: 'balance' }
  | { kind: 'pix_affordability' }
  | { kind: 'compare_payment' }
  | { kind: 'top_expenses' }
  | { kind: 'category_spending'; category: ExpenseCategory }
  | { kind: 'spending_summary' }
  | { kind: 'credit_card' }
  | { kind: 'income' }
  | { kind: 'checkout_summary' }
  | { kind: 'sensitive_data' }
  | { kind: 'advice_out_of_scope' }
  | { kind: 'help' }
  | { kind: 'unknown' };

/** Minúsculas, sem acentos, sem pontuação e com espaços simples. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const has = (t: string, ...patterns: RegExp[]) => patterns.some((p) => p.test(t));

const CATEGORY_PATTERNS: Array<[ExpenseCategory, RegExp]> = [
  ['alimentação', /\b(alimentacao|alimentar|comida|restaurantes?|supermercados?|refeic\w*)\b/],
  ['assinaturas', /\b(assinaturas?|streaming)\b/],
  ['saúde', /\b(saude|farmacias?|remedios?)\b/],
  ['transporte', /\b(transportes?|combustivel|gasolina|posto)\b/],
  ['compras', /\b(compras|mercado livre)\b/],
];

export function detectCategory(normalized: string): ExpenseCategory | null {
  for (const [category, pattern] of CATEGORY_PATTERNS) {
    if (pattern.test(normalized)) return category;
  }
  return null;
}

/**
 * Interpretação determinística (por regras) da pergunta do cliente.
 * A ordem importa: proteções primeiro, depois as intenções mais específicas.
 */
export function detectIntent(question: string): Intent {
  const t = normalize(question);
  if (!t) return { kind: 'help' };

  if (has(t, /\bsenhas?\b/, /\btokens?\b/, /\bcpf\b/, /\bchave pix\b/, /\bnumero do cartao\b/, /\bcvv\b/, /\bcodigo de seguranca\b/)) {
    return { kind: 'sensitive_data' };
  }

  if (
    has(
      t,
      /\binvest\w*/,
      /\bacoes\b/,
      /\bcripto\w*/,
      /\bemprestimos?\b/,
      /\bfinanciamentos?\b/,
      /\baumentar (o )?limite\b/,
      /\bconsignado\b/,
    )
  ) {
    return { kind: 'advice_out_of_scope' };
  }

  // Os dados fictícios não têm datas nem projeções: perguntas sobre período
  // ou futuro não podem ser respondidas sem inventar números.
  if (
    has(
      t,
      /\b(vou|vamos|irei) (gastar|receber|pagar|ter)\b/,
      /\b(mes|ano|semana) (que vem|passado|anterior|retrasado)\b/,
      /\bproxim[oa]s? (mes|meses|ano|semana)\b/,
      /\bprevis\w*/,
      /\bprojec\w*/,
      /\b(ontem|amanha)\b/,
    )
  ) {
    return { kind: 'unknown' };
  }

  const mentionsPix = has(t, /\bpix\b/, /\ba vista\b/);
  const mentionsInstallments = has(t, /\bparcel\w*/, /\bprestac\w*/, /\ba prazo\b/, /\b12x\b/);
  if (
    (mentionsPix && mentionsInstallments) ||
    has(t, /\bvale (mais )?a pena\b/, /\bvale mais\b/, /\bcompar\w*/, /\bmelhor (forma|opcao|jeito)\b/, /\bqual (forma|opcao) de pagamento\b/)
  ) {
    return { kind: 'compare_payment' };
  }
  if (mentionsPix) return { kind: 'pix_affordability' };
  if (mentionsInstallments) return { kind: 'compare_payment' };

  if (has(t, /\bmaior(es)? (gastos?|saidas?|despesas?)\b/, /\bprincipais (gastos|saidas|despesas)\b/, /\bmais gastei\b/, /\bgastei mais\b/, /\bonde (eu )?(mais )?gast\w*/)) {
    return { kind: 'top_expenses' };
  }

  const category = detectCategory(t);
  if (category && !has(t, /\bcartao\b/, /\bfatura\b/)) {
    return { kind: 'category_spending', category };
  }

  if (has(t, /\bcartao\b/, /\bfatura\b/, /\blimite\b/)) return { kind: 'credit_card' };

  if (has(t, /\bgast\w*/, /\bdespesas?\b/, /\bsaidas?\b/, /\bcategorias?\b/)) {
    return { kind: 'spending_summary' };
  }

  if (has(t, /\bsaldos?\b/, /\bquanto (eu )?tenho\b/, /\bdinheiro (na|em) conta\b/, /\bpoupanca\b/, /\bconta corrente\b/)) {
    return { kind: 'balance' };
  }

  if (has(t, /\bsalario\b/, /\brenda\b/, /\bentradas?\b/, /\brecebi\b/)) return { kind: 'income' };

  if (has(t, /\bnotebook\b/, /\bcompra\b/, /\bcheckout\b/, /\bpreco\b/, /\bquanto custa\b/)) {
    return { kind: 'checkout_summary' };
  }

  if (has(t, /^(oi|ola|bom dia|boa tarde|boa noite|e ai)\b/, /\bajuda\b/, /\bo que (voce )?(faz|sabe|pode)\b/, /\bcomo funciona\b/)) {
    return { kind: 'help' };
  }

  return { kind: 'unknown' };
}
