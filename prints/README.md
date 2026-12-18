# Prints de evidência

Esta pasta guarda as capturas de tela que comprovam o funcionamento do projeto.
**Nenhum print foi inventado.** Os prints do app (`app-conversa-*.png`) são
capturas reais do build de produção (`npm run build && npm run preview`), feitas
no Chrome. Os prints da Plaid (`plaid-tabelas-*.png`) mostram a consulta real à Plaid
Sandbox feita em 18/12/2026 com o MCP `plaid`. As tabelas
foram renderizadas a partir da resposta da API, sem chaves nem token. O print da Pluggy (`pluggy-item.png`) mostra a consulta real ao MCP
`https://mcp.pluggy.ai/mcp` (ferramentas `query` e `search_docs`), com as fontes
da documentação, renderizada a partir das respostas do servidor.

Antes de salvar, confira que **nenhuma chave, secret, access_token ou senha**
aparece na imagem (painéis da Plaid, arquivos de configuração, logs de
ferramentas etc.).

| Arquivo | O que mostrar | Etapa |
|---|---|---|
| `pluggy-item.png` | A IA explicando o que é um **Item**, com as fontes da documentação da Pluggy (MCP `https://mcp.pluggy.ai/mcp`). | [docs/mcp-setup.md](../docs/mcp-setup.md#1-pluggy--documentação-sem-chave) |
| `plaid-tabelas-1.png` | Tabela de contas e saldos retornada pela Plaid Sandbox. | [docs/mcp-setup.md](../docs/mcp-setup.md#2-plaid--sandbox-com-dados-fictícios) |
| `plaid-tabelas-2.png` | Cinco transações mais recentes e três padrões de gasto. | idem |
| `app-conversa-1.png` | App: aviso de dados fictícios + resposta "Vale mais Pix ou parcelado?". | [README](../README.md#7-como-rodar-localmente) |
| `app-conversa-2.png` | App: "Quanto gastei com alimentação?" (melhoria: gasto por categoria). | idem |
| `app-conversa-3.png` | App no celular (layout responsivo). | idem |
| `mcp-servidor-proprio.png` | Ferramentas do servidor MCP deste repositório chamadas por stdio, com as respostas reais (Pix × parcelado, categoria, fora do escopo). | [docs/mcp-setup.md](../docs/mcp-setup.md#3-servidor-mcp-deste-repositório) |
