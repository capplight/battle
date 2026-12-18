"use client";

import { useEffect, useState } from "react";
import type { Battle } from "@/lib/battle";

const HISTORY_KEY = "rap-history";

function Copy({ label, text }: { label: string; text: string }) {
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const copy = async () => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.top = "0";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      t.setSelectionRange(0, text.length);
      ok = document.execCommand("copy");
      t.remove();
    }
    setDone(ok);
    setFailed(!ok);
    setTimeout(() => { setDone(false); setFailed(false); }, 1800);
  };
  return (
    <button className="btn small" onClick={copy}>
      {done ? "Скопировано ✓" : failed ? "Выделите вручную" : label}
    </button>
  );
}

export default function Page() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [battle, setBattle] = useState<Battle | null>(null);
  const [history, setHistory] = useState<Battle[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      setHistory(Array.isArray(saved) ? saved.filter((x) => x && x.title && x.lyrics) : []);
    } catch {}
  }, []);

  const write = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/battle", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ a, b, hint }),
      });
      if (r.status === 401) {
        location.href = "/login";
        return;
      }
      const d = await r.json().catch(() => ({ error: "Сервер не ответил, попробуйте ещё раз" }));
      if (d.battle) {
        setBattle(d.battle);
        const next = [d.battle, ...history].slice(0, 15);
        setHistory(next);
        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        } catch {}
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setError(d.refused || d.error || "Не получилось, попробуйте ещё раз");
    } catch {
      setError("Нет связи, попробуйте ещё раз");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap">
      <header className="head">
        <div className="mic">🎤</div>
        <h1 className="title">Рэп-баттл</h1>
        <p className="sub">ИИ пишет баттл, Suno превращает его в трек</p>
      </header>

      {battle ? (
        <section className="result">
          <h2 className="track">{battle.title}</h2>
          <p className="vs">
            {battle.a} <span>vs</span> {battle.b}
          </p>

          <div className="box">
            <div className="boxhead">
              <b>Style of Music</b>
              <Copy label="Копировать стиль" text={battle.style} />
            </div>
            <pre>{battle.style}</pre>
          </div>

          <div className="box">
            <div className="boxhead">
              <b>Lyrics</b>
              <Copy label="Копировать текст" text={battle.lyrics} />
            </div>
            <pre>{battle.lyrics}</pre>
          </div>

          <ol className="how">
            <li>Откройте suno.com → Create → включите Custom.</li>
            <li>Вставьте текст в Lyrics, стиль в Style of Music, название в Title.</li>
            <li>Нажмите Create. Suno сделает два варианта, выберите лучший.</li>
          </ol>

          <div className="row">
            <button className="btn" onClick={write} disabled={busy}>
              {busy ? "Пишу, 1–2 минуты…" : "Другой вариант"}
            </button>
            <button className="btn ghost" onClick={() => setBattle(null)} disabled={busy}>
              Новый баттл
            </button>
          </div>
          {error && <div className="err">{error}</div>}
        </section>
      ) : (
        <section className="form">
          <input placeholder="Первый соперник, например Алматы" value={a} maxLength={60} onChange={(e) => setA(e.target.value)} />
          <div className="vsbig">VS</div>
          <input placeholder="Второй соперник, например Астана" value={b} maxLength={60} onChange={(e) => setB(e.target.value)} />
          <textarea
            placeholder="О чём подколы (необязательно): пробки, ветер, цены…"
            value={hint}
            maxLength={300}
            onChange={(e) => setHint(e.target.value)}
          />
          {error && <div className="err">{error}</div>}
          <button className="btn big" onClick={write} disabled={busy || !a.trim() || !b.trim()}>
            {busy ? "Пишу баттл, это 1–2 минуты…" : "Написать баттл"}
          </button>
        </section>
      )}

      {history.length > 0 && (
        <section className="history">
          <h3>Прошлые баттлы</h3>
          {history.map((h, i) => (
            <button
              key={i}
              className="hist"
              onClick={() => {
                setBattle(h);
                setA(h.a);
                setB(h.b);
                setHint(h.hint ?? "");
                setError("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <b>{h.title}</b>
              <span>
                {h.a} vs {h.b}
              </span>
            </button>
          ))}
        </section>
      )}
    </main>
  );
}
