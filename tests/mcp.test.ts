import { describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../src/mcp/server.ts';

async function connect() {
  const server = createServer();
  const client = new Client({ name: 'test', version: '0.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

const text = (r: Awaited<ReturnType<Client['callTool']>>) =>
  (r.content as Array<{ type: string; text: string }>)[0].text;

describe('servidor MCP', () => {
  it('expõe as ferramentas, o recurso e o prompt', async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      [
        'comparar_pix_parcelado',
        'consultar_saldos',
        'gasto_por_categoria',
        'maiores_gastos',
        'perguntar_assistente',
        'resumo_checkout',
        'situacao_cartao',
        'verificar_pix',
      ].sort(),
    );
    expect(tools.every((t) => t.annotations?.readOnlyHint === true)).toBe(true);
    expect((await client.listResources()).resources[0].uri).toBe('financeiro://dados-ficticios');
    expect((await client.listPrompts()).prompts[0].name).toBe('assistente_checkout');
  });

  it('ferramentas retornam os números travados, com a fonte', async () => {
    const client = await connect();
    const saldo = await client.callTool({ name: 'consultar_saldos', arguments: {} });
    expect(text(saldo)).toContain('R$ 17.120,35');
    expect(text(saldo)).toContain('Fonte: dados fictícios locais');

    const comp = await client.callTool({ name: 'comparar_pix_parcelado', arguments: {} });
    expect(comp.structuredContent).toMatchObject({ economiaPixVsParcelado: { centavos: 81883 } });

    const cat = await client.callTool({ name: 'gasto_por_categoria', arguments: { categoria: 'alimentação' } });
    expect(text(cat)).toContain('R$ 828,15');

    const top = await client.callTool({ name: 'maiores_gastos', arguments: { quantidade: 3 } });
    expect(text(top)).toMatch(/Supermercado[\s\S]*Mercado Livre[\s\S]*Posto de combustível/);
  });

  it('rejeita categoria inexistente', async () => {
    const client = await connect();
    const r = await client.callTool({ name: 'gasto_por_categoria', arguments: { categoria: 'viagens' } });
    expect(r.isError).toBe(true);
  });

  it('perguntar_assistente não inventa dados fora do escopo', async () => {
    const client = await connect();
    const r = await client.callTool({ name: 'perguntar_assistente', arguments: { pergunta: 'cotação do dólar?' } });
    expect(text(r)).toMatch(/Não tenho essa informação/);
  });
});
