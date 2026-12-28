import { handlePages } from "./pages.js";
// Servidor do Pago Pra Ver na Cloudflare.
// - Serve o site (pasta public/) e responde às rotas /api/*.
// - Guarda os aparelhos que ativaram notificações (Durable Object com SQLite).
// - Assinaturas do plano Fã pelo Mercado Pago (o token fica num segredo da Cloudflare: MP_ACCESS_TOKEN).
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
const FEST_RE = /fest|festival|lollapalooza|bangers|open air|the town|rock in rio|primavera|knotfest|monsters of rock|levitation|balaclava|porão do rock|goiânia noise|abril pro rock|we are one|i wanna be/i;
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
    this.sql.exec(`CREATE TABLE IF NOT EXISTS accounts (
      uid TEXT PRIMARY KEY, code TEXT, email TEXT, bill TEXT, mp_id TEXT, status TEXT,
      until INTEGER DEFAULT 0, next TEXT, created INTEGER, checked INTEGER DEFAULT 0)`);
    try { this.sql.exec("ALTER TABLE subs ADD COLUMN uid TEXT"); } catch (e) {}
    try { this.sql.exec("ALTER TABLE subs ADD COLUMN saved TEXT"); } catch (e) {}
    for (const c of ["venues", "fests", "going"]) { try { this.sql.exec(`ALTER TABLE subs ADD COLUMN ${c} TEXT`); } catch (e) {} }
    this.sql.exec(`CREATE TABLE IF NOT EXISTS going (show TEXT, did TEXT, created INTEGER, PRIMARY KEY (show, did))`);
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


  stats() {
    const now = Date.now(), d30 = now - 30*864e5, d7 = now - 7*864e5;
    const one = q => this.sql.exec(q).toArray()[0].n;
    const subs = this.sql.exec("SELECT follows, watch, going, plan, created, updated FROM subs").toArray();
    const parse = t => { try { return JSON.parse(t || "[]").length; } catch (e) { return 0; } };
    return {
      aparelhos: subs.length,
      ativos7d: subs.filter(x => x.updated > d7).length,
      ativos30d: subs.filter(x => x.updated > d30).length,
      novos7d: subs.filter(x => x.created > d7).length,
      artistasSeguidos: subs.reduce((a,x)=>a+parse(x.follows),0),
      mediaArtistas: subs.length ? +(subs.reduce((a,x)=>a+parse(x.follows),0)/subs.length).toFixed(1) : 0,
      listasEspera: subs.reduce((a,x)=>a+parse(x.watch),0),
      euVou: one("SELECT COUNT(*) n FROM going"),
      contas: one("SELECT COUNT(*) n FROM accounts"),
      assinantesFa: one("SELECT COUNT(*) n FROM accounts WHERE status = 'authorized'"),
      cortesias: one("SELECT COUNT(*) n FROM accounts WHERE status = 'cortesia'"),
      avisosEnviados: one("SELECT COUNT(*) n FROM outbox WHERE pushed = 1"),
      geradoEm: new Date(now).toISOString()
    };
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
    // o plano vem da assinatura guardada aqui no servidor, nunca do que o app diz
    const uid = typeof b.uid === "string" ? b.uid.slice(0, 64) : null;
    const plan = this.planOf(uid);
    let follows = clip(b.follows, 200);
    if (plan === "Grátis") follows = follows.slice(0, 3);
    const r = this.sql.exec("UPDATE subs SET follows = ?, prefs = ?, plan = ?, watch = ?, saved = ?, venues = ?, fests = ?, going = ?, uid = ?, updated = ? WHERE id = ?",
      JSON.stringify(follows), JSON.stringify({ anuncio: !!prefs.anuncio, prevenda: !!prefs.prevenda, boato: !!prefs.boato, extra: !!prefs.extra }),
      plan, JSON.stringify(clip(b.watch, 200)), JSON.stringify(clip(b.saved, 300)), JSON.stringify(clip(b.venues, 50)), JSON.stringify(clip(b.fests, 50)), JSON.stringify(clip(b.going, 300)), uid, Date.now(), b.id);
    return { ok: r.rowsWritten > 0 };
  }
  removeSub(id) { this.sql.exec("DELETE FROM subs WHERE id = ?", id); this.sql.exec("DELETE FROM outbox WHERE sub = ?", id); return { ok: true }; }
  subsAll() {
    return this.sql.exec("SELECT * FROM subs").toArray().map(r => ({ ...r, plan: this.planOf(r.uid), follows: JSON.parse(r.follows || "[]"), prefs: JSON.parse(r.prefs || "{}"), watch: JSON.parse(r.watch || "[]"), saved: JSON.parse(r.saved || "[]"), venues: JSON.parse(r.venues || "[]"), fests: JSON.parse(r.fests || "[]"), going: JSON.parse(r.going || "[]") }));
  }

  // ---------- "Eu vou" (contador público, sem dado pessoal: só um id aleatório do aparelho) ----------
  setGoing(b) {
    const did = String(b.did || ""), id = String(parseInt(b.id, 10));
    if (!/^[\w-]{8,64}$/.test(did) || id === "NaN") throw new Error("dados inválidos");
    if (b.on) this.sql.exec("INSERT OR IGNORE INTO going (show, did, created) VALUES (?, ?, ?)", id, did, Date.now());
    else this.sql.exec("DELETE FROM going WHERE show = ? AND did = ?", id, did);
    return this.goingCounts([id]);
  }
  goingCounts(ids) {
    const counts = {};
    for (const id of ids.slice(0, 50)) { const r = this.sql.exec("SELECT COUNT(*) AS n FROM going WHERE show = ?", String(id)).toArray()[0]; counts[id] = r ? r.n : 0; }
    return { counts };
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

  // ---------- Assinaturas (Mercado Pago) ----------
  acct(uid) { return uid ? this.sql.exec("SELECT * FROM accounts WHERE uid = ?", uid).toArray()[0] || null : null; }
  planOf(uid) {
    const a = this.acct(uid);
    if (!a) return "Grátis";
    if (a.status === "authorized") return "Fã";
    if (a.status === "cortesia") return !a.until || a.until > Date.now() ? "Fã" : "Grátis"; // cortesia sem prazo: until = 0
    return a.until > Date.now() ? "Fã" : "Grátis"; // cancelada: vale até o fim do período pago
  }
  async mp(path, method = "GET", body) {
    const token = this.env.MP_ACCESS_TOKEN;
    if (!token) throw new Error("pagamento ainda não configurado");
    const r = await fetch((this.env.MP_API || "https://api.mercadopago.com") + path, {
      method, headers: { Authorization: "Bearer " + token, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("Mercado Pago: " + (j.message || r.status));
    return j;
  }
  applyPre(p) {
    // grava o que o Mercado Pago diz sobre a assinatura
    const a = this.acct(String(p.external_reference || ""));
    if (!a) return null;
    const next = p.next_payment_date || null;
    let until = a.until || 0;
    if (p.status === "authorized" && next) until = Date.parse(next) || until;
    this.sql.exec("UPDATE accounts SET mp_id = ?, status = ?, next = ?, until = ?, checked = ? WHERE uid = ?",
      String(p.id), String(p.status || ""), next, until, Date.now(), a.uid);
    return this.acct(a.uid);
  }
  async refresh(a, force) {
    if (!a || !a.mp_id) return a;
    const age = Date.now() - (a.checked || 0);
    const wait = a.status === "authorized" ? 12 * 3600e3 : 60e3;
    if (!force && age < wait) return a;
    try { return this.applyPre(await this.mp("/preapproval/" + encodeURIComponent(a.mp_id))) || a; } catch (e) { return a; }
  }
  view(a) {
    const plan = this.planOf(a.uid);
    const [u, d] = String(a.email).split("@");
    return { uid: a.uid, code: a.code, plan, status: a.status, bill: a.bill, next: a.next, until: a.until || 0,
      email: (u.length > 2 ? u.slice(0, 2) + "•••" : u) + "@" + (d || "") };
  }
  async checkout(b) {
    const email = String(b.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new Error("e-mail inválido");
    const bill = b.bill === "mensal" ? "mensal" : "anual";
    let a = this.acct(typeof b.uid === "string" ? b.uid : "");
    if (a && this.planOf(a.uid) === "Fã" && a.status === "authorized") return { ...this.view(a), url: null, already: true };
    const now = Date.now();
    if (!a) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), x => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
      a = { uid: crypto.randomUUID(), code };
      this.sql.exec("INSERT INTO accounts (uid, code, email, bill, status, created) VALUES (?, ?, ?, ?, 'novo', ?)", a.uid, a.code, email, bill, now);
    } else {
      this.sql.exec("UPDATE accounts SET email = ?, bill = ? WHERE uid = ?", email, bill, a.uid);
    }
    const p = await this.mp("/preapproval", "POST", {
      reason: `Pago Pra Ver - plano Fã ${bill}`,
      external_reference: a.uid,
      payer_email: email,
      auto_recurring: { frequency: bill === "anual" ? 12 : 1, frequency_type: "months", transaction_amount: bill === "anual" ? 39.9 : 4.9, currency_id: "BRL" },
      back_url: "https://pagopravershows.com.br/?mp=volta",
      status: "pending"
    });
    this.sql.exec("UPDATE accounts SET mp_id = ?, status = ?, checked = ? WHERE uid = ?", String(p.id), String(p.status || "pending"), now, a.uid);
    return { ...this.view(this.acct(a.uid)), url: p.init_point };
  }
  async webhook(id) {
    if (!id) return { ok: true };
    const p = await this.mp("/preapproval/" + encodeURIComponent(id));
    const a = this.applyPre(p);
    return { ok: true, found: !!a };
  }
  async me(uid, force) {
    const a = await this.refresh(this.acct(uid), force);
    if (!a) throw new Error("assinatura não encontrada");
    return this.view(a);
  }
  async restore(b) {
    const email = String(b.email || "").trim().toLowerCase(), code = String(b.code || "").trim().toUpperCase();
    const a = this.sql.exec("SELECT * FROM accounts WHERE email = ? AND code = ? ORDER BY created DESC LIMIT 1", email, code).toArray()[0];
    if (!a) throw new Error("não achei assinatura com esse e-mail e código");
    return this.view(await this.refresh(a, true));
  }
  // ---------- Cortesias (Fã grátis dado pelo dono, sem Mercado Pago) ----------
  grant(b) {
    const email = String(b.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new Error("e-mail inválido");
    const days = Math.max(0, Math.min(3650, parseInt(b.days, 10) || 0));
    const note = String(b.note || "").slice(0, 80);
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), x => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32]).join("");
    const uid = crypto.randomUUID(), now = Date.now();
    this.sql.exec("INSERT INTO accounts (uid, code, email, bill, status, until, next, created, checked) VALUES (?, ?, ?, 'cortesia', 'cortesia', ?, ?, ?, ?)",
      uid, code, email, days ? now + days * 864e5 : 0, note, now, now);
    return { email, code, until: days ? now + days * 864e5 : 0, note };
  }
  revoke(code) {
    const c = String(code || "").trim().toUpperCase();
    const n = this.sql.exec("SELECT COUNT(*) n FROM accounts WHERE code = ? AND status = 'cortesia'", c).one().n;
    if (!n) throw new Error("cortesia não encontrada");
    this.sql.exec("UPDATE accounts SET status = 'revogado', until = 0 WHERE code = ? AND status = 'cortesia'", c);
    return { ok: true };
  }
  cortesias() {
    return this.sql.exec("SELECT email, code, until, next AS note, created FROM accounts WHERE status = 'cortesia' ORDER BY created DESC").toArray();
  }
  async cancel(uid) {
    const a = this.acct(uid);
    if (!a || !a.mp_id) throw new Error("assinatura não encontrada");
    const p = await this.mp("/preapproval/" + encodeURIComponent(a.mp_id), "PUT", { status: "cancelled" });
    this.applyPre(p);
    return this.view(this.acct(uid));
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
    const cxNow = Object.fromEntries(conf.filter(x => x.cx).map(x => [String(x.id), x.cx + "|" + x.d]));
    const saleNow = Object.fromEntries(conf.map(x => [String(x.id), (x.s || "") + "|" + (x.ns || "")]));
    const locNow = Object.fromEntries(conf.map(x => [String(x.id), [x.v || "", x.c || "", x.d].join("|")]));
    const snap = { loc: locNow, sale: saleNow, cx: cxNow, keys: conf.map(key), artists: [...new Set(data.filter(x => x.st === "confirmado").map(x => norm(x.a)))], temps: Object.fromEntries(rumors.map(r => [rkey(r), r.t || ""])) };
    const sent = this.get("sent") || {};
    const subs = this.subsAll();
    const follows = s => new Set(s.follows.map(norm));
    let queued = 0;

    if (prev) {
      // 1) shows novos: anúncio (primeira vez do artista) ou data extra (artista que já tinha show)
      const prevKeys = new Set(prev.keys), prevArtists = new Set(prev.artists);
      // show novo = id que não existia (mudança de local/data do mesmo show não conta); adiado também não
      const fresh = conf.filter(x => !x.cx && !x.od && !prevKeys.has(key(x)) && !(prev.loc && prev.loc[String(x.id)]));
      const byArtist = {};
      fresh.forEach(x => (byArtist[norm(x.a)] = byArtist[norm(x.a)] || []).push(x));
      const wasEsg = y => y.s === "esgotado" || String((prev.sale || {})[String(y.id)] || "").startsWith("esgotado|");
      const esgotadoSaved = s => new Set(conf.filter(y => wasEsg(y) && s.saved.includes(String(y.id))).map(y => norm(y.a)));
      for (const [a, list] of Object.entries(byArtist)) {
        const extra = prevArtists.has(a);
        const name = list[0].a;
        const where = list.slice(0, 3).map(x => `${fmtDate(x.d)} em ${x.c}`).join(", ") + (list.length > 3 ? ` e mais ${list.length - 3}` : "");
        for (const s of subs) {
          if (!follows(s).has(a)) continue;
          if (!extra && s.prefs.anuncio) { this.queue(s.id, `${name} vem ao Brasil`, `Show confirmado: ${where}.`, "/#agenda"); queued++; }
          if (extra && s.plan === "Fã" && s.prefs.extra) { this.queue(s.id, `Data extra: ${name}`, `Nova data: ${where}.`, "/#agenda"); queued++; }
        }
        // lista de espera (qualquer plano): quem entrou na lista de um show esgotado desse artista
        if (extra) for (const s of subs) {
          if (s.plan === "Fã" && s.prefs.extra && follows(s).has(a)) continue; // já avisado acima
          if (!esgotadoSaved(s).has(a)) continue;
          this.queue(s.id, `Data extra: ${name}`, `Você estava na lista de espera. Nova data: ${where}.`, "/#agenda"); queued++;
        }
      }
      // 1a) locais e festivais seguidos (qualquer plano): show novo no local ou atração nova no festival
      const fest = x => { const e = String(x.e || "").split(" — ")[0].trim(); return e && FEST_RE.test(e) ? e : ""; };
      for (const s of subs) {
        const vs = new Set((s.venues || []).map(norm)), fs = new Set((s.fests || []).map(norm));
        if (!vs.size && !fs.size) continue;
        const byPlace = {};
        for (const x of fresh) {
          if (follows(s).has(norm(x.a))) continue; // já recebe pelo artista
          const f = fest(x);
          if (f && fs.has(norm(f))) (byPlace["f|" + f] = byPlace["f|" + f] || []).push(x);
          else if (x.v && vs.has(norm(x.v))) (byPlace["v|" + x.v] = byPlace["v|" + x.v] || []).push(x);
        }
        for (const [k, list] of Object.entries(byPlace)) {
          const [kind, place] = [k.slice(0, 1), k.slice(2)];
          const names = [...new Set(list.map(x => x.a))];
          const who = names.slice(0, 3).join(", ") + (names.length > 3 ? ` e mais ${names.length - 3}` : "");
          const title = kind === "f" ? `${place}: ${names.length > 1 ? "novas atrações" : "nova atração"}` : `Show novo no ${place}`;
          const body = kind === "f" ? `${who} no line-up.` : `${who}: ${list.slice(0, 2).map(x => fmtDate(x.d)).join(", ")}.`;
          this.queue(s.id, title, body, "/#agenda"); queued++;
        }
      }
      // 1b) cancelado ou adiado: avisa todos os planos (quem segue o artista ou salvou o show)
      if (prev.cx) {
        for (const x of conf) {
          const now_ = cxNow[String(x.id)];
          if (!now_ || prev.cx[String(x.id)] === now_) continue;
          const quando = `${fmtDate(x.od || x.d)} em ${x.c}`;
          const [title, body] = x.cx === "cancelado"
            ? [`Cancelado: ${x.a} (${quando})`, `Quem comprou tem direito ao dinheiro de volta${x.tp ? ", pedido na " + x.tp : ""}.`]
            : [`Adiado: ${x.a} (${quando})`, x.od ? `Nova data: ${fmtDate(x.d)}. Em geral o ingresso continua valendo.` : "A nova data ainda não foi divulgada."];
          for (const s of subs) {
            if (!follows(s).has(norm(x.a)) && !s.saved.includes(String(x.id))) continue;
            this.queue(s.id, title, body, "/#agenda"); queued++;
          }
        }
      }
      // 1b2) mudou o local ou a data (sem ser cancelado/adiado): avisa todos os planos
      if (prev.loc) {
        for (const x of conf) {
          const was = prev.loc[String(x.id)];
          if (!was || x.cx || was === locNow[String(x.id)]) continue;
          const [pv, pc, pd] = was.split("|");
          const lugar = y => [y.v, y.c].filter(Boolean).join(", ");
          let title, body;
          if (pv !== (x.v || "") || pc !== (x.c || "")) {
            title = `Mudou o local: ${x.a} (${fmtDate(x.d)})`;
            body = `Agora em ${lugar(x) || "local a confirmar"}${pv || pc ? `, antes ${[pv, pc].filter(Boolean).join(", ")}` : ""}. Confira o ingresso${x.tp ? " na " + x.tp : ""}.`;
          } else {
            title = `Mudou a data: ${x.a} em ${x.c}`;
            body = `Agora em ${fmtDate(x.d)} (antes ${fmtDate(pd)}). Confira o ingresso${x.tp ? " na " + x.tp : ""}.`;
          }
          for (const s of subs) {
            if (!follows(s).has(norm(x.a)) && !s.saved.includes(String(x.id))) continue;
            this.queue(s.id, title, body, "/#agenda"); queued++;
          }
        }
      }
      // 1c) novo lote: voltou a ter ingresso (esgotado -> à venda) ou nova venda marcada (ns novo)
      if (prev.sale) {
        const groups = {};
        for (const x of conf) {
          const was = prev.sale[String(x.id)];
          if (!was || x.cx) continue; // show novo já gera "vem ao Brasil"/"data extra"
          const [ps, pns] = was.split("|");
          let kind = null;
          if (ps === "esgotado" && x.s === "a_venda") kind = "volta";
          else if (x.ns && x.ns !== pns && Date.parse(x.ns + ":00-03:00") > now) kind = "lote";
          if (!kind) continue;
          const g = kind + "|" + norm(x.a) + "|" + (kind === "lote" ? x.ns : "");
          (groups[g] = groups[g] || []).push(x);
        }
        for (const [g, list] of Object.entries(groups)) {
          const kind = g.split("|")[0], x = list[0];
          const where = list.slice(0, 3).map(y => `${fmtDate(y.d)} em ${y.c}`).join(", ") + (list.length > 3 ? ` e mais ${list.length - 3}` : "");
          const [title, body] = kind === "volta"
            ? [`Voltou a ter ingresso: ${x.a}`, `${where}. Corra${x.tp ? " na " + x.tp : ""}: costuma acabar rápido.`]
            : [`${x.nl || "Nova venda"}: ${x.a}`, `${fmtDate(x.ns.slice(0, 10))} às ${x.ns.slice(11, 16)}${x.tp ? " na " + x.tp : ""} (${where}).`];
          const ids = new Set(list.map(y => String(y.id)));
          for (const s of subs) {
            const waiting = kind === "volta" && s.saved.some(id => ids.has(id)); // lista de espera vale em qualquer plano
            if (!waiting) {
              if (s.plan !== "Fã" || !s.prefs.extra) continue;
              if (!follows(s).has(norm(x.a)) && !s.saved.some(id => ids.has(id))) continue;
            }
            this.queue(s.id, title, body, "/#agenda"); queued++;
          }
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
      if (!x.ns || x.cx) continue;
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

    // 4) "É hoje": lembrete de manhã para quem marcou "Eu vou" (qualquer plano)
    if (brt.getUTCHours() >= 9) for (const x of conf) {
      if (x.d !== today || x.cx === "cancelado") continue;
      const sk = `dia:${x.id}|${x.d}`;
      if (sent[sk]) continue;
      sent[sk] = now;
      for (const s of subs) {
        if (!(s.going || []).includes(String(x.id))) continue;
        this.queue(s.id, `É hoje: ${x.a}`, `${[x.v, x.c].filter(Boolean).join(", ")}. Confira portões e horários na ${x.tp || "bilheteria"}. Bom show!`, "/#agenda"); queued++;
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
    // Liga o app da Google Play ao site (sem a barra do navegador). As impressões digitais
    // (SHA-256 da chave de assinatura) ficam na variável TWA_SHA256 da Cloudflare, separadas por vírgula.
    if (url.pathname === "/.well-known/assetlinks.json") {
      const fps = String(env.TWA_SHA256 || "").split(/[,\s]+/).map(f => f.trim().toUpperCase()).filter(f => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f));
      const body = fps.length ? [{ relation: ["delegate_permission/common.handle_all_urls"],
        target: { namespace: "android_app", package_name: env.TWA_PACKAGE || "br.com.pagopravershows.twa", sha256_cert_fingerprints: fps } }] : [];
      return new Response(JSON.stringify(body), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
    }
    if (!url.pathname.startsWith("/api/")) {
      const pg = await handlePages(url, env).catch(e => { console.log("pages", String(e)); return null; });
      return pg || env.ASSETS.fetch(request);
    }
    const st = store(env);
    try {
      if (url.pathname === "/api/stats") {
        if (!env.ADMIN_KEY || url.searchParams.get("key") !== env.ADMIN_KEY) return json({ erro: "chave inválida" }, 401);
        return json(await st.stats());
      }
      if (url.pathname.startsWith("/api/admin/")) {
        const b = request.method === "POST" ? await request.json().catch(() => ({})) : {};
        const key = b.key || url.searchParams.get("key");
        if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return json({ erro: "chave inválida" }, 401);
        if (url.pathname === "/api/admin/cortesias") return json(await st.cortesias());
        if (url.pathname === "/api/admin/grant" && request.method === "POST") return json(await st.grant(b));
        if (url.pathname === "/api/admin/revoke" && request.method === "POST") return json(await st.revoke(b.code));
        return json({ erro: "rota desconhecida" }, 404);
      }
      if (url.pathname === "/api/vapid") return json({ key: await st.publicKey() });
      if (url.pathname === "/api/inbox") {
        const ep = url.searchParams.get("endpoint");
        return json(ep ? await st.inboxByEndpoint(ep) : await st.inbox(url.searchParams.get("id") || ""));
      }
      if (url.pathname === "/api/going" && request.method === "GET") return json(await st.goingCounts((url.searchParams.get("ids") || "").split(",").filter(Boolean)));
      if (url.pathname === "/api/me") return json(await st.me(url.searchParams.get("uid") || "", url.searchParams.get("force") === "1"));
      if (url.pathname === "/api/mp/webhook") {
        // o Mercado Pago avisa que uma assinatura mudou; o status é sempre conferido na API dele
        const body = await request.json().catch(() => ({}));
        const type = body.type || body.topic || url.searchParams.get("type") || url.searchParams.get("topic");
        const id = (body.data && body.data.id) || url.searchParams.get("data.id") || url.searchParams.get("id");
        if (type === "subscription_preapproval" || type === "preapproval") {
          try { await st.webhook(String(id || "")); } catch (e) { console.log("webhook", String(e)); }
        }
        return json({ ok: true });
      }
      if (request.method !== "POST") return json({ error: "método não permitido" }, 405);
      const body = await request.json().catch(() => ({}));
      if (url.pathname === "/api/going") return json(await st.setGoing(body));
      if (url.pathname === "/api/checkout") return json(await st.checkout(body));
      if (url.pathname === "/api/restore") return json(await st.restore(body));
      if (url.pathname === "/api/cancel") return json(await st.cancel(String(body.uid || "")));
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
