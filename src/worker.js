// Servidor do Pago Pra Ver na Cloudflare.
// - Serve o site (pasta public/) e responde às rotas /api/*.
// - Guarda os aparelhos que ativaram notificações (Durable Object com SQLite).
// - A cada 10 minutos lê a agenda do próprio site, vê o que mudou e envia avisos (Web Push).
//
// As notificações vão sem conteúdo: o celular acorda e busca as mensagens em /api/inbox.
// Assim não é preciso criptografar o texto, e as chaves VAPID são geradas e guardadas
// pelo próprio servidor (não há segredo para configurar).

import { DurableObject } from "cloudflare:workers";

const CONTACT = "mailto:contato@pagopravershows.com.br";
const MAX_PUSH_PER_RUN = 40; // limite de subrequisições do plano grátis da Cloudflare

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const norm = t => String(t || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = s => new TextEncoder().encode(s);
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const fmtDate = d => { const [, m, dd] = d.split("-").map(Number); return `${dd} ${MES[m - 1]}`; };

async function readAgenda(env) {
  const r = await env.ASSETS.fetch(new Request("https://assets.local/index.html"));
  const t = await r.text();
  const i = t.indexOf("const DATA = "), j = t.indexOf(";\nconst NOW", i);
  if (i < 0 || j < 0) throw new Error("agenda não encontrada");
  return JSON.parse(t.slice(i + 13, j));
}

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS subs (
      id TEXT PRIMARY KEY, endpoint TEXT UNIQUE, follows TEXT, prefs TEXT, plan TEXT, watch TEXT,
      created INTEGER, updated INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS outbox (
      n INTEGER PRIMARY KEY AUTOINCREMENT, sub TEXT, title TEXT, body TEXT, url TEXT,
      created INTEGER, pushed INTEGER DEFAULT 0, fetched INTEGER DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)`);
  }

  get(k) { const r = this.sql.exec("SELECT v FROM kv WHERE k = ?", k).toArray(); return r.length ? JSON.parse(r[0].v) : null; }
  put(k, v) { this.sql.exec("INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", k, JSON.stringify(v)); }

  // ---------- Chaves VAPID (geradas uma vez e guardadas aqui) ----------
  async vapid() {
    let v = this.get("vapid");
    if (!v) {
      const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      v = { pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey) };
      this.put("vapid", v);
    }
    return v;
  }
  async publicKey() { return (await this.vapid()).pub; }

  async jwtFor(aud) {
    this.jwtCache = this.jwtCache || {};
    const c = this.jwtCache[aud];
    if (c && c.exp - 600 > Date.now() / 1000) return c.t;
    const v = await this.vapid();
    const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
    const unsigned = b64u(enc(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64u(enc(JSON.stringify({ aud, exp, sub: CONTACT })));
    const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc(unsigned));
    const t = unsigned + "." + b64u(sig);
    this.jwtCache[aud] = { t, exp };
    return t;
  }

  async sendPush(sub) {
    const v = await this.vapid();
    const aud = new URL(sub.endpoint).origin;
    const jwt = await this.jwtFor(aud);
    const r = await fetch(sub.endpoint, {
      method: "POST",
      headers: { TTL: "86400", Urgency: "high", Authorization: `vapid t=${jwt}, k=${v.pub}`, "Content-Length": "0" }
    });
    if (r.status === 404 || r.status === 410) { this.removeSub(sub.id); return "gone"; }
    return r.ok ? "ok" : "fail:" + r.status;
  }

  // ---------- Aparelhos ----------
  subscribe(body) {
    const s = body && body.sub;
    if (!s || typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000) throw new Error("inscrição inválida");
    const now = Date.now();
    const ex = this.sql.exec("SELECT id FROM subs WHERE endpoint = ?", s.endpoint).toArray();
    const id = ex.length ? ex[0].id : crypto.randomUUID();
    this.sql.exec(`INSERT INTO subs (id, endpoint, follows, prefs, plan, watch, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET endpoint = excluded.endpoint, updated = excluded.updated`,
      id, s.endpoint, "[]", "{}", "Grátis", "[]", now, now);
    this.update({ id, ...body });
    return { id };
  }
  update(b) {
    if (!b || typeof b.id !== "string") throw new Error("id ausente");
    const clip = (a, n) => Array.isArray(a) ? a.slice(0, n).map(x => String(x).slice(0, 80)) : [];
    const prefs = b.prefs && typeof b.prefs === "object" ? b.prefs : {};
    const plan = b.plan === "Fã" ? "Fã" : "Grátis";
    let follows = clip(b.follows, 200);
    if (plan === "Grátis") follows = follows.slice(0, 3);
    const r = this.sql.exec("UPDATE subs SET follows = ?, prefs = ?, plan = ?, watch = ?, updated = ? WHERE id = ?",
      JSON.stringify(follows), JSON.stringify({ anuncio: !!prefs.anuncio, prevenda: !!prefs.prevenda, boato: !!prefs.boato, extra: !!prefs.extra }),
      plan, JSON.stringify(clip(b.watch, 200)), Date.now(), b.id);
    return { ok: r.rowsWritten > 0 };
  }
  removeSub(id) { this.sql.exec("DELETE FROM subs WHERE id = ?", id); this.sql.exec("DELETE FROM outbox WHERE sub = ?", id); return { ok: true }; }
  subsAll() {
    return this.sql.exec("SELECT * FROM subs").toArray().map(r => ({ ...r, follows: JSON.parse(r.follows || "[]"), prefs: JSON.parse(r.prefs || "{}"), watch: JSON.parse(r.watch || "[]") }));
  }

  // ---------- Mensagens ----------
  queue(sub, title, body, url) { this.sql.exec("INSERT INTO outbox (sub, title, body, url, created) VALUES (?, ?, ?, ?, ?)", sub, title, body, url || "/", Date.now()); }
  inboxByEndpoint(ep) {
    const r = this.sql.exec("SELECT id FROM subs WHERE endpoint = ?", ep).toArray();
    return r.length ? this.inbox(r[0].id) : { items: [] };
  }
  inbox(id) {
    const rows = this.sql.exec("SELECT n, title, body, url FROM outbox WHERE sub = ? AND pushed = 1 AND fetched = 0 ORDER BY n", id).toArray();
    if (rows.length) this.sql.exec("UPDATE outbox SET fetched = 1 WHERE sub = ? AND pushed = 1 AND fetched = 0", id);
    return { items: rows.map(r => ({ title: r.title, body: r.body, url: r.url })) };
  }
  async drain() {
    const pend = this.sql.exec("SELECT DISTINCT sub FROM outbox WHERE pushed = 0 LIMIT ?", MAX_PUSH_PER_RUN).toArray();
    const out = [];
    for (const p of pend) {
      const s = this.sql.exec("SELECT id, endpoint FROM subs WHERE id = ?", p.sub).toArray()[0];
      if (!s) { this.sql.exec("DELETE FROM outbox WHERE sub = ?", p.sub); continue; }
      this.sql.exec("UPDATE outbox SET pushed = 1 WHERE sub = ? AND pushed = 0", p.sub);
      try { out.push(await this.sendPush(s)); } catch (e) { out.push("erro"); }
    }
    // limpeza: mensagens com mais de 7 dias
    this.sql.exec("DELETE FROM outbox WHERE created < ?", Date.now() - 7 * 864e5);
    return out;
  }
  async test(id) {
    const s = this.sql.exec("SELECT id, endpoint FROM subs WHERE id = ?", id).toArray()[0];
    if (!s) throw new Error("aparelho não encontrado");
    this.queue(id, "Pago Pra Ver", "Notificações ativadas! Você vai ser avisado quando seus artistas anunciarem shows.", "/#perfil");
    this.sql.exec("UPDATE outbox SET pushed = 1 WHERE sub = ? AND pushed = 0", id);
    return { result: await this.sendPush(s) };
  }

  // ---------- Verificação periódica da agenda ----------
  async cron(data, nowMs) {
    const now = nowMs || Date.now();
    const brt = new Date(now - 3 * 3600e3), today = brt.toISOString().slice(0, 10);
    const conf = data.filter(x => x.st === "confirmado" && x.d && x.d >= today);
    const key = x => norm(x.a) + "|" + x.d + "|" + norm(x.c);
    const rumors = data.filter(x => x.st === "boato");
    const rkey = x => norm(x.a) + "|" + norm(x.c);
    const prev = this.get("snap");
    const snap = { keys: conf.map(key), artists: [...new Set(data.filter(x => x.st === "confirmado").map(x => norm(x.a)))], temps: Object.fromEntries(rumors.map(r => [rkey(r), r.t || ""])) };
    const sent = this.get("sent") || {};
    const subs = this.subsAll();
    const follows = s => new Set(s.follows.map(norm));
    let queued = 0;

    if (prev) {
      // 1) shows novos: anúncio (primeira vez do artista) ou data extra (artista que já tinha show)
      const prevKeys = new Set(prev.keys), prevArtists = new Set(prev.artists);
      const fresh = conf.filter(x => !prevKeys.has(key(x)));
      const byArtist = {};
      fresh.forEach(x => (byArtist[norm(x.a)] = byArtist[norm(x.a)] || []).push(x));
      for (const [a, list] of Object.entries(byArtist)) {
        const extra = prevArtists.has(a);
        const name = list[0].a;
        const where = list.slice(0, 3).map(x => `${fmtDate(x.d)} em ${x.c}`).join(", ") + (list.length > 3 ? ` e mais ${list.length - 3}` : "");
        for (const s of subs) {
          if (!follows(s).has(a)) continue;
          if (!extra && s.prefs.anuncio) { this.queue(s.id, `${name} vem ao Brasil`, `Show confirmado: ${where}.`, "/#agenda"); queued++; }
          if (extra && s.plan === "Fã" && s.prefs.extra) { this.queue(s.id, `Data extra: ${name}`, `Nova data: ${where}.`, "/#agenda"); queued++; }
        }
      }
      // 2) boato que esquentou
      for (const r of rumors) {
        if (r.t !== "quente" || (prev.temps || {})[rkey(r)] === "quente") continue;
        for (const s of subs) {
          if (s.plan !== "Fã" || !s.prefs.boato) continue;
          if (!follows(s).has(norm(r.a)) && !s.watch.includes(String(r.id))) continue;
          this.queue(s.id, `Boato esquentou: ${r.a}`, r.e || r.dl || "Ficou mais provável que venha ao Brasil.", "/#boatos"); queued++;
        }
      }
    }

    // 3) lembretes de pré-venda: na véspera (até 24 h antes) e 1 hora antes
    for (const x of conf) {
      if (!x.ns) continue;
      const t = Date.parse(x.ns + ":00-03:00"); if (!isFinite(t)) continue;
      const left = t - now;
      const stage = left > 0 && left <= 75 * 60e3 ? "1h" : left > 75 * 60e3 && left <= 24 * 3600e3 ? "24h" : null;
      if (!stage) continue;
      const sk = `pv:${norm(x.a)}|${x.ns}|${stage}`;
      if (sent[sk]) continue;
      sent[sk] = now;
      const hora = x.ns.slice(11, 16), dia = fmtDate(x.ns.slice(0, 10));
      for (const s of subs) {
        if (s.plan !== "Fã" || !s.prefs.prevenda || !follows(s).has(norm(x.a))) continue;
        const title = stage === "1h" ? `Em 1 hora: ${x.nl || "venda"} de ${x.a}` : `Amanhã: ${x.nl || "venda"} de ${x.a}`;
        this.queue(s.id, title, `${dia} às ${hora}${x.tp ? " na " + x.tp : ""}. Deixe a conta da bilheteria pronta.`, "/#inicio"); queued++;
      }
    }

    for (const k of Object.keys(sent)) if (now - sent[k] > 40 * 864e5) delete sent[k];
    this.put("sent", sent);
    this.put("snap", snap);
    const pushed = await this.drain();
    return { first: !prev, queued, pushed: pushed.length, subs: subs.length };
  }
}

const store = env => env.STORE.get(env.STORE.idFromName("main"));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    const st = store(env);
    try {
      if (url.pathname === "/api/vapid") return json({ key: await st.publicKey() });
      if (url.pathname === "/api/inbox") {
        const ep = url.searchParams.get("endpoint");
        return json(ep ? await st.inboxByEndpoint(ep) : await st.inbox(url.searchParams.get("id") || ""));
      }
      if (request.method !== "POST") return json({ error: "método não permitido" }, 405);
      const body = await request.json().catch(() => ({}));
      if (url.pathname === "/api/subscribe") return json(await st.subscribe(body));
      if (url.pathname === "/api/update") return json(await st.update(body));
      if (url.pathname === "/api/unsubscribe") return json(await st.removeSub(String(body.id || "")));
      if (url.pathname === "/api/test") return json(await st.test(String(body.id || "")));
      return json({ error: "não encontrado" }, 404);
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 400);
    }
  },
  async scheduled(event, env, ctx) {
    const data = await readAgenda(env);
    const r = await store(env).cron(data, event.scheduledTime);
    console.log("cron", JSON.stringify(r));
  }
};
