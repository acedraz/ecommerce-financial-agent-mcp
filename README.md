# Assistente Financeiro no Checkout — agente financeiro com MCP

**Levando o Banco para Onde o Cliente Já Está: um agente financeiro com MCP.**
Projeto do desafio do bootcamp **Bradesco – Agentes de IA do Zero à Prática** (DIO).
Autor: **Aislan Cedraz**.

- App publicado: **<https://acedraz.github.io/ecommerce-financial-agent-mcp/>** (GitHub Pages, atualizado automaticamente a cada push na `main` pelo workflow [deploy-pages.yml](.github/workflows/deploy-pages.yml), que também roda os testes)
- Repositório: `ecommerce-financial-agent-mcp`

> ⚠️ **Dados fictícios de demonstração — nenhum dado bancário real é acessado.**
> O app não faz login, não chama APIs externas e nunca pede senha, token ou
> dados bancários.

**Stack:** Vite + React + TypeScript no chat web, `@modelcontextprotocol/sdk`
no servidor MCP e Vitest nos testes. Escolhi essa stack por ser leve, gerar um
build estático fácil de publicar e permitir que o chat e o MCP compartilhem o
mesmo núcleo de regras em TypeScript.

---

## 1. Onde o cliente já está

O cliente está no **checkout de uma loja de e-commerce**, decidindo como pagar
um **Notebook 14 polegadas de R$ 3.499,00**:

- **Pix com 10% de desconto:** R$ 3.149,10;
- **Parcelado no cartão:** 12x de R$ 330,66, total de R$ 3.967,93.

Em vez de sair da loja para abrir o app do banco, ele pergunta ali mesmo, num
chat ao lado do resumo da compra, e o assistente responde em linguagem simples:

| Pergunta | O que o assistente responde |
|---|---|
| "Qual é o meu saldo?" | Corrente R$ 4.820,35, poupança R$ 12.300,00, total **R$ 17.120,35** |
| "Consigo pagar o notebook no Pix?" | O saldo da corrente cobre o Pix e **sobram R$ 1.671,25**, sem decidir pelo cliente |
| "Vale mais Pix ou parcelado?" | O Pix custa **R$ 818,83 a menos** que o parcelado; mostra o impacto no saldo, no limite e na fatura |
| "Quais foram meus maiores gastos?" | Supermercado R$ 642,15, Mercado Livre R$ 289,90, Posto de combustível R$ 250,00 |
| "Quanto gastei com alimentação?" | **R$ 828,15** (Supermercado + Restaurante); também responde compras, assinaturas, saúde e transporte |
| "Como está meu cartão?" | Fatura R$ 1.940,20, limite R$ 8.000,00, disponível R$ 6.059,80 |
| Qualquer outra pergunta | "Não tenho essa informação nos dados fictícios desta demonstração", sem inventar números |

O assistente também cuida de três coisas:
- **Não decide pelo cliente:** mostra os números de cada opção.
- **Não recomenda investimento nem oferece crédito.**
- **Recusa dados sensíveis:** se a pergunta envolver senha, token, CPF ou CVV, avisa que nunca pede esses dados.

## 2. De onde vem cada dado

Cada resposta mostra a origem do dado: *"Fonte: dados fictícios locais
(Etapa 1) — em produção, via MCP com consentimento do cliente."*

| Dado | Etapa 1 (entregue) | Caminho estudado no desafio | Endpoint em produção |
|---|---|---|---|
| Saldos (corrente e poupança) | `src/data/mockBank.ts` | Plaid Sandbox via `mcp-server-plaid` | Plaid `POST /accounts/get` · Pluggy `GET /accounts?itemId=…` |
| Cartão (limite, fatura) | `src/data/mockBank.ts` | Plaid Sandbox (conta do tipo *credit*) | Plaid `POST /accounts/get` · Pluggy `GET /accounts` (tipo `CREDIT`) |
| Transações e categorias | `src/data/mockBank.ts` | Plaid Sandbox (valor positivo = saída) | Plaid `POST /transactions/get` · Pluggy `GET /v2/transactions?accountId=…` |
| Conceitos (Item, conta, transação) | documentação | Pluggy via MCP remoto `https://mcp.pluggy.ai/mcp` | (documentação) |
| Produto do checkout | `src/data/mockBank.ts` | sistema da própria loja | API da loja |

Esses dados percorrem o seguinte caminho, da pergunta até o endpoint:

```
Pergunta do cliente
  → src/agent/intents.ts        interpreta a intenção (regras determinísticas)
  → src/agent/calculations.ts   calcula com os dados (centavos inteiros, sem arredondamento errado)
  → src/data/mockBank.ts        Etapa 1: dados fictícios locais
                                Etapa 2: provedor que chama /accounts/get e /transactions/get
  → src/agent/respond.ts        monta a resposta em português + fonte
  → Chat web  (src/web)         ou  Servidor MCP (src/mcp/server.ts) para qualquer IA
```

