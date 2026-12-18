# Texto para o campo "Descrição" da entrega na DIO

> Copie o bloco abaixo. Antes de enviar, revise os trechos marcados com
> **[AJUSTAR APÓS EXECUTAR]**: eles dependem de etapas manuais (consultas à
> Pluggy e à Plaid, prints e publicação) que precisam ter sido feitas de verdade.

---

**Assistente Financeiro no Checkout: levando o banco para onde o cliente já está**

Escolhi como cenário o **checkout de uma loja de e-commerce**. O cliente está
decidindo como pagar um **notebook de R$ 3.499,00**: no Pix com 10% de desconto
(R$ 3.149,10) ou parcelado em 12x de R$ 330,66 (total de R$ 3.967,93). Em vez
de sair da loja para abrir o app do banco, ele pergunta num chat ao lado do
resumo da compra.

O assistente responde em português simples:
- **saldo:** corrente, poupança e total de R$ 17.120,35;
- **Pix:** se o saldo cobre o Pix e quanto sobra (R$ 1.671,25);
- **Pix × parcelado:** o Pix custa R$ 818,83 a menos que o total parcelado, e o
  assistente mostra o impacto no saldo e no cartão sem decidir pelo cliente;
- **maiores gastos;**
- **gasto por categoria**, a melhoria escolhida (ex.: alimentação, R$ 828,15);
- **situação do cartão:** fatura, limite e disponível.

Perguntas fora dos dados recebem "não tenho essa informação", sem números
inventados. Cada resposta mostra a fonte do dado.

**Origem dos dados e caminho MCP:** estudei o caminho da aula com a **Pluggy**
(documentação do Open Finance brasileiro via MCP remoto `https://mcp.pluggy.ai/mcp`)
e a **Plaid Sandbox** (dados fictícios via `mcp-server-plaid`).
Na Plaid, o MCP criou um Item de teste no First Platypus Bank (`ins_109508`), e
consultei 14 contas e 48 transações fictícias (em USD), organizadas em tabelas
com três padrões de gasto (prints `plaid-tabelas-1.png` e `plaid-tabelas-2.png`).
No caminho, encontrei e corrigi uma incompatibilidade do `mcp-server-plaid` com
a versão nova da biblioteca `plaid-python` (documentada no repositório).
Pela Pluggy, a IA consultou a documentação via MCP e explicou o que é um Item,
com as fontes de `docs.pluggy.ai` (print `pluggy-item.png`).
Além de usar esses MCPs, o projeto **oferece um servidor MCP próprio**, com 8
ferramentas somente leitura (saldos, Pix, Pix × parcelado, gastos, categorias,
cartão). Assim, qualquer IA compatível responde com as mesmas regras do chat.

**Por que a Etapa 1:** a Plaid é só um laboratório e não representa o Open
Finance brasileiro, que em produção exige consentimento e segurança. Por isso
entreguei a **Etapa 1 bem explicada**: dados locais fictícios, aviso visível
("Dados fictícios de demonstração — nenhum dado bancário real é acessado"),
regras testadas automaticamente e o caminho da Etapa 2 (backend com as chaves
só no servidor e consentimento do cliente) documentado no README.

**Segurança:** nenhuma chave, token ou senha está no repositório.
Nenhuma delas aparece nos prints.
O app não faz login nem chama APIs externas.

App publicado: [AJUSTAR APÓS EXECUTAR: endereço do app]
