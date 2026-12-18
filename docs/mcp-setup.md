# Configuração dos servidores MCP

Este guia cobre os três servidores MCP do projeto:

1. **Pluggy** (remoto, documentação do Open Finance brasileiro, sem chave);
2. **Plaid** (local, Sandbox com dados fictícios, com chaves de teste);
3. **Servidor MCP deste repositório** (local, regras do assistente do checkout, sem chave).

> **Segurança:** nenhuma chave real aparece neste repositório. Os valores
> `SEU_CLIENT_ID_DE_SANDBOX` e `SEU_SECRET_DE_SANDBOX` abaixo são **apenas
> marcadores**. Chaves ficam somente nas variáveis de ambiente da sua
> ferramenta de IA, nunca no código, em commits, em prompts ou em prints.

Os menus variam entre ferramentas (Codex, Claude, Cursor…) e versões. O guia
da aula foi feito no Codex num Mac; no Windows/Linux, caminhos e atalhos mudam.

---

## 1. Pluggy — documentação, sem chave

1. Nas configurações de MCP da sua ferramenta de IA, adicione um servidor:
   - **Nome:** `pluggy`
   - **Tipo:** **Streamable HTTP** (HTTP com streaming) — *não* STDIO
   - **URL:** `https://mcp.pluggy.ai/mcp`
   - Autenticação, token e cabeçalhos: **em branco**
2. Salve, reinicie a ferramenta e abra uma **conversa nova**. Confira com
   `/mcp` que o servidor `pluggy` aparece com ferramentas carregadas.
3. Peça, por exemplo:
   > Use o MCP da Pluggy, consultando apenas a documentação, para explicar
   > como se eu não fosse técnico o que é um **Item** e a diferença entre Item,
   > conta e transação. Mostre os links das fontes usadas.
4. Print esperado: `prints/pluggy-item.png` *(a salvar pelo autor)*.

Dica: se o servidor aparecer habilitado mas sem ferramentas, encerre a
ferramenta por completo, reabra e inicie outra conversa. Ao filtrar endpoints,
o grupo se chama `Transaction` (singular).

---

## 2. Plaid — Sandbox com dados fictícios

> A Plaid é **só um laboratório**: ela não representa o Open Finance
> brasileiro, que em produção exige consentimento do cliente e segurança.