**Sobre a Plaid e o Open Finance:** a Plaid é **só um laboratório**. Ela não
representa o Open Finance brasileiro, que em produção exige consentimento do
cliente, escopo autorizado, revogação e segurança. A Pluggy entrou como fonte
de documentação da integração brasileira, sem acessar dados. Por isso esta
entrega é a **Etapa 1 bem explicada** (dados locais fictícios com aviso
visível), e não uma integração pela metade. Nenhum endpoint real é chamado pelo
app.

**Saldo do cartão é dívida:** na Plaid, o `balance` de uma conta de crédito é
o valor devido, e o "disponível" é limite, não dinheiro do cliente. Por isso
o cartão **não entra** no saldo total.

## 3. Como configurar os servidores MCP

O passo a passo completo está em **[docs/mcp-setup.md](docs/mcp-setup.md)**. Em resumo:

1. **Pluggy (documentação, sem chave):** adicione um servidor **Streamable HTTP**
   com a URL `https://mcp.pluggy.ai/mcp`, confira com `/mcp` e peça à IA que
   explique o que é um Item, citando as fontes.
2. **Plaid (Sandbox):** copie o Client ID e o secret de Sandbox em
   *Developers → Keys*, instale o `uv` e adicione o `mcp-server-plaid` como
   **STDIO**, com o caminho do `uvx` no comando e as duas chaves **apenas como
   variáveis de ambiente**. Crie um Item de teste, leia contas, saldos e
   transações e peça tabelas com três padrões de gasto.
3. **MCP deste repositório:** `npm run build:mcp` e adicione
   `node dist-mcp/mcp/server.js` como servidor STDIO. São 8 ferramentas
   somente leitura (`consultar_saldos`, `verificar_pix`,
   `comparar_pix_parcelado`, `gasto_por_categoria` etc.) e nenhuma chave.

## 4. Especificação e ajustes

**Ferramenta usada:** A especificação completa e as ferramentas usadas, no formato
do guia (páginas 25 a 28) adaptada ao cenário do checkout, está em
**[docs/especificacao.md](docs/especificacao.md)**. Ela também pode ser colada
no Lovable para gerar uma versão equivalente.

Resumo da especificação:
- **Cenário:** checkout de e-commerce, decisão de pagamento do notebook.
- **Dados:** contas, cartão, 6 saídas e 1 entrada, todos fictícios e
  centralizados em `src/data/mockBank.ts`.
- **Perguntas:** as 6 da tabela da seção 1, aceitando variações de escrita
  (com ou sem acento e pontuação, maiúsculas, sinônimos).
- **Aviso:** "Dados fictícios de demonstração — nenhum dado bancário real é
  acessado", fixo no topo.
- **Fonte em cada resposta**, valores em reais formatados em pt-BR.
- **Limites:** não inventa números, não decide pelo cliente, não recomenda
  investimento nem crédito e nunca pede senha, token ou dados bancários.

Ajustes feitos durante a construção:
- **Parcelamento:** 12 × R$ 330,66 = R$ 3.967,92, mas o total anunciado é
  R$ 3.967,93. Modelei a última parcela como R$ 330,67 (arredondamento comum
  em parcelamentos), para manter o total exato.
- **Valores em centavos inteiros**, para evitar erros de ponto flutuante.
- **Perguntas sobre período ou futuro** ("mês passado", "vou gastar") passaram a
  responder "não tenho essa informação": os dados não têm datas, e responder
  inventaria números.
- **Servidor MCP próprio**, além do chat web, com o mesmo núcleo de regras.

Ajustes feitos depois da primeira versão:
- **Interface revisada no navegador**, no desktop e no celular: o aviso de dados
  fictícios passou a ocupar toda a largura da tela, e o botão "Nova conversa"
  deixou de quebrar linha no celular.
- **MCP da Plaid corrigido:** o `mcp-server-plaid` não conectava
  (`CONNECTION_CLOSED`) porque a versão nova da biblioteca `plaid-python` (48)
  mudou a estrutura de módulos (`No module named 'plaid.api'`). Fixei
  `--with plaid-python==47.0.0` no comando do `uvx` e documentei o erro e a
  correção em [docs/mcp-setup.md](docs/mcp-setup.md).
- **Instituição do Item confirmada:** a consulta à Plaid Sandbox retornou
  `ins_109508` (First Platypus Bank), detalhe que o guia da aula deixava pendente.
- **Evidências reais:** prints do app, da Pluggy, da Plaid e do MCP próprio,
  gerados a partir de consultas executadas de fato, sem chaves nem tokens
  (ver seção 8).
- **Publicação contínua:** app no GitHub Pages, com um workflow que roda os
  testes e publica um novo build a cada push na `main`.

## 5. Melhoria escolhida: gasto por categoria

O assistente soma as saídas por categoria e mostra a composição:

> **Quanto gastei com alimentação?**
> Você gastou **R$ 828,15** com alimentação.
> Composição: Supermercado R$ 642,15 + Restaurante R$ 186,00.

