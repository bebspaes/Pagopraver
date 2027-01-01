// Páginas de artista, cidade, gênero e mês, geradas a partir da agenda (DATA do index.html).
// Servem para o Google encontrar e ler o conteúdo do site; o app continua sendo o index.html.
const CSS = "\n:root{color-scheme:light dark;--bg:#f3f3f0;--card:#fff;--card2:#ececE7;--ink:#121212;--mut:#5d5d63;--line:#e2e2dc;--y:#ffd60a;--blue:#1f5fff}\n@media (prefers-color-scheme:dark){:root{--bg:#0e0e10;--card:#19191d;--card2:#232328;--ink:#f4f4f1;--mut:#a5a5ad;--line:#2c2c33;--blue:#7aa2ff}}\n*{box-sizing:border-box;min-width:0}\nbody{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 \"Archivo\",system-ui,sans-serif;-webkit-text-size-adjust:100%;overflow-x:clip}\nh1,h2,h3{font-stretch:118%;font-weight:900;line-height:1.08;margin:0}\na{color:inherit}\n.top{background:var(--y);color:#121212;padding:12px 16px;display:flex;align-items:center;gap:10px}\n.top a{font-weight:800;text-decoration:none;display:flex;align-items:center;gap:8px}\n.top svg{width:52px;height:30px;padding:2px 4px;border-radius:9px;background:#121212}\n.hero{background:#121212;color:#f4f4f1;padding:28px 16px 30px}\n.hero .in,main{max-width:760px;margin:0 auto}\n.crumb{font-size:.85rem;opacity:.75;margin:0 0 10px}\n.crumb a{color:var(--y)}\n.hero h1{font-size:clamp(1.8rem,6vw,2.6rem)}\n.hero p.lead{margin:12px 0 0;opacity:.88}\nmain{padding:20px 16px 48px}\n.facts{background:var(--card);border-radius:18px;margin:0 0 22px}\n.fact{display:flex;gap:12px;padding:12px 16px;border-top:1px solid var(--line)}\n.fact:first-child{border-top:0}\n.fact span{color:var(--mut);font-size:.88rem;width:clamp(96px,30%,150px);flex:none;font-weight:600}\n.fact b{font-weight:700}\nh2{font-size:1.35rem;margin:28px 0 8px}\np{margin:0 0 12px}\n.stay{display:grid;gap:8px;margin-top:12px}\n.stay a{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border-radius:14px;padding:14px 16px;text-decoration:none;font-weight:800;min-height:52px}\n.stay a span{color:var(--blue);font-size:.9rem}\n.note{color:var(--mut);font-size:.82rem}\n.shows{display:grid;gap:8px;margin-top:10px}\n.show{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:14px;padding:10px 12px;text-decoration:none}\n.show .d{flex:none;width:52px;height:54px;border-radius:12px;background:var(--card2);display:grid;place-content:center;text-align:center;line-height:1}\n.show .d b{font-size:1.3rem;font-stretch:118%;font-weight:900}\n.show .d small{font-size:.66rem;font-weight:800;text-transform:uppercase;color:var(--mut);margin-top:3px}\n.show b.a{font-weight:800}\n.show small.e{display:block;color:var(--mut);font-size:.84rem}\n.cta{display:inline-flex;align-items:center;justify-content:center;background:var(--y);color:#121212;font-weight:800;border-radius:14px;padding:12px 18px;min-height:48px;text-decoration:none;margin-top:14px}\n.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}\n.card{display:block;background:var(--card);border-radius:18px;padding:18px;text-decoration:none}\n.card h2{font-size:1.2rem;margin:0 0 6px}\n.card p{color:var(--mut);margin:0;font-size:.95rem}\n.card .c{display:inline-block;background:var(--y);color:#121212;font-weight:800;font-size:.75rem;border-radius:999px;padding:3px 10px;margin-bottom:10px}\nfooter{color:var(--mut);font-size:.82rem;text-align:center;padding:24px 16px 40px}\n\n.det{background:var(--card);border-radius:16px;padding:14px 16px;margin:0 0 10px}\n.det h3{font-size:1.08rem;margin:0 0 4px}\n.det .when{font-weight:800}\n.det .meta{color:var(--mut);font-size:.9rem;margin:2px 0 0}\n.det .n{margin:8px 0 0;font-size:.95rem}\n.det .src{color:var(--mut);font-size:.78rem;margin:6px 0 0}\n.det .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}\n.det .acts a{font-size:.86rem;font-weight:800;text-decoration:none;background:var(--card2);border-radius:999px;padding:7px 12px}\n.det .acts a.y{background:var(--y);color:#121212}\n.tag{display:inline-block;font-size:.72rem;font-weight:800;border-radius:999px;padding:2px 9px;margin-left:6px;vertical-align:2px;background:var(--card2)}\n.tag.ok{background:#00a651;color:#fff}.tag.no{background:#e5484d;color:#fff}.tag.wait{background:var(--y);color:#121212}\n.chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}\n.chips a{background:var(--card);border-radius:999px;padding:8px 14px;text-decoration:none;font-weight:700;font-size:.92rem}\n.chips a small{color:var(--mut);font-weight:600}\n.az h3{font-size:1rem;margin:18px 0 6px;color:var(--mut)}\n.faq h3{font-size:1.02rem;margin:16px 0 4px}\n.past{opacity:.7}\n";
const HEADER = "<header class=\"top\"><a href=\"/\"><svg viewBox=\"-8 -14 236 138\" aria-hidden=\"true\"><g transform=\"rotate(-9 110 55)\"><rect x=\"4\" y=\"10\" width=\"212\" height=\"90\" rx=\"16\" fill=\"#ffd60a\"/><circle cx=\"168\" cy=\"10\" r=\"9\" fill=\"#121212\"/><circle cx=\"168\" cy=\"100\" r=\"9\" fill=\"#121212\"/><line x1=\"168\" y1=\"24\" x2=\"168\" y2=\"86\" stroke=\"#141414\" stroke-width=\"3\" stroke-dasharray=\"1 8\" stroke-linecap=\"round\"/><path d=\"M28 55 Q76 18 124 55 Q76 92 28 55 Z\" fill=\"#fff\" stroke=\"#141414\" stroke-width=\"5\" stroke-linejoin=\"round\"/><circle cx=\"76\" cy=\"55\" r=\"19\" fill=\"#00a651\"/><circle cx=\"76\" cy=\"55\" r=\"9.5\" fill=\"#141414\"/><circle cx=\"82\" cy=\"48\" r=\"3.4\" fill=\"#fff\"/><g stroke=\"#141414\" stroke-width=\"5\" stroke-linecap=\"round\"><line x1=\"186\" y1=\"38\" x2=\"186\" y2=\"72\"/><line x1=\"196\" y1=\"38\" x2=\"196\" y2=\"72\"/><line x1=\"206\" y1=\"38\" x2=\"206\" y2=\"72\"/></g></g></svg>Pago Pra Ver</a></header>";
const SITE = "https://pagopravershows.com.br";
const MES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const SEM = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const VT = { estadio: "Estádio", arena: "Arena", festival: "Festival", casa_de_show: "Casa de show", outro: "Outro local" };
const SALE = { a_venda: ["À venda", "ok"], esgotado: ["Esgotado", "no"], em_breve: ["Venda em breve", "wait"], sem_venda: ["Sem venda de ingressos", ""], desconhecido: ["Venda a confirmar", ""] };
const GUIAS = {"Autódromo de Interlagos": "autodromo-de-interlagos", "Nubank Parque": "nubank-parque", "Arena da Baixada": "arena-da-baixada", "Memorial da América Latina": "memorial-da-america-latina", "MorumBIS": "morumbis", "Qualistage": "qualistage", "Arena MRV": "arena-mrv", "Mercado Livre Arena Pacaembu": "mercado-livre-arena-pacaembu", "Maracanã": "maracana", "Estádio Nilton Santos": "estadio-nilton-santos"};