1. **Chaves de teste.** Em [dashboard.plaid.com](https://dashboard.plaid.com/),
   abra **Developers → Keys** e copie o **Client ID** e o **secret de Sandbox**.
   Eles nunca entram no código nem no repositório.
2. **Instale o `uv`** (que fornece o `uvx`):

   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```

   Reabra o terminal e descubra o caminho absoluto do `uvx`:

   ```bash
   command -v uvx
   ```

   (no Windows, `where uvx`; com Homebrew, `brew install uv` também funciona).
3. **Adicione o servidor** `mcp-server-plaid`:
   - **Nome:** `plaid`
   - **Tipo:** **STDIO**
   - **Comando:** o caminho do `uvx` (ex.: `/home/SEU_USUARIO/.local/bin/uvx`)
   - **Argumentos:** `--with` · `plaid-python==47.0.0` · `mcp-server-plaid`
     (veja o aviso abaixo sobre a versão)
   - **Variáveis de ambiente:** `PLAID_CLIENT_ID` e `PLAID_SECRET`

   Exemplo de `config.toml` do Codex (**valores fictícios**):

   ```toml
   [mcp_servers.plaid]
   command = "/home/SEU_USUARIO/.local/bin/uvx"
   args = ["--with", "plaid-python==47.0.0", "mcp-server-plaid"]
   startup_timeout_sec = 60

   [mcp_servers.plaid.env]
   PLAID_CLIENT_ID = "SEU_CLIENT_ID_DE_SANDBOX"
   PLAID_SECRET = "SEU_SECRET_DE_SANDBOX"
   ```

   Equivalente em JSON (Claude Desktop, Cursor e outros — **valores fictícios**):

   ```json
   {
     "mcpServers": {
       "plaid": {
         "command": "/home/SEU_USUARIO/.local/bin/uvx",
         "args": ["--with", "plaid-python==47.0.0", "mcp-server-plaid"],
         "env": {
           "PLAID_CLIENT_ID": "SEU_CLIENT_ID_DE_SANDBOX",
           "PLAID_SECRET": "SEU_SECRET_DE_SANDBOX"
         }
       }
     }
   }
   ```

   No Claude Code, sem deixar as chaves no histórico do shell (`--scope user`
   grava em `~/.claude.json`, fora do repositório; **não** use `--scope project`):

   ```bash
   read -rsp "Client ID: " PCID; echo; read -rsp "Sandbox secret: " PSEC; echo; claude mcp add plaid --scope user -e PLAID_CLIENT_ID="$PCID" -e PLAID_SECRET="$PSEC" -- "$(command -v uvx)" --with plaid-python==47.0.0 mcp-server-plaid; unset PCID PSEC
   ```

   > **Erro encontrado e corrigido:** o `mcp-server-plaid` 0.1.1 não fixa a
   > versão da biblioteca `plaid-python`. Com a versão 48 (atual em dez/2026),
   > o servidor fecha ao iniciar com `ModuleNotFoundError: No module named
   > 'plaid.api'`, e o cliente mostra `Failed to connect — CONNECTION_CLOSED`.
   > A correção é fixar `--with plaid-python==47.0.0` nos argumentos do `uvx`.
   > Para diagnosticar, rode o servidor no terminal:
   > `uvx mcp-server-plaid --help` (erro) × `uvx --with plaid-python==47.0.0 mcp-server-plaid --help` (ok).

   Prefira variáveis de ambiente a passar as chaves em `args`: argumentos de
   linha de comando aparecem em listagens de processos. Restrinja o arquivo de
   configuração ao seu usuário (`chmod 600 ~/.codex/config.toml`).
4. **Consulte o banco fictício.** Reinicie, confira `/mcp` e peça:
   - criar um **Item de teste** no Sandbox com o produto `transactions`
     (ex.: First Platypus Bank, `ins_109508`), sem exibir Client ID, secret
     nem `access_token`;
   - ler **contas, saldos e transações** (`/accounts/get` e
     `/transactions/get`, percorrendo todas as páginas);
   - montar **tabelas** de contas e das cinco transações mais recentes, e
     explicar **três padrões de gasto** deixando claro que os dados são fictícios.

   Atenção: na Plaid, **valor positivo significa saída de dinheiro** e
   negativo significa entrada. Em cartões e empréstimos, o saldo é **dívida**,
   não dinheiro disponível.
5. Prints esperados: `prints/plaid-tabelas-1.png`, `prints/plaid-tabelas-2.png`
   *(a salvar pelo autor, conferindo que nenhuma chave aparece)*.

Erros comuns: `CONNECTION_CLOSED` (veja a correção de versão acima); `command not found: uv` (instale e reabra o terminal); servidor
sem ferramentas (reinicie a ferramenta); `PRODUCT_NOT_READY` (aguarde e tente
de novo, até três vezes); erro de rede (verifique a permissão de rede da
ferramenta).

---

## 3. Servidor MCP deste repositório

Além de consumir MCPs de terceiros, o projeto **oferece o próprio servidor
MCP** (`src/mcp/server.ts`). Ele expõe as mesmas regras do chat web para
qualquer IA compatível, com dados fictícios, **somente leitura** e **sem
chaves**.

| Ferramenta | O que responde |
|---|---|
| `consultar_saldos` | Saldo da corrente, da poupança e o total |
| `resumo_checkout` | Produto, preço, Pix e parcelamento |
| `verificar_pix` | Se o saldo da corrente cobre o Pix e quanto sobra |
| `comparar_pix_parcelado` | Economia do Pix e impacto no saldo e no cartão |
| `maiores_gastos` | Maiores saídas (parâmetro `quantidade`, padrão 3) |
| `gasto_por_categoria` | Soma por categoria (parâmetro opcional `categoria`) |
| `situacao_cartao` | Fatura, limite total e disponível |
| `perguntar_assistente` | Pergunta livre, com as mesmas regras do chat |

Também expõe o recurso `financeiro://dados-ficticios` (snapshot dos dados) e o
prompt `assistente_checkout` (instruções de comportamento).

### Como conectar

Instale as dependências e gere o build:

```bash
npm install
```

```bash
npm run build:mcp
```

Configure na ferramenta de IA um servidor **STDIO** (troque o caminho pelo
caminho absoluto do seu clone):

```json
{
  "mcpServers": {
    "financeiro-checkout": {
      "command": "node",
      "args": ["/CAMINHO/ABSOLUTO/ecommerce-financial-agent-mcp/dist-mcp/mcp/server.js"]
    }
  }
}
```

No Codex (`config.toml`):

```toml
[mcp_servers.financeiro-checkout]
command = "node"
args = ["/CAMINHO/ABSOLUTO/ecommerce-financial-agent-mcp/dist-mcp/mcp/server.js"]
```

No Claude Code:

```bash
claude mcp add financeiro-checkout -- node /CAMINHO/ABSOLUTO/ecommerce-financial-agent-mcp/dist-mcp/mcp/server.js
```

Para testar sem uma IA, use o MCP Inspector:

```bash
npm run mcp:inspect
```

Pergunta de teste para a IA:

> Usando o MCP financeiro-checkout, vale mais a pena pagar o notebook no Pix ou
> parcelado? Mostre os números e a fonte, sem decidir por mim.

Print opcional: `prints/mcp-servidor-proprio.png`.