Também funciona para as outras categorias dos dados (compras R$ 289,90,
assinaturas R$ 39,90, saúde R$ 128,40, transporte R$ 250,00), aceita sinônimos
("comida", "farmácia", "gasolina", "streaming") e, sem categoria ("quanto
gastei?"), traz o resumo de todas. "Mercado Livre" é classificado como
compras, não como alimentação. No MCP, a mesma melhoria é a ferramenta
`gasto_por_categoria`.

## 6. Estrutura do projeto

```
src/
  data/mockBank.ts       dados fictícios (único ponto de troca para a Etapa 2)
  agent/                 regras puras e testáveis
    format.ts            formatação em reais (Intl.NumberFormat pt-BR)
    calculations.ts      saldos, Pix, parcelado, gastos, cartão
    intents.ts           interpretação das perguntas
    respond.ts           respostas em português + fonte
  mcp/server.ts          servidor MCP (stdio) com 8 ferramentas, 1 recurso e 1 prompt
  web/                   chat (React): App.tsx, styles.css, main.tsx
tests/                   testes de cálculo, do chat e do servidor MCP
docs/                    mcp-setup.md, especificacao.md, dio-delivery.md
prints/                  evidências (ver prints/README.md)
```

## 7. Como rodar localmente

Requisito: Node.js 20 ou superior.

```bash
npm install
```

Para abrir o chat em modo de desenvolvimento (abre em http://localhost:5173):

```bash
npm run dev
```

Para rodar os testes:

```bash
npm test
```

Para gerar o build de produção (estático, na pasta `dist/`, publicável em GitHub Pages, Netlify ou Vercel):

```bash
npm run build
```

Para visualizar o build:

```bash
npm run preview
```

Para rodar o servidor MCP (stdio), em desenvolvimento ou a partir do build:

```bash
npm run mcp
```

```bash
npm run build:mcp && node dist-mcp/mcp/server.js
```

Os testes travam os números exigidos: saldo total, sobra após o Pix, economia
Pix × parcelado, soma de todas as categorias, três maiores gastos, situação do
cartão, perguntas desconhecidas e as ferramentas do servidor MCP.

## 8. Evidências de funcionamento

Os prints ficam em [`prints/`](prints/). A lista e a origem de cada um estão em
[prints/README.md](prints/README.md).

**Consulta à Pluggy executada em 18/12/2026** pelo Claude Code com o MCP remoto
`https://mcp.pluggy.ai/mcp` (Streamable HTTP, sem chave). Foram usadas só as
ferramentas de documentação (`query` e `search_docs`), que explicaram o que é um
Item e citaram as fontes de `docs.pluggy.ai`.

**Consulta à Plaid Sandbox executada em 18/12/2026** pelo Claude Code com o MCP
`plaid` (`mcp-server-plaid`). O Item de teste foi criado pela ferramenta
`get_sandbox_access_token`, com o produto `transactions`, sem webhook e com a
instituição `ins_109508` (First Platypus Bank). Depois a API retornou 14 contas
e 48 de 48 transações (20/09 a 18/12/2026, em USD), via `/accounts/get` e
`/transactions/get`. Os prints `plaid-tabelas-*.png` são o relatório dessa
consulta renderizado a partir da resposta da API. Nenhuma chave nem
`access_token` aparece neles.

| Evidência | Arquivo |
|---|---|
| IA explicando o que é um Item, com fontes (Pluggy MCP) | ![Pluggy: o que é um Item](prints/pluggy-item.png) |
| Contas e saldos (Plaid Sandbox via MCP) | ![Contas Plaid](prints/plaid-tabelas-1.png) |
| Transações e três padrões de gasto (Plaid Sandbox via MCP) | ![Transações Plaid](prints/plaid-tabelas-2.png) |
| Conversa no app: Pix × parcelado | ![Pix × parcelado](prints/app-conversa-1.png) |
| Conversa no app: gasto por categoria e pergunta fora do escopo | ![Gasto por categoria](prints/app-conversa-2.png) |
| App no celular: Pix cabe no saldo? | <img src="prints/app-conversa-3.png" alt="App no celular" width="280"> |
| IA usando o MCP deste repositório | ![MCP próprio](prints/mcp-servidor-proprio.png) |

## 9. Próximos passos (Etapa 2)

- **Backend próprio, com as chaves só no servidor** (`PLAID_CLIENT_ID`,
  `PLAID_SECRET`, `PLAID_ACCESS_TOKEN` num gerenciador de segredos, nunca no
  navegador). O frontend e o MCP passam a chamar esse backend, que consulta
  `/accounts/get` e `/transactions/get` (ou `/transactions/sync`), percorre
  todas as páginas e trata `PRODUCT_NOT_READY`.
- **Consentimento do cliente no modelo do Open Finance**, via um agregador
  brasileiro como a Pluggy: escopo autorizado, prazo e revogação, com cada
  sessão vinculada apenas aos dados autorizados para ela.
- **Avisos por webhook** (ex.: `SYNC_UPDATES_AVAILABLE`, como na página 18 do
  guia), repassados ao cliente no canal onde ele já está (push no app da loja,
  SMS ou WhatsApp).
- Mostrar valores em reais com **conversão declarada** quando a fonte estiver
  em outra moeda (a Plaid Sandbox retorna USD).