export const slug = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " e ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ymd = d => d.toISOString().slice(0, 10);
const todayBR = () => ymd(new Date(Date.now() - 3 * 3600e3));
function fmtDate(d) { const [y, m, dd] = d.split("-").map(Number); const w = new Date(Date.UTC(y, m - 1, dd)).getUTCDay(); return `${SEM[w]}, ${dd} de ${MES[m - 1]} de ${y}`; }
const shortD = d => { const [, m, dd] = d.split("-").map(Number); return [dd, MES[m - 1].slice(0, 3)]; };
const okT = t => /^\d{2}:\d{2}$/.test(t || "");

let cache = { at: 0, data: null };
export async function loadData(env) {
  if (cache.data && Date.now() - cache.at < 300e3) return cache.data;
  const r = await env.ASSETS.fetch(new Request(SITE + "/index.html"));
  const t = await r.text();
  const i = t.indexOf("const DATA = "), j = t.indexOf(";\nconst NOW", i);
  const data = JSON.parse(t.slice(i + 13, j)).filter(x => x.a && (x.d || x.st === "boato"));
  cache = { at: Date.now(), data };
  return data;
}

function page({ title, desc, path, h1, lead, crumb, body, ld, noindex }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${noindex ? '\n<meta name="robots" content="noindex">' : ""}
<link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE}/icons/icon-512.png">
<meta name="theme-color" content="#ffd60a">
<meta name="google-adsense-account" content="ca-pub-8708369210176056">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="manifest" href="/manifest.webmanifest">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" rel="stylesheet">
<style>${CSS}</style>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
${HEADER}
<section class="hero"><div class="in"><p class="crumb">${crumb}</p><h1>${esc(h1)}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}</div></section>
<main>
${body}
<a class="cta" href="/">Receber alertas no app Pago Pra Ver</a>
</main>
<footer>Pago Pra Ver não vende ingressos: os links levam sempre à bilheteria oficial. Datas, horários e preços podem mudar; confira o canal oficial do show antes de comprar.<br><a href="/shows">Todos os shows</a> · <a href="/guias/">Guias dos locais</a> · <a href="/sobre">Sobre</a> · <a href="/contato">Contato</a> · <a href="/privacidade.html">Privacidade</a></footer>
</body>
</html>`;
}

const crumbs = (...parts) => [`<a href="/">Início</a>`, `<a href="/shows">Shows</a>`, ...parts].join(" › ");

function saleTag(x) {
  if (x.cx === "cancelado") return `<span class="tag no">Cancelado</span>`;
  if (x.cx === "adiado") return `<span class="tag wait">Adiado</span>`;
  if (x.st === "boato") return `<span class="tag wait">Boato${x.t ? " " + esc(x.t) : ""}</span>`;
  const s = SALE[x.s]; return s && s[1] ? `<span class="tag ${s[1]}">${s[0]}</span>` : "";
}

function showDetail(x, { showArtist = false, past = false } = {}) {
  const when = x.dl ? esc(x.dl) : x.d ? fmtDate(x.d) : "Data ainda não divulgada";
  const hours = [okT(x.hp) && x.hp !== "06:00" ? `portões ${x.hp}` : "", okT(x.h) ? `show ${x.h}` : ""].filter(Boolean).join(" · ");
  const meta = [[x.v ? esc(x.v) : "", x.c ? `${esc(x.c)}${x.uf ? "/" + esc(x.uf) : ""}` : ""].filter(Boolean).join(", "), x.v ? VT[x.vt] || "" : "", x.e ? esc(x.e) : ""].filter(Boolean).join(" · ");
  const sale = SALE[x.s] ? SALE[x.s][0] : "";
  const info = [x.p ? `Preços: ${esc(x.p)}` : "", x.tp ? `Ingressos: ${esc(x.tp)}` : "", x.ns && x.st !== "boato" ? `${esc(x.nl || "Nova venda")}: ${fmtDate(x.ns.slice(0, 10))}${x.ns.length > 10 ? " às " + esc(x.ns.slice(11, 16)) : ""}` : ""].filter(Boolean).join(" · ");
  const acts = [
    x.st !== "boato" && !x.cx ? `<a class="y" href="/?show=${x.id}">Ver no app e pôr na agenda</a>` : `<a class="y" href="/?show=${x.id}">Abrir no app</a>`,
    showArtist ? `<a href="/artista/${slug(x.a)}">Mais de ${esc(x.a)}</a>` : "",
    GUIAS[x.v] ? `<a href="/guias/${GUIAS[x.v]}.html">Guia: ${esc(x.v)}</a>` : "",
    x.c ? `<a href="/cidade/${slug(x.c)}">Shows em ${esc(x.c)}</a>` : "",
    x.g ? `<a href="/genero/${slug(x.g)}">Shows de ${esc(x.g)}</a>` : "",
    !showArtist && x.st !== "boato" && !x.cx ? `<a href="https://www.setlist.fm/search?query=${encodeURIComponent(x.a)}" rel="nofollow noopener" target="_blank">Provável setlist</a>` : ""
  ].filter(Boolean).join("");
  return `<article class="det${past ? " past" : ""}">
