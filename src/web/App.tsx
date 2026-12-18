import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { DEMO_DISCLAIMER, checkoutProduct } from '../data/mockBank.ts';
import { installmentTotal, installmentValue } from '../agent/calculations.ts';
import { formatBRL } from '../agent/format.ts';
import { SUGGESTED_QUESTIONS, respond } from '../agent/respond.ts';

interface Message {
  id: number;
  role: 'customer' | 'assistant';
  text: string;
  source?: string;
}

const GREETING: Message = {
  id: 0,
  role: 'assistant',
  text:
    'Olá! Sou o assistente financeiro do checkout. Posso mostrar seus saldos, comparar Pix e parcelado, ' +
    'listar seus maiores gastos e somar gastos por categoria. Como posso ajudar na sua compra?',
};

export function App() {
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    const reply = respond(q);
    setMessages((prev) => [
      ...prev,
      { id: nextId.current++, role: 'customer', text: q },
      { id: nextId.current++, role: 'assistant', text: reply.text, source: reply.source },
    ]);
    setDraft('');
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(draft);
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      ask(draft);
    }
  }

  function newConversation() {
    setMessages([GREETING]);
    setDraft('');
    inputRef.current?.focus();
  }

  const p = checkoutProduct;

  return (
    <>
      <p className="disclaimer" role="note">
        <strong>Aviso:</strong> {DEMO_DISCLAIMER}
      </p>
      <div className="page">

      <header className="header">
        <div className="brand" aria-hidden="true">R$</div>
        <div>
          <h1>Assistente Financeiro no Checkout</h1>
          <p className="subtitle">Seu banco na hora de decidir como pagar — modo demonstração, sem conexão com banco real.</p>
        </div>
      </header>

      <main className="layout">
        <aside className="checkout" aria-labelledby="checkout-title">
          <h2 id="checkout-title">Resumo da compra</h2>
          <p className="product">{p.name}</p>
          <dl className="prices">
            <div>
              <dt>Preço</dt>
              <dd>{formatBRL(p.price)}</dd>
            </div>
            <div className="highlight">
              <dt>No Pix ({p.pixDiscountPercent}% off)</dt>
              <dd>{formatBRL(p.pixPrice)}</dd>
            </div>
            <div>
              <dt>Parcelado</dt>
              <dd>
                {p.installmentPlan.count}x de {formatBRL(installmentValue(p))}
                <span className="muted"> total {formatBRL(installmentTotal(p))}</span>
              </dd>
            </div>
          </dl>
          <p className="muted small">Loja fictícia. Nenhum pagamento é realizado nesta página.</p>
        </aside>

        <section className="chat" aria-labelledby="chat-title">
          <div className="chat-header">
            <h2 id="chat-title">Converse com o assistente</h2>
            <button type="button" className="link-button" onClick={newConversation}>
              Nova conversa
            </button>
          </div>

          <ol ref={listRef} className="messages" aria-live="polite" aria-label="Histórico da conversa">
            {messages.map((m) => (
              <li key={m.id} className={`message ${m.role}`}>
                <span className="sr-only">{m.role === 'customer' ? 'Você disse:' : 'Assistente respondeu:'}</span>
                <p className="bubble">{m.text}</p>
                {m.source && <p className="source">{m.source}</p>}
              </li>
            ))}
          </ol>

          <div className="suggestions" role="group" aria-label="Perguntas sugeridas">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button key={q} type="button" className="chip" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>

          <form className="composer" onSubmit={onSubmit}>
            <label htmlFor="question" className="sr-only">
              Sua pergunta
            </label>
            <textarea
              id="question"
              ref={inputRef}
              rows={1}
              value={draft}
              placeholder="Pergunte sobre saldo, Pix, parcelado, gastos ou cartão…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              maxLength={500}
            />
            <button type="submit" className="send" disabled={!draft.trim()}>
              Enviar
            </button>
          </form>
          <p className="hint muted small">Enter envia · Shift+Enter quebra linha</p>
        </section>
      </main>
      </div>
    </>
  );
}
