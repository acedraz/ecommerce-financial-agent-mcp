# Especificação do Assistente Financeiro no Checkout

Esta especificação foi usada para construir o app deste repositório. Ela segue
o formato das páginas 25 a 28 do guia da aula, adaptado ao cenário do checkout
de e-commerce. Também pode ser colada no Lovable como um único pedido para
gerar uma versão equivalente.

---

## Objetivo e contexto

Crie uma aplicação web chamada **Assistente Financeiro no Checkout**: um chat,
ao lado do resumo da compra numa loja online, para o cliente consultar contas,
saldos e transações e decidir como pagar, em linguagem simples. É uma
demonstração educacional de IA, MCP e APIs financeiras. **Todos os dados são
fictícios e locais (Etapa 1).**

No estudo do desafio, a documentação da Pluggy foi consultada via MCP remoto,
e a Plaid Sandbox forneceu dados de teste via `mcp-server-plaid`. Esses MCPs
locais **não ficam conectados automaticamente** ao app web: a integração real
exige um backend próprio (Etapa 2).

## Identidade e experiência

- Idioma: português brasileiro. Estilo de banco digital simples e acolhedor:
  verde profundo, branco e cinza claro.
- Tela única e responsiva: **resumo da compra ao lado do chat** (acima do chat
  no celular), com o chat como elemento principal.
- **Aviso fixo no topo:** "Dados fictícios de demonstração — nenhum dado
  bancário real é acessado."
- Saudação: "Olá! Sou o assistente financeiro do checkout. […] Como posso
  ajudar na sua compra?"
- Botões de sugestão que enviam a pergunta: Qual é o meu saldo? · Consigo pagar
  o notebook no Pix? · Vale mais Pix ou parcelado? · Quais foram meus maiores
  gastos? · Quanto gastei com alimentação? · Como está meu cartão?
- Campo de texto com envio por Enter (Shift+Enter quebra a linha), mensagens
  vazias bloqueadas, botão "Nova conversa", histórico com distinção visual
  entre cliente e assistente e rolagem automática.
- Acessibilidade: labels, foco visível, contraste e navegação por teclado.

## Dados fictícios (usar exatamente estes)

- Conta corrente: R$ 4.820,35 · Poupança: R$ 12.300,00
- Cartão: limite R$ 8.000,00, fatura atual R$ 1.940,20, disponível R$ 6.059,80
- Saídas: Mercado Livre R$ 289,90 (compras); Supermercado R$ 642,15
  (alimentação); Streaming de vídeo R$ 39,90 (assinaturas); Farmácia
  R$ 128,40 (saúde); Posto de combustível R$ 250,00 (transporte); Restaurante
  R$ 186,00 (alimentação)
- Entrada: Salário R$ 9.500,00 (renda)
- Checkout: Notebook 14 polegadas R$ 3.499,00; Pix com 10% de desconto
  R$ 3.149,10; parcelado em 12x de R$ 330,66, total R$ 3.967,93 (última
  parcela de R$ 330,67)

## O que o chat responde

1. Saldo de cada conta e o total (R$ 17.120,35). O cartão não entra no total.
2. Se o Pix cabe na conta corrente: sobram R$ 1.671,25. **Não decide pelo
   cliente.**
3. Pix × parcelado: economia de R$ 818,83, saldo após o Pix e impacto no limite
   e na fatura se parcelar.
4. Três maiores saídas: Supermercado, Mercado Livre e Posto de combustível.
5. Gasto por categoria (melhoria): alimentação R$ 828,15, e também compras,
   assinaturas, saúde e transporte.
6. Cartão: fatura, limite total e limite disponível.

## Regras das respostas

- Usar só os dados disponíveis. Para o resto, responder: "Não tenho essa
  informação nos dados fictícios desta demonstração", **sem números**.
- Cada resposta mostra a fonte: "Fonte: dados fictícios locais (Etapa 1) — em
  produção, via MCP com consentimento do cliente."
- Valores em reais, formatados em pt-BR (`Intl.NumberFormat`).
- Saldo devedor não é dinheiro disponível. Na Plaid, valor positivo é saída.
- Nenhuma promessa de crédito, nenhuma recomendação de investimento e nenhum
  pedido de senha, token ou dado bancário real. Nenhuma operação de escrita
  (pagamento, transferência).
- Lógica de interpretação e cálculo em módulos puros e testáveis, separados da
  interface. Dados centralizados num único módulo, substituível pela
  integração.

## Etapa 2 (não implementada nesta entrega)

Backend com as chaves só no servidor (`PLAID_CLIENT_ID`, `PLAID_SECRET`,
`PLAID_ACCESS_TOKEN`), consultando `POST /accounts/get` e
`POST /transactions/get` em `https://sandbox.plaid.com`, tratando
`PRODUCT_NOT_READY` e erros com mensagens claras. A IA usa só operações de
leitura, o código calcula os totais e a resposta usa esses resultados. A
interface **não** deve indicar "Conectado" enquanto a integração não existir.

## Critérios de aceite

- [x] Chat como foco; desktop e celular utilizáveis
- [x] Envio por botão e por Enter; sugestões clicáveis; mensagens vazias bloqueadas
- [x] As 6 perguntas respondem com os números exatos acima, inclusive com variações de escrita
- [x] Pergunta fora do escopo responde sem inventar números
- [x] Aviso de dados fictícios visível no topo; fonte em cada resposta
- [x] Nova conversa e histórico funcionando
- [x] Nenhuma credencial no navegador; nenhuma chamada a API externa; nenhuma operação de escrita