<h3>${showArtist ? `<a href="/artista/${slug(x.a)}">${esc(x.a)}</a>` : esc(x.e || x.a)}${saleTag(x)}</h3>
<p class="when">${when}${hours ? ` · ${hours}` : ""}</p>
<p class="meta">${meta}</p>
${info && !past ? `<p class="meta">${info}${sale && x.st !== "boato" && !x.cx ? "" : ""}</p>` : ""}
${x.n ? `<p class="n">${esc(x.n)}</p>` : ""}
${x.src ? `<p class="src">Fonte: ${esc(x.src)}</p>` : ""}
${past ? "" : `<div class="acts">${acts}</div>`}
</article>`;
}

function eventLD(x) {
  const start = x.d + (okT(x.h) ? `T${x.h}:00-03:00` : "");
  const ev = {
    "@type": "MusicEvent", name: x.e ? `${x.a} · ${x.e}` : `${x.a} no Brasil`, startDate: start, endDate: x.d,
    description: `${x.a}${x.c ? ` em ${x.c}${x.uf ? "/" + x.uf : ""}` : " no Brasil"}, ${fmtDate(x.d)}${x.v ? `, no ${x.v}` : ""}${x.e ? ` (${x.e})` : ""}. Data, local e venda acompanhados pelo Pago Pra Ver.`,
    image: `${SITE}/icons/icon-512.png`,
    eventStatus: x.cx === "cancelado" ? "https://schema.org/EventCancelled" : x.cx === "adiado" ? "https://schema.org/EventPostponed" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: x.v, address: { "@type": "PostalAddress", addressLocality: x.c, addressRegion: x.uf, addressCountry: "BR" } },
    performer: { "@type": "MusicGroup", name: x.a },
    url: `${SITE}/artista/${slug(x.a)}`
  };
  if (okT(x.hp) && x.hp !== "06:00") ev.doorTime = `${x.d}T${x.hp}:00-03:00`;
  if (x.s === "a_venda" || x.s === "esgotado") ev.offers = { "@type": "Offer", availability: x.s === "esgotado" ? "https://schema.org/SoldOut" : "https://schema.org/InStock", url: `${SITE}/?show=${x.id}`, priceCurrency: "BRL", ...(priceFrom(x.p) ? { price: priceFrom(x.p) } : {}) };
  return ev;
}
function priceFrom(p) { const m = String(p || "").match(/R\$\s*([\d.]+(?:,\d+)?)/); return m ? m[1].replace(/\./g, "").replace(",", ".") : null; }
const listCities = arr => { const u = [...new Set(arr)]; return u.length <= 1 ? (u[0] || "") : u.slice(0, -1).join(", ") + " e " + u[u.length - 1]; };

export function artistPage(data, s) {
  const all = data.filter(x => slug(x.a) === s).sort((a, b) => (a.d || "9").localeCompare(b.d || "9"));
  if (!all.length) return null;
  const a = all[0].a, today = todayBR();
  const conf = all.filter(x => x.st === "confirmado");
  const up = conf.filter(x => x.d >= today && !x.cx), cx = conf.filter(x => x.d >= today && x.cx), past = conf.filter(x => x.d < today);
  const rum = all.filter(x => x.st === "boato" && (!x.d || x.d >= today));
  const g = all.find(x => x.g)?.g || "";
  const cities = listCities(up.map(x => x.c).filter(Boolean));
  const years = [...new Set(up.map(x => x.d.slice(0, 4)))].join(" e ");
  let lead;
  if (up.length) lead = `${up.length === 1 ? "1 show confirmado" : up.length + " shows confirmados"} no Brasil${years ? " em " + years : ""}${cities ? ": " + esc(cities) : ""}.`;
  else if (rum.length) lead = `Ainda sem show confirmado no Brasil, mas com ${rum.length === 1 ? "um boato acompanhado" : rum.length + " boatos acompanhados"} pelo Pago Pra Ver.`;
  else lead = `Nenhum show futuro confirmado no Brasil no momento.`;
  const first = up[0];
  const intro = up.length ? `<p>${esc(a)}${g ? ` (${esc(g.toLowerCase())})` : ""} tem ${up.length === 1 ? "uma data marcada" : up.length + " datas marcadas"} no Brasil. ${first ? `A próxima é ${fmtDate(first.d)}, em ${esc(first.v)}${first.c ? ` (${esc(first.c)})` : ""}${first.e ? `, pela ${esc(first.e)}` : ""}.` : ""} Abaixo estão local, horário, preços, bilheteria oficial e a situação da venda de cada data, atualizados todos os dias.</p>` : "";
  const sold = up.filter(x => x.s === "esgotado");
  const faq = [];
  if (up.length) {
    faq.push([`Quando é o show de ${a} no Brasil?`, up.map(x => `${fmtDate(x.d)}, ${x.v}${x.c ? ` (${x.c})` : ""}`).join("; ") + "."]);
    const tps = [...new Set(up.map(x => x.tp).filter(Boolean))];
    if (tps.length) faq.push([`Onde comprar ingresso para ${a}?`, `Na bilheteria oficial: ${tps.join(", ")}. Desconfie de revendas fora desses canais.`]);
    const ps = [...new Set(up.map(x => x.p).filter(Boolean))];
    if (ps.length) faq.push([`Quanto custa o ingresso de ${a}?`, `Faixa de preços divulgada: ${ps.join("; ")}, sem contar taxas.`]);
    if (sold.length) faq.push([`O show de ${a} esgotou. E agora?`, `${sold.map(x => fmtDate(x.d)).join(" e ")} ${sold.length > 1 ? "estão esgotados" : "está esgotado"}. No app Pago Pra Ver dá para entrar na lista de espera e ser avisado se voltar a ter ingresso ou abrir data extra.`]);
  }
  const body = [
    intro,
    up.length ? `<h2>Datas confirmadas</h2>${up.map(x => showDetail(x)).join("")}` : "",
    cx.length ? `<h2>Cancelados ou adiados</h2>${cx.map(x => showDetail(x)).join("")}` : "",
    rum.length ? `<h2>Boatos</h2><p class="note">Ainda não confirmados oficialmente. O termômetro indica o quanto o boato está firme.</p>${rum.map(x => showDetail(x)).join("")}` : "",
    faq.length ? `<section class="faq"><h2>Perguntas frequentes</h2>${faq.map(([q, r]) => `<h3>${esc(q)}</h3><p>${esc(r)}</p>`).join("")}</section>` : "",
    past.length ? `<h2>Shows que já aconteceram</h2>${past.slice(-6).reverse().map(x => showDetail(x, { past: true })).join("")}` : "",
    `<h2>Ouça antes do show</h2><div class="chips"><a href="https://www.setlist.fm/search?query=${encodeURIComponent(a)}" rel="nofollow noopener" target="_blank">Setlists recentes</a><a href="https://open.spotify.com/search/${encodeURIComponent(a + " setlist")}/playlists" rel="nofollow noopener" target="_blank">Playlists no Spotify</a></div>`
  ].join("\n");
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Shows", item: SITE + "/shows" }, { "@type": "ListItem", position: 2, name: a, item: `${SITE}/artista/${s}` }] },
    ...up.concat(cx).slice(0, 20).map(eventLD),
    ...(faq.length ? [{ "@type": "FAQPage", mainEntity: faq.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) }] : [])
  ] };
  const yr = years || today.slice(0, 4);
  return page({
    title: up.length ? `${a} no Brasil ${yr}: datas, ingressos e locais · Pago Pra Ver` : `${a} no Brasil: shows e boatos · Pago Pra Ver`,
    desc: up.length ? `${a} no Brasil: ${up.length === 1 ? "data" : up.length + " datas"} em ${cities}. Local, horário, preços, bilheteria oficial e status da venda.`.slice(0, 160) : `${a}: boatos e próximas datas no Brasil, acompanhados pelo Pago Pra Ver.`,
    path: `/artista/${s}`, h1: `${a} no Brasil`, lead, crumb: crumbs(`<a href="/shows#artistas">Artistas</a>`), body, ld, noindex: !up.length && !rum.length
  });
}

export function cityPage(data, s) {
  const today = todayBR();
  const all = data.filter(x => x.c && slug(x.c) === s && x.d >= today && x.st === "confirmado" && !x.cx).sort((a, b) => a.d.localeCompare(b.d));
  const any = data.find(x => x.c && slug(x.c) === s);
  if (!any) return null;
  const c = any.c, uf = any.uf || "";
  const rum = data.filter(x => x.c && slug(x.c) === s && x.st === "boato" && (!x.d || x.d >= today));
  const venues = {}; all.forEach(x => { venues[x.v] = (venues[x.v] || 0) + 1; });
  const vlist = Object.entries(venues).sort((a, b) => b[1] - a[1]);
  const byMonth = {}; all.forEach(x => { const k = x.d.slice(0, 7); (byMonth[k] = byMonth[k] || []).push(x); });
  const nArt = new Set(all.map(x => x.a)).size;
  const body = [
    `<p>${all.length ? `${c} tem ${all.length === 1 ? "1 show internacional confirmado" : all.length + " apresentações internacionais confirmadas"}, de ${nArt === 1 ? "1 artista" : nArt + " artistas"}${vlist.length ? `, em ${vlist.length === 1 ? "1 local" : vlist.length + " locais"}` : ""}. A lista abaixo é atualizada todos os dias, com data, local, preços e situação da venda.` : `Nenhum show internacional confirmado em ${esc(c)} no momento.`}</p>`,
    vlist.length ? `<h2>Locais com shows</h2><div class="chips">${vlist.map(([v, n]) => GUIAS[v] ? `<a href="/guias/${GUIAS[v]}.html">${esc(v)} <small>· guia · ${n}</small></a>` : `<a href="#${slug(v)}">${esc(v)} <small>· ${n}</small></a>`).join("")}</div>` : "",
    ...Object.entries(byMonth).map(([k, list]) => { const [y, m] = k.split("-").map(Number); return `<h2>${MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1)} de ${y}</h2>` + list.map(x => showDetail(x, { showArtist: true })).join(""); }),
    rum.length ? `<h2>Boatos em ${esc(c)}</h2>${rum.map(x => showDetail(x, { showArtist: true })).join("")}` : ""
  ].join("\n");
  const ld = { "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Shows", item: SITE + "/shows" }, { "@type": "ListItem", position: 2, name: c, item: `${SITE}/cidade/${s}` }] }, ...all.slice(0, 30).map(eventLD)] };
  return page({
    title: `Shows internacionais em ${c}${uf ? " (" + uf + ")" : ""}: agenda ${today.slice(0, 4)}–${+today.slice(0, 4) + 1} · Pago Pra Ver`,
    desc: `Agenda de shows internacionais em ${c}: ${all.length} datas confirmadas, com local, preços, bilheteria oficial e status da venda.`,
    path: `/cidade/${s}`, h1: `Shows internacionais em ${c}`, lead: `${all.length} ${all.length === 1 ? "data confirmada" : "datas confirmadas"}${uf ? " · " + esc(uf) : ""}`,
    crumb: crumbs(`<a href="/shows#cidades">Cidades</a>`), body, ld, noindex: !all.length && !rum.length
  });
}


export function genrePage(data, s) {
  const today = todayBR();
  const all = data.filter(x => x.g && slug(x.g) === s && x.d >= today && x.st === "confirmado" && !x.cx).sort((a, b) => a.d.localeCompare(b.d) || a.a.localeCompare(b.a));
  const any = data.find(x => x.g && slug(x.g) === s);
  if (!any) return null;
  const g = any.g;
  const rum = data.filter(x => x.g && slug(x.g) === s && x.st === "boato" && (!x.d || x.d >= today));
  const cities = {}; all.forEach(x => { if (x.c) cities[x.c] = (cities[x.c] || 0) + 1; });
  const byMonth = {}; all.forEach(x => { const k = x.d.slice(0, 7); (byMonth[k] = byMonth[k] || []).push(x); });
  const nArt = new Set(all.map(x => x.a)).size;
  const body = [
    `<p>${all.length ? `O Brasil tem ${all.length === 1 ? "1 show internacional confirmado" : all.length + " apresentações internacionais confirmadas"} de ${esc(g)}, de ${nArt === 1 ? "1 artista" : nArt + " artistas"}. A lista abaixo é atualizada todos os dias, com data, cidade, local, preços e situação da venda.` : `Nenhum show internacional confirmado de ${esc(g)} no Brasil no momento.`}</p>`,
    Object.keys(cities).length ? `<h2>Cidades com shows de ${esc(g)}</h2><div class="chips">${Object.entries(cities).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<a href="/cidade/${slug(c)}">${esc(c)} <small>· ${n}</small></a>`).join("")}</div>` : "",
    ...Object.entries(byMonth).map(([k, list]) => { const [y, m] = k.split("-").map(Number); return `<h2>${MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1)} de ${y}</h2>` + list.map(x => showDetail(x, { showArtist: true })).join(""); }),
    rum.length ? `<h2>Boatos de ${esc(g)}</h2>${rum.map(x => showDetail(x, { showArtist: true })).join("")}` : ""
  ].join("\n");
  const ld = { "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Shows", item: SITE + "/shows" }, { "@type": "ListItem", position: 2, name: g, item: `${SITE}/genero/${s}` }] }, ...all.slice(0, 30).map(eventLD)] };
  return page({
    title: `Shows de ${g} no Brasil: agenda ${today.slice(0, 4)}–${+today.slice(0, 4) + 1} · Pago Pra Ver`,
    desc: `Agenda de shows internacionais de ${g} no Brasil: ${all.length} datas confirmadas, com cidade, local, preços, bilheteria oficial e status da venda.`,
    path: `/genero/${s}`, h1: `Shows de ${g} no Brasil`, lead: `${all.length} ${all.length === 1 ? "data confirmada" : "datas confirmadas"}`,
    crumb: crumbs(`<a href="/shows#generos">Gêneros</a>`), body, ld, noindex: !all.length && !rum.length
  });
}

