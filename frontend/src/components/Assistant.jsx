import { useEffect, useRef, useState } from 'react';
import { Send, Square, Volume2, X } from 'lucide-react';
import { Link } from '../lib/router';
import { ask } from '../lib/assistant';

const STARTERS = ['Why are my wheat leaves yellow?', 'How do I stop fall armyworm?', 'Fertiliser dose for rice', 'When should I irrigate?'];
const GREETING = { id: 0, from: 'bot', text: 'Namaste! Ask me about pests, fertiliser, irrigation, seed or your soil test.' };
const canSpeak = 'speechSynthesis' in window;

export default function Assistant({ open, onClose }) {
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const box = useRef(null);
  const list = useRef(null);
  const nextId = useRef(1);

  useEffect(() => {
    if (!open) return undefined;
    const cameFrom = document.activeElement;
    box.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (canSpeak) window.speechSynthesis.cancel();
      cameFrom?.focus?.();
    };
    // onClose is a new function each render; only opening and closing matter here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, busy, open]);

  if (!open) return null;

  const send = async (text) => {
    const question = text.trim();
    if (!question || busy) return;
    const history = messages.slice(1).map(({ from, text: t }) => ({ from, text: t })).slice(-8);
    setMessages((m) => [...m, { id: nextId.current++, from: 'you', text: question }]);
    setInput('');
    setBusy(true);
    const reply = await ask(question, history);
    setMessages((m) => [...m, { id: nextId.current++, from: 'bot', ...reply }]);
    setBusy(false);
  };

  const speak = (message) => {
    window.speechSynthesis.cancel();
    if (speaking === message.id) { setSpeaking(null); return; }
    const words = new SpeechSynthesisUtterance(message.text.replaceAll('•', ''));
    words.lang = /[\u0900-\u097F]/.test(message.text) ? 'hi-IN' : 'en-IN';
    const done = () => setSpeaking((id) => (id === message.id ? null : id));
    words.onend = done;
    words.onerror = done;
    setSpeaking(message.id);
    window.speechSynthesis.speak(words);
  };

  return (
    <section className="chat" role="dialog" aria-label="AgroBot">
      <header>
        <h2>AgroBot</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close AgroBot"><X size={20} /></button>
      </header>
      <div className="chat-list" ref={list} role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.from}`}>
            <p>{m.text}</p>
            {m.link && <Link to={m.link[0]} onClick={onClose}>{m.link[1]}</Link>}
            {m.source && (
              <div className="msg-foot">
                <span>{m.source}</span>
                {canSpeak && (
                  <button type="button" onClick={() => speak(m)}>
                    {speaking === m.id ? <Square size={14} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                    {speaking === m.id ? 'Stop' : 'Listen'}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="msg bot"><p>Looking that up…</p></div>}
        {messages.length === 1 && (
          <div className="starters">
            {STARTERS.map((s) => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}
          </div>
        )}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input ref={box} value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} aria-label="Your question" placeholder="Ask about your crop" />
        <button type="submit" className="btn btn-main" disabled={!input.trim() || busy} aria-label="Send question"><Send size={18} /></button>
      </form>
    </section>
  );
}
