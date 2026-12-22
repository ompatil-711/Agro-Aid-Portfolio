import { useRef, useState } from 'react';
import { Plus, ThumbsUp, X } from 'lucide-react';
import { PageHead, Notice } from '../components/ui';
import { CATEGORIES, EXAMPLES, loadForum, saveForum } from '../lib/forum';

export default function Forum() {
  const [forum, setForum] = useState(loadForum);
  const [saved, setSaved] = useState(true);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState({ title: '', body: '', category: CATEGORIES[0] });
  const dialog = useRef(null);

  const update = (change) => {
    const next = change(forum);
    setForum(next);
    setSaved(saveForum(next));
  };

  const posts = [...forum.posts.map((p) => ({ ...p, mine: true })), ...EXAMPLES]
    .map((p) => ({ ...p, answers: [...p.answers, ...(forum.answers[p.id] ?? []).map((a) => ({ ...a, mine: true }))] }));
  const q = query.trim().toLowerCase();
  const shown = posts.filter((p) => (category === 'All' || p.category === category)
    && (!q || [p.title, p.body, ...p.answers.map((a) => a.body)].some((t) => t.toLowerCase().includes(q))));

  const addPost = (e) => {
    e.preventDefault();
    const [title, body] = [draft.title.trim(), draft.body.trim()];
    if (!title || !body) return;
    update((f) => ({ ...f, posts: [{ id: Date.now(), title, body, category: draft.category, answers: [] }, ...f.posts] }));
    setDraft({ title: '', body: '', category: CATEGORIES[0] });
    setCategory('All');
    setQuery('');
    dialog.current.close();
  };
  const removePost = (post) => {
    if (!window.confirm(`Delete “${post.title}” and its answers? This cannot be undone.`)) return;
    update((f) => {
      const { [post.id]: _gone, ...answers } = f.answers;
      const { [post.id]: _vote, ...votes } = f.votes;
      return { ...f, answers, votes, posts: f.posts.filter((p) => p.id !== post.id) };
    });
  };
  const addAnswer = (e, id) => {
    e.preventDefault();
    const box = e.currentTarget.elements.answer;
    const body = box.value.trim();
    if (!body) return;
    update((f) => ({ ...f, answers: { ...f.answers, [id]: [...(f.answers[id] ?? []), { id: Date.now(), body }] } }));
    box.value = '';
  };
  const vote = (id) => update((f) => ({ ...f, votes: { ...f.votes, [id]: !f.votes[id] } }));

  return (
    <div className="wrap page">
      <PageHead title="Farm questions and answers">Read worked examples and write down your own. This demo has no server: what you add stays in this browser and nobody else sees it.</PageHead>
      {!saved && <Notice>This browser is blocking storage, so your questions will be gone when you close the page.</Notice>}
      <div className="forum-bar">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search questions" placeholder="Search questions" />
        <button type="button" className="btn btn-main" onClick={() => dialog.current.showModal()}><Plus size={18} aria-hidden="true" />Add a question</button>
      </div>
      <div className="examples" role="group" aria-label="Topic">
        {['All', ...CATEGORIES].map((c) => <button key={c} type="button" className="chip" aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>)}
      </div>

      <div className="threads">
        {shown.map((p) => (
          <details key={p.id} open={p === shown[0]}>
            <summary>
              <h2>{p.title}</h2>
              <span>{p.mine ? 'Yours' : 'Example'}, {p.category.toLowerCase()}, {p.answers.length} answer{p.answers.length === 1 ? '' : 's'}</span>
            </summary>
            <p>{p.body}</p>
            {p.answers.map((a) => <div key={a.id} className="answer"><p>{a.body}</p>{a.mine && <span>Added by you</span>}</div>)}
            <form onSubmit={(e) => addAnswer(e, p.id)}>
              <input name="answer" aria-label={`Answer to ${p.title}`} placeholder="Write an answer" maxLength={1000} />
              <button type="submit" className="btn btn-line">Add answer</button>
            </form>
            <div className="thread-actions">
              <button type="button" className="chip" aria-pressed={Boolean(forum.votes[p.id])} onClick={() => vote(p.id)}><ThumbsUp size={16} aria-hidden="true" />Helpful</button>
              {p.mine && <button type="button" className="chip" onClick={() => removePost(p)}>Delete question</button>}
            </div>
          </details>
        ))}
        {shown.length === 0 && <p className="empty">No questions match. Clear the search, pick another topic, or add your own question.</p>}
      </div>

      <dialog ref={dialog} aria-labelledby="ask-title" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <form onSubmit={addPost}>
          <header><h2 id="ask-title">Add a question</h2><button type="button" className="icon-btn" aria-label="Close" onClick={() => dialog.current.close()}><X size={20} /></button></header>
          <label>Question<input required maxLength={140} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
          <label>Topic<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Details<textarea required rows={5} maxLength={2000} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          <button type="submit" className="btn btn-main">Save question</button>
        </form>
      </dialog>
    </div>
  );
}