export function monthPage(data, k) {
  if (!/^\d{4}-\d{2}$/.test(k)) return null;
  const [y, m] = k.split("-").map(Number); if (m < 1 || m > 12) return null;
  const all = data.filter(x => x.d && x.d.startsWith(k) && x.st === "confirmado").sort((a, b) => a.d.localeCompare(b.d) || a.a.localeCompare(b.a));
  if (!all.length) return null;
  const today = todayBR();
  const live = all.filter(x => !x.cx);
  const byDay = {}; all.forEach(x => { (byDay[x.d] = byDay[x.d] || []).push(x); });
  const cities = {}; live.forEach(x => { if (x.c) cities[x.c] = (cities[x.c] || 0) + 1; });
  const nome = MES[m - 1];
  const months = [...new Set(data.filter(x => x.st === "confirmado" && !x.cx && x.d >= today).map(x => x.d.slice(0, 7)))].sort();
  const body = [
    live.length ? `<p>Em ${nome} de ${y} o Brasil recebe ${live.length === 1 ? "1 show internacional confirmado" : live.length + " apresentações internacionais confirmadas"}${Object.keys(cities).length ? `, em ${Object.keys(cities).length === 1 ? "1 cidade" : Object.keys(cities).length + " cidades"}` : ""}. Veja dia a dia, com local, preços e bilheteria oficial.</p>` : `<p>${nome[0].toUpperCase() + nome.slice(1)} de ${y} não tem show internacional confirmado no Brasil. Abaixo, o que foi cancelado ou adiado no mês.</p>`,
    Object.keys(cities).length ? `<div class="chips">${Object.entries(cities).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<a href="/cidade/${slug(c)}">${esc(c)} <small>· ${n}</small></a>`).join("")}</div>` : "",
    ...Object.entries(byDay).map(([d, list]) => `<h2>${fmtDate(d)}</h2>` + list.map(x => showDetail(x, { showArtist: true, past: d < today })).join("")),
    `<h2>Outros meses</h2><div class="chips">${months.filter(x => x !== k).map(x => { const [yy, mm] = x.split("-").map(Number); return `<a href="/mes/${x}">${MES[mm - 1]} ${yy}</a>`; }).join("")}</div>`
  ].join("\n");
  const ld = { "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Shows", item: SITE + "/shows" }, { "@type": "ListItem", position: 2, name: `${nome} de ${y}`, item: `${SITE}/mes/${k}` }] }, ...live.filter(x => x.d >= today).slice(0, 30).map(eventLD)] };
  return page({
    title: `Shows internacionais em ${nome} de ${y} no Brasil · Pago Pra Ver`,
    desc: `Agenda de ${nome} de ${y}: ${live.length} shows internacionais confirmados no Brasil, dia a dia, com local, preços e ingressos.`,
    path: `/mes/${k}`, h1: `Shows em ${nome} de ${y}`, lead: `${live.length} ${live.length === 1 ? "data confirmada" : "datas confirmadas"} no Brasil`,
    crumb: crumbs(`<a href="/shows#meses">Meses</a>`), body, ld, noindex: !live.length
  });
}

export function hubPage(data) {
  const today = todayBR();
  const live = data.filter(x => x.st === "confirmado" && !x.cx && x.d >= today);
  const months = {}; live.forEach(x => { const k = x.d.slice(0, 7); months[k] = (months[k] || 0) + 1; });
  const cities = {}; live.forEach(x => { if (x.c) cities[x.c] = (cities[x.c] || 0) + 1; });
  const genres = {}; live.forEach(x => { if (x.g) genres[x.g] = (genres[x.g] || 0) + 1; });
  const artists = {}; data.filter(x => !x.d || x.d >= today).forEach(x => { artists[x.a] = artists[x.a] || { n: 0, b: false }; if (x.st === "confirmado" && !x.cx) artists[x.a].n++; else if (x.st === "boato") artists[x.a].b = true; });
  const names = Object.keys(artists).filter(n => artists[n].n || artists[n].b).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const groups = {}; names.forEach(n => { let L = slug(n)[0] || "#"; if (/\d/.test(L)) L = "#"; (groups[L] = groups[L] || []).push(n); });
  const body = [
    `<p>O Pago Pra Ver acompanha os shows internacionais anunciados no Brasil: hoje são ${live.length} datas confirmadas de ${new Set(live.map(x => x.a)).size} artistas. Escolha um mês, uma cidade, um gênero ou um artista.</p>`,
    `<h2 id="meses">Por mês</h2><div class="chips">${Object.entries(months).sort().map(([k, n]) => { const [y, m] = k.split("-").map(Number); return `<a href="/mes/${k}">${MES[m - 1]} ${y} <small>· ${n}</small></a>`; }).join("")}</div>`,
    `<h2 id="cidades">Por cidade</h2><div class="chips">${Object.entries(cities).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<a href="/cidade/${slug(c)}">${esc(c)} <small>· ${n}</small></a>`).join("")}</div>`,
    `<h2 id="generos">Por gênero</h2><div class="chips">${Object.entries(genres).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<a href="/genero/${slug(g)}">${esc(g)} <small>· ${n}</small></a>`).join("")}</div>`,
    `<h2 id="artistas">Artistas de A a Z</h2><div class="az">${Object.entries(groups).sort().map(([L, list]) => `<h3>${L.toUpperCase()}</h3><div class="chips">${list.map(n => `<a href="/artista/${slug(n)}">${esc(n)}${artists[n].n ? ` <small>· ${artists[n].n}</small>` : artists[n].b ? ` <small>· boato</small>` : ""}</a>`).join("")}</div>`).join("")}</div>`,
    `<h2>Guias dos locais</h2><p>Como chegar, voltar e onde ficar nos principais estádios e casas de show: <a href="/guias/">ver todos os guias</a>.</p>`
  ].join("\n");
  return page({
    title: `Shows internacionais no Brasil: agenda por mês, cidade, gênero e artista · Pago Pra Ver`,
    desc: `${live.length} shows internacionais confirmados no Brasil. Agenda por mês, por cidade, por gênero e por artista, com ingressos e status da venda.`,
    path: "/shows", h1: "Shows internacionais no Brasil", lead: `${live.length} datas confirmadas · atualizado todos os dias`,
    crumb: `<a href="/">Início</a> › Shows`, body
  });
}

export function sitemap(data) {
  const today = todayBR();
  const urls = ["/", "/shows", "/guias/", "/sobre", "/contato", "/privacidade.html", ...Object.values(GUIAS).map(g => `/guias/${g}.html`)];
  [...new Set(data.filter(x => (x.st === "confirmado" && !x.cx && x.d >= today) || (x.st === "boato" && (!x.d || x.d >= today))).map(x => slug(x.a)))].forEach(s => urls.push(`/artista/${s}`));
  [...new Set(data.filter(x => x.d >= today && x.c && x.st === "confirmado" && !x.cx).map(x => slug(x.c)))].forEach(s => urls.push(`/cidade/${s}`));
  [...new Set(data.filter(x => x.st === "confirmado" && !x.cx && x.d && x.d >= today).map(x => x.d.slice(0, 7)))].forEach(k => urls.push(`/mes/${k}`));
  [...new Set(data.filter(x => x.d >= today && x.g && x.st === "confirmado" && !x.cx).map(x => slug(x.g)))].forEach(s => urls.push(`/genero/${s}`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>`;
}

