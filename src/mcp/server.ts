#!/usr/bin/env node
/**
 * Servidor MCP (stdio) do Agente Financeiro no Checkout.
 *
 * Expõe as mesmas regras do chat web como ferramentas MCP, para que qualquer
 * cliente de IA compatível (Claude, Codex, Cursor, etc.) possa responder às
 * perguntas do cliente na hora do pagamento. Só leitura: nenhuma ferramenta
 * movimenta dinheiro, pede credenciais ou chama APIs externas.
 *
 * Dados: fictícios e locais (Etapa 1). Na Etapa 2, troque `mockBank` por um
 * provedor que consulte a API com consentimento do cliente.
 */
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  DATA_SOURCE_NOTE,
  DEMO_DISCLAIMER,
  EXPENSE_CATEGORIES,
  checkoutProduct,
  mockBank,
  type Cents,
} from '../data/mockBank.ts';
import {
  comparePaymentOptions,
  creditCardStatus,
  installmentTotal,
  installmentValue,
  pixAffordability,
  spendingAllCategories,
  spendingByCategory,
  topExpenses,
  totalBalance,
} from '../agent/calculations.ts';
import { formatBRL } from '../agent/format.ts';
import { respond } from '../agent/respond.ts';

const money = (cents: Cents) => ({ centavos: cents, formatado: formatBRL(cents) });

