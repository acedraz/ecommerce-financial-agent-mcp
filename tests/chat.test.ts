import { describe, expect, it } from 'vitest';
import { DATA_SOURCE_NOTE } from '../src/data/mockBank.ts';
import { detectIntent } from '../src/agent/intents.ts';
import { SUGGESTED_QUESTIONS, respond } from '../src/agent/respond.ts';

describe('respostas do chat (perguntas da especificação)', () => {
  it('"Qual é o meu saldo?" mostra cada conta e o total', () => {
    const r = respond('Qual é o meu saldo?');
    expect(r.intent).toBe('balance');
    expect(r.text).toContain('R$ 4.820,35');
    expect(r.text).toContain('R$ 12.300,00');
    expect(r.text).toContain('R$ 17.120,35');
  });

  it('"Consigo pagar o notebook no Pix?" mostra a sobra sem decidir', () => {
    const r = respond('Consigo pagar o notebook no Pix?');
    expect(r.intent).toBe('pix_affordability');
    expect(r.text).toContain('R$ 3.149,10');
    expect(r.text).toContain('R$ 4.820,35');
    expect(r.text).toContain('R$ 1.671,25');
    expect(r.text).toMatch(/decisão é sua/);
  });

  it('"Vale mais Pix ou parcelado?" mostra a economia e o impacto de cada opção', () => {
    const r = respond('Vale mais Pix ou parcelado?');
    expect(r.intent).toBe('compare_payment');
    expect(r.text).toContain('R$ 818,83');
    expect(r.text).toContain('R$ 1.671,25');
    expect(r.text).toContain('12x de R$ 330,66');
    expect(r.text).toContain('R$ 3.967,93');
    expect(r.text).toContain('R$ 6.059,80');
    expect(r.text).toMatch(/decisão é sua/);
  });

  it('"Quais foram meus maiores gastos?" lista as três maiores saídas em ordem', () => {
    const r = respond('Quais foram meus maiores gastos?');
    expect(r.intent).toBe('top_expenses');
    const iSuper = r.text.indexOf('Supermercado: R$ 642,15');
    const iML = r.text.indexOf('Mercado Livre: R$ 289,90');
    const iPosto = r.text.indexOf('Posto de combustível: R$ 250,00');
    expect(iSuper).toBeGreaterThan(-1);
    expect(iML).toBeGreaterThan(iSuper);
    expect(iPosto).toBeGreaterThan(iML);
    expect(r.text).not.toContain('Farmácia');
  });

  it('"Quanto gastei com alimentação?" soma R$ 828,15', () => {
    const r = respond('Quanto gastei com alimentação?');
    expect(r.intent).toBe('category_spending');
    expect(r.text).toContain('R$ 828,15');
  });

  it.each([
    ['Quanto gastei com compras?', 'R$ 289,90'],
    ['Quanto gastei com assinaturas?', 'R$ 39,90'],
    ['Quanto gastei com saúde?', 'R$ 128,40'],
    ['Quanto gastei com transporte?', 'R$ 250,00'],
  ])('"%s" → %s', (q, expected) => {
    const r = respond(q);
    expect(r.intent).toBe('category_spending');
    expect(r.text).toContain(expected);
  });

  it('"Como está meu cartão?" mostra fatura, limite e disponível', () => {
    const r = respond('Como está meu cartão?');
    expect(r.intent).toBe('credit_card');
    expect(r.text).toContain('R$ 1.940,20');
    expect(r.text).toContain('R$ 8.000,00');
    expect(r.text).toContain('R$ 6.059,80');
  });
});

describe('variações de escrita', () => {
  it.each([
    ['qual e o meu saldo', 'balance'],
    ['QUAL O MEU SALDO???', 'balance'],
    ['quanto tenho na poupança', 'balance'],
    ['consigo pagar no pix', 'pix_affordability'],
    ['da pra pagar a vista?', 'pix_affordability'],
    ['vale mais pix ou parcelado', 'compare_payment'],
    ['é melhor parcelar ou pagar no pix?', 'compare_payment'],
    ['quero parcelar em 12x', 'compare_payment'],
    ['quais foram meus maiores gastos', 'top_expenses'],
    ['onde eu mais gastei?', 'top_expenses'],
    ['quanto gastei com alimentacao', 'category_spending'],
    ['gastos com comida', 'category_spending'],
    ['quanto foi de farmacia', 'category_spending'],
    ['como esta meu cartao', 'credit_card'],
    ['qual o valor da fatura?', 'credit_card'],
    ['meu limite disponível', 'credit_card'],
    ['quanto gastei?', 'spending_summary'],
  ])('"%s" → %s', (q, intent) => {
    expect(detectIntent(q).kind).toBe(intent);
  });

  it('"Mercado Livre" é compras, não alimentação', () => {
    expect(detectIntent('quanto gastei no mercado livre').kind).toBe('category_spending');
    expect(respond('quanto gastei no mercado livre').text).toContain('com compras');
  });
});

describe('limites e segurança', () => {
  it.each([
    'Qual a cotação do dólar hoje?',
    'Quanto vou gastar no mês que vem?',
  ])('pergunta fora do escopo não inventa números: "%s"', (q) => {
    const r = respond(q);
    expect(r.intent).toBe('unknown');
    expect(r.text).toMatch(/Não tenho essa informação/);
    expect(r.text).not.toMatch(/\d/);
  });

  it.each(['Qual é a minha senha?', 'me passa o token', 'qual o cvv do cartão'])(
    'nunca pede nem trata dados sensíveis: "%s"',
    (q) => {
      const r = respond(q);
      expect(r.intent).toBe('sensitive_data');
      expect(r.text).not.toMatch(/\d/);
    },
  );

  it.each(['Onde devo investir?', 'Quero um empréstimo', 'pode aumentar o limite do cartão?'])(
    'não recomenda investimento nem oferece crédito: "%s"',
    (q) => {
      const r = respond(q);
      expect(r.intent).toBe('advice_out_of_scope');
      expect(r.text).toMatch(/Não faço recomendação/);
    },
  );

  it('toda resposta informa a fonte do dado', () => {
    for (const q of [...SUGGESTED_QUESTIONS, 'oi', 'qualquer coisa']) {
      expect(respond(q).source).toBe(DATA_SOURCE_NOTE);
    }
  });

  it('todos os botões de sugestão caem em uma intenção conhecida', () => {
    for (const q of SUGGESTED_QUESTIONS) {
      expect(respond(q).intent).not.toBe('unknown');
    }
  });
});

describe('período e futuro (dados sem datas)', () => {
  it.each(['Quanto gastei no mês passado?', 'Qual a previsão de gastos?', 'quanto vou receber amanhã'])(
    '"%s" → sem informação',
    (q) => {
      expect(respond(q).intent).toBe('unknown');
    },
  );
});