export function notFound() {
  return page({ title: "Página não encontrada · Pago Pra Ver", desc: "Página não encontrada.", path: "/shows", h1: "Não achamos essa página", lead: "", crumb: `<a href="/">Início</a>`, body: `<p>Talvez o show tenha saído da agenda. Veja <a href="/shows">todos os shows internacionais no Brasil</a>.</p>` });
}

export async function handlePages(url, env) {
  const p = url.pathname.replace(/\/+$/, "") || "/";
  const html = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
  if (p === "/sitemap.xml") return new Response(sitemap(await loadData(env)), { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (p === "/shows" || p === "/artistas") return html(hubPage(await loadData(env)));
  let m;
  if ((m = p.match(/^\/artista\/([a-z0-9-]+)$/))) { const h = artistPage(await loadData(env), m[1]); return h ? html(h) : html(notFound(), 404); }
  if ((m = p.match(/^\/cidade\/([a-z0-9-]+)$/))) { const h = cityPage(await loadData(env), m[1]); return h ? html(h) : html(notFound(), 404); }
  if ((m = p.match(/^\/genero\/([a-z0-9-]+)$/))) { const h = genrePage(await loadData(env), m[1]); return h ? html(h) : html(notFound(), 404); }
  if ((m = p.match(/^\/mes\/(\d{4}-\d{2})$/))) { const h = monthPage(await loadData(env), m[1]); return h ? html(h) : html(notFound(), 404); }
  return null;
}