/** Resposta padrão: texto legível + dados estruturados, sempre com a fonte. */
function reply(text: string, data: Record<string, unknown>) {
  const payload = { ...data, fonte: DATA_SOURCE_NOTE, aviso: DEMO_DISCLAIMER };
  return {
    content: [
      { type: 'text' as const, text: `${text}\n\n${DATA_SOURCE_NOTE}` },
      { type: 'text' as const, text: JSON.stringify(payload, null, 2) },
    ],
    structuredContent: payload,
  };
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export function createServer(): McpServer {
  const server = new McpServer(
    { name: 'ecommerce-financial-agent', version: '1.0.0' },
    {
      instructions:
        'Agente financeiro para o checkout de uma loja de e-commerce. Use as ferramentas para responder em português, ' +
        'em linguagem simples, sobre saldos, Pix × parcelado, gastos e cartão. Os dados são FICTÍCIOS. ' +
        'Nunca invente números: use apenas o que as ferramentas retornam. Não decida pelo cliente, não recomende ' +
        'investimentos nem ofereça crédito, e nunca peça senha, token ou dados bancários reais. ' +
        'Cite a fonte retornada em cada resposta.',
    },
  );

  server.registerTool(
    'consultar_saldos',
    {
      title: 'Consultar saldos',
      description: 'Saldo da conta corrente, da poupança e o total (o cartão de crédito não entra no total).',
      annotations: READ_ONLY,
    },
    async () => {
      const contas = mockBank.accounts.map((a) => ({ id: a.id, tipo: a.type, nome: a.name, saldo: money(a.balance) }));
      const total = totalBalance(mockBank);
      return reply(
        contas.map((c) => `${c.nome}: ${c.saldo.formatado}`).join('\n') + `\nTotal: ${formatBRL(total)}`,
        { contas, total: money(total) },
      );
    },
  );

  server.registerTool(
    'resumo_checkout',
    {
      title: 'Resumo da compra no checkout',
      description: 'Produto em decisão no checkout, com preço, preço no Pix e condições de parcelamento.',
      annotations: READ_ONLY,
    },
    async () => {
      const p = checkoutProduct;
      return reply(
        `${p.name}: ${formatBRL(p.price)}; Pix ${formatBRL(p.pixPrice)}; ` +
          `${p.installmentPlan.count}x de ${formatBRL(installmentValue(p))} (total ${formatBRL(installmentTotal(p))}).`,
        {
          produto: p.name,
          preco: money(p.price),
          pix: { descontoPercentual: p.pixDiscountPercent, valor: money(p.pixPrice) },
          parcelado: {
            parcelas: p.installmentPlan.count,
            valorParcela: money(installmentValue(p)),
            parcelasDetalhadas: p.installmentPlan.installments,
            total: money(installmentTotal(p)),
          },
        },
      );
    },
  );

  server.registerTool(
    'verificar_pix',
    {
      title: 'Verificar pagamento no Pix',
      description: 'Compara o valor do Pix do produto com o saldo da conta corrente e mostra quanto sobra. Não decide pelo cliente.',
      annotations: READ_ONLY,
    },
    async () => {
      const r = pixAffordability(mockBank, checkoutProduct);
      return reply(respond('Consigo pagar o notebook no Pix?').text, {
        valorPix: money(r.pixPrice),
        saldoContaCorrente: money(r.checkingBalance),
        sobraAposPix: money(r.remainingAfterPix),
        saldoCobre: r.canAfford,
      });
    },
  );

  server.registerTool(
    'comparar_pix_parcelado',
    {
      title: 'Comparar Pix × parcelado',
      description: 'Economia do Pix contra o total parcelado e o impacto de cada opção no saldo e no cartão.',
      annotations: READ_ONLY,
    },
    async () => {
      const c = comparePaymentOptions(mockBank, checkoutProduct);
      return reply(respond('Vale mais Pix ou parcelado?').text, {
        precoCheio: money(c.listPrice),
        pix: money(c.pixPrice),
        descontoPix: money(c.pixDiscount),
        parcelas: c.installmentCount,
        valorParcela: money(c.installmentValue),
        totalParcelado: money(c.installmentTotal),
        economiaPixVsParcelado: money(c.pixSavingsVsInstallments),
        contaCorrenteAposPix: money(c.checkingAfterPix),
        limiteDisponivelCartao: money(c.cardAvailableLimit),
        limiteDisponivelAposParcelar: money(c.cardAvailableAfterInstallments),
        proximaFaturaComPrimeiraParcela: money(c.nextBillWithFirstInstallment),
        cartaoComportaParcelamento: c.cardCoversInstallments,
      });
    },
  );

  server.registerTool(
    'maiores_gastos',
    {
      title: 'Maiores gastos',
      description: 'Lista as maiores saídas recentes, da maior para a menor.',
      inputSchema: { quantidade: z.number().int().min(1).max(10).default(3).describe('Quantas saídas listar (padrão 3).') },
      annotations: READ_ONLY,
    },
    async ({ quantidade }) => {
      const top = topExpenses(mockBank, quantidade);
      return reply(
        top.map((t, i) => `${i + 1}. ${t.description}: ${formatBRL(t.amount)} (${t.category})`).join('\n'),
        { saidas: top.map((t) => ({ descricao: t.description, categoria: t.category, valor: money(t.amount) })) },
      );
    },
  );

  server.registerTool(
    'gasto_por_categoria',
    {
      title: 'Gasto por categoria',
      description: 'Soma das saídas de uma categoria. Sem categoria, retorna o total de todas as categorias.',
      inputSchema: {
        categoria: z.enum(EXPENSE_CATEGORIES as unknown as [string, ...string[]]).optional()
          .describe('Uma das categorias: compras, alimentação, assinaturas, saúde, transporte.'),
      },
      annotations: READ_ONLY,
    },
    async ({ categoria }) => {
      const list = categoria
        ? [spendingByCategory(mockBank, categoria as (typeof EXPENSE_CATEGORIES)[number])]
        : spendingAllCategories(mockBank);
      return reply(
        list.map((c) => `${c.category}: ${formatBRL(c.total)}`).join('\n'),
        {
          categorias: list.map((c) => ({
            categoria: c.category,
            total: money(c.total),
            transacoes: c.transactions.map((t) => ({ descricao: t.description, valor: money(t.amount) })),
          })),
        },
      );
    },
  );

  server.registerTool(
    'situacao_cartao',
    {
      title: 'Situação do cartão',
      description: 'Fatura atual, limite total e limite disponível do cartão de crédito.',
      annotations: READ_ONLY,
    },
    async () => {
      const c = creditCardStatus(mockBank);
      return reply(respond('Como está meu cartão?').text, {
        faturaAtual: money(c.currentBill),
        limiteTotal: money(c.limit),
        limiteDisponivel: money(c.available),
      });
    },
  );

  server.registerTool(
    'perguntar_assistente',
    {
      title: 'Perguntar ao assistente',
      description:
        'Responde a uma pergunta em linguagem natural com as mesmas regras do chat web. ' +
        'Para perguntas fora dos dados, diz que não tem a informação (nunca inventa números).',
      inputSchema: { pergunta: z.string().min(1).max(500).describe('Pergunta do cliente, em português.') },
      annotations: READ_ONLY,
    },
    async ({ pergunta }) => {
      const r = respond(pergunta);
      return reply(r.text, { intencao: r.intent });
    },
  );

  server.registerResource(
    'dados-ficticios',
    'financeiro://dados-ficticios',
    {
      title: 'Dados fictícios do banco de teste',
      description: 'Snapshot completo (em centavos) usado pela demonstração. Nenhum dado real.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify({ aviso: DEMO_DISCLAIMER, banco: mockBank, checkout: checkoutProduct }, null, 2),
        },
      ],
    }),
  );

  server.registerPrompt(
    'assistente_checkout',
    {
      title: 'Assistente financeiro no checkout',
      description: 'Prompt de sistema para atuar como assistente financeiro no checkout com estas ferramentas.',
    },
    () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              'Você é o assistente financeiro do checkout de uma loja online. O cliente está decidindo como pagar um ' +
              'notebook. Responda em português simples, usando somente os números retornados pelas ferramentas ' +
              'deste servidor MCP. Apresente os números sem decidir pelo cliente. Não recomende investimentos, não ' +
              'ofereça crédito e nunca peça senha, token ou dados bancários. Termine cada resposta com a fonte do dado. ' +
              `Avise que: ${DEMO_DISCLAIMER}`,
          },
        },
      ],
    }),
  );

  return server;
}

async function main() {
  const server = createServer();
  await server.connect(new StdioServerTransport());
  // stdout é o canal do protocolo; logs vão para stderr.
  console.error('[ecommerce-financial-agent] servidor MCP pronto (stdio). Dados fictícios.');
}

const isEntrypoint = process.argv[1] !== undefined && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
if (isEntrypoint) {
  main().catch((err) => {
    console.error('[ecommerce-financial-agent] erro fatal:', err);
    process.exit(1);
  });
}
