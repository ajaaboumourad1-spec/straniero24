// Genera il sito in dist/ dai file di contenuti/. Nessuna dipendenza: basta Node 20 o superiore.
//   node costruisci.mjs              sito completo in dist/
//   node costruisci.mjs --anteprima  tutto in una sola pagina, in anteprima/
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = dirname(fileURLToPath(import.meta.url));
const ANTEPRIMA = process.argv.includes('--anteprima');
const USCITA = join(RADICE, ANTEPRIMA ? 'anteprima' : 'dist');
const cfg = JSON.parse(readFileSync(join(RADICE, 'config.json'), 'utf8'));
const SITO = cfg.url.replace(/\/+$/, '');
const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
const LINGUE = ['it', 'ar'];
const altra = l => (l === 'it' ? 'ar' : 'it');
const dir = l => (l === 'ar' ? 'rtl' : 'ltr');

const T = {
  it: { salta: 'Vai al contenuto', cambia: 'العربية', leggi: 'Leggi l’articolo', agenda: 'Date da ricordare', ultimi: 'Ultimi articoli', cerca: 'Cerca negli articoli', vuoto: 'Nessun articolo trovato. Prova con un’altra parola.', due: 'Mostra anche l’arabo', uno: 'Mostra solo l’italiano', fonti: 'Fonti', nota: 'Informazioni generali, controllate alla data di pubblicazione. Non sostituiscono il parere di un avvocato, di un patronato o dell’ufficio competente.', auto: 'Articolo scritto con l’intelligenza artificiale e pubblicato in automatico, senza revisione umana. Prima di decidere, controlla le fonti qui sopra.', foto: 'Foto', crediti: 'Crediti delle foto', creditiTesto: 'Le foto sono ridimensionate e, dove serve, ritagliate. Illustrano il tema e non mostrano le persone di cui parla l’articolo.', altri: 'Leggi anche', chi: 'Chi siamo', privacy: 'Privacy e contatti', numeri: 'Numeri utili', menu: 'Temi', home: 'Prima pagina' },
  ar: { salta: 'انتقل إلى المحتوى', cambia: 'Italiano', leggi: 'اقرأ المقال', agenda: 'مواعيد مهمة', ultimi: 'أحدث المقالات', cerca: 'ابحث في المقالات', vuoto: 'لم نجد أي مقال. جرّب كلمة أخرى.', due: 'أظهر النص الإيطالي أيضًا', uno: 'أظهر العربية فقط', fonti: 'المصادر', nota: 'معلومات عامة تم التحقق منها في تاريخ النشر، ولا تغني عن استشارة محامٍ أو مكتب مساعدة (patronato) أو الجهة المختصة.', auto: 'كُتب هذا المقال بالذكاء الاصطناعي ونُشر تلقائيًا من دون مراجعة بشرية. راجع المصادر أعلاه قبل اتخاذ أي قرار.', foto: 'الصورة', crediti: 'حقوق الصور', creditiTesto: 'تم تصغير الصور وقصّها عند الحاجة. وهي توضح الموضوع ولا تُظهر الأشخاص الذين يتحدث عنهم المقال.', altri: 'اقرأ أيضًا', chi: 'من نحن', privacy: 'الخصوصية والتواصل', numeri: 'أرقام مفيدة', menu: 'المواضيع', home: 'الصفحة الأولى' },
};
// Parte della nota che non vale per gli articoli automatici, non controllati da una persona
const SEO = {
  it: { titolo: 'Straniero 24 | Permesso di soggiorno, lavoro e cittadinanza in Italia', desc: 'Notizie e guide per gli arabi in Italia, in italiano e in arabo: permesso di soggiorno, lavoro, cittadinanza, salute e scuola, con le fonti.', tema: t => `${t}: articoli e guide in italiano e in arabo per chi vive in Italia da straniero, con le fonti.` },
  ar: { titolo: 'سترانييرو 24 | الإقامة والعمل والجنسية في إيطاليا بالعربية', desc: 'أخبار وأدلة للعرب في إيطاليا بالعربية والإيطالية: تصريح الإقامة والعمل والجنسية والصحة والمدرسة، مع المصادر.', tema: t => `${t}: مقالات وأدلة بالعربية والإيطالية للأجانب المقيمين في إيطاليا، مع المصادر.` },
};
const NOTA_CONTROLLO = { it: ', controllate alla data di pubblicazione', ar: ' تم التحقق منها في تاريخ النشر' };
const NUMERI = [
  ['112', 'Emergenze', 'الطوارئ'],
  ['1522', 'Violenza e stalking, gratuito, 24 ore su 24', 'العنف والملاحقة، مجاني على مدار الساعة'],
  ['800 290 290', 'Tratta e sfruttamento, gratuito', 'الاتجار بالبشر والاستغلال، مجاني'],
];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
const blocchi = testo => testo.trim().split(/\n\s*\n/).map(b => {
  b = b.trim();
  if (b.startsWith('## ')) return { tipo: 'titolo', html: `<h2>${inline(b.slice(3))}</h2>` };
  if (b.startsWith('- ')) return { tipo: 'elenco', html: `<ul>${b.split(/\n(?=- )/).map(r => `<li>${inline(r.slice(2).replace(/\n/g, ' '))}</li>`).join('')}</ul>` };
  return { tipo: 'paragrafo', html: `<p>${inline(b.replace(/\n/g, ' '))}</p>` };
});
const data = (iso, l) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const giorno = (iso, l) => new Intl.DateTimeFormat(l === 'ar' ? 'ar-EG-u-nu-latn' : 'it-IT', { weekday: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const dataValida = s => /^\d{4}-\d{2}-\d{2}$/.test(s ?? '') && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().startsWith(s);

// Foto: quella indicata con "foto:" nell'articolo, altrimenti quella del tema
const FOTO = JSON.parse(readFileSync(join(RADICE, 'contenuti/foto.json'), 'utf8'));
const fotoDi = a => (a.foto ? a.foto : Object.hasOwn(FOTO, a.tema) ? a.tema : null);
const img = (k, l, misure, subito) => `<img src="${ANTEPRIMA ? '' : '../'}assets/foto/${k}-640.webp" srcset="${ANTEPRIMA ? '' : '../'}assets/foto/${k}-640.webp 640w, ${ANTEPRIMA ? '' : '../'}assets/foto/${k}-1280.webp 1280w" sizes="${misure}" width="1280" height="800" alt="${esc(FOTO[k]['alt_' + l])}"${subito ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const credito = (k, l) => { const f = FOTO[k]; return `${T[l].foto}: <bdi><a href="${esc(f.pagina)}">${esc(f.autore)}</a>, <a href="${esc(f.licenza_url)}">${esc(f.licenza)}</a>, Wikimedia Commons</bdi>`; };

function leggiArticolo(file) {
  const errore = m => { throw new Error(`${file}: ${m}`); };
  const testo = readFileSync(join(RADICE, 'contenuti/articoli', file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = testo.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? errore('manca l’intestazione tra due righe ---');
  const a = { fonti: [], slug: file.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '') };
  if (!/^[a-z0-9-]+$/.test(a.slug)) errore('nel nome usa solo lettere minuscole senza accenti, numeri e trattini');
  if (a.slug === 'index' || a.slug === 'chi-siamo' || a.slug === 'privacy' || a.slug === 'crediti' || a.slug.startsWith('tema-')) errore('nome riservato, scegline un altro');
  for (const riga of m[1].split('\n').filter(r => r.trim())) {
    const i = riga.indexOf(':');
    if (i < 0) errore(`riga non valida: ${riga}`);
    const k = riga.slice(0, i).trim(), v = riga.slice(i + 1).trim();
    if (k === 'fonte') {
      const [nome, url] = v.split(' | ');
      if (!nome || !/^https:\/\/\S+$/.test(url ?? '')) errore(`fonte non valida, scrivi "Nome | https://...": ${v}`);
      a.fonti.push({ nome, url });
    } else a[k] = v;
  }
  for (const k of ['titolo_it', 'titolo_ar', 'sommario_it', 'sommario_ar']) if (!a[k]) errore(`manca ${k}`);
  if (!dataValida(a.data)) errore('data non valida, usa AAAA-MM-GG');
  if (a.aggiornato && !dataValida(a.aggiornato)) errore('aggiornato non valido, usa AAAA-MM-GG');
  if (!Object.hasOwn(cfg.temi, a.tema ?? '')) errore(`tema sconosciuto: ${a.tema}. Temi: ${Object.keys(cfg.temi).join(', ')}`);
  if (a.foto && !Object.hasOwn(FOTO, a.foto)) errore(`foto sconosciuta: ${a.foto}. Foto disponibili: ${Object.keys(FOTO).join(', ')}`);
  if (!a.fonti.length) errore('serve almeno una fonte');
  const parti = m[2].split('<!-- AR -->');
  if (parti.length !== 2) errore('serve una sola riga <!-- AR --> tra italiano e arabo');
  [a.it, a.ar] = parti.map(blocchi);
  if (a.it.length !== a.ar.length || a.it.some((b, i) => b.tipo !== a.ar[i].tipo)) errore(`italiano e arabo devono avere gli stessi paragrafi, titoli ed elenchi (${a.it.length} blocchi contro ${a.ar.length})`);
  return a;
}

const tutti = readdirSync(join(RADICE, 'contenuti/articoli')).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(leggiArticolo);
const visti = new Set();
for (const a of tutti) { if (visti.has(a.slug)) throw new Error(`Due articoli hanno lo stesso nome: ${a.slug}`); visti.add(a.slug); }
const articoli = tutti.filter(a => a.data <= oggi).sort((a, b) => b.data.localeCompare(a.data) || (b.evidenza === 'si') - (a.evidenza === 'si') || a.slug.localeCompare(b.slug));
if (!articoli.length) throw new Error('Nessun articolo pubblicabile.');
const temi = Object.keys(cfg.temi).filter(t => articoli.some(a => a.tema === t));

// Link: pagine vere nel sito, ancore nell'anteprima. pag = 'index', slug, 'tema-x', 'chi-siamo'
const vai = (l, pag, da) => ANTEPRIMA ? `#${l}-${pag}` : (l === da ? '' : `../${l}/`) + `${pag}.html`;

const PANORAMA = `<svg viewBox="0 0 1440 390" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Il mare tra una città araba e una città italiana">
<defs><linearGradient id="mare" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6be0"/><stop offset="1" stop-color="#2b3bc4"/></linearGradient></defs>
<circle cx="720" cy="190" r="92" fill="#fff3df"/>
<path d="M0 210Q180 130 360 205T720 236T1080 205T1440 170V390H0Z" fill="#f0a08c"/>
<rect y="236" width="1440" height="154" fill="url(#mare)"/>
<path d="M650 250h140M672 266h96M690 284h60M664 306h112M700 330h44" stroke="#fff3df" stroke-width="5" stroke-linecap="round"/>
<g class="sx"><path d="M0 390V262H70V226H150V262H214V240H300V276H372V304H436Q470 350 480 390Z" fill="#fff"/>
<path d="M118 226h32v36h-32zM268 240h32v36h-32zM344 276h28v28h-28zM186 262h28v128h-28z" fill="#d6d3ec"/>
<path d="M226 240a37 42 0 0 1 74 0z" fill="#2a8c8c"/><path d="M272 201a37 42 0 0 1 28 39h-28z" fill="#1c6b70"/><path d="M263 184v16" stroke="#d93a22" stroke-width="5"/>
<path d="M84 262V84h54v178z" fill="#fff"/><path d="M118 84h20v178h-20z" fill="#d6d3ec"/><path d="M78 74h66v14H78zM96 74V40h30v34z" fill="#d93a22"/><path d="M111 14v28" stroke="#d93a22" stroke-width="5"/><circle cx="111" cy="20" r="6" fill="#d93a22"/>
<path d="M98 122a11 11 0 0 1 22 0v26H98zM98 178a11 11 0 0 1 22 0v26H98z" fill="#2b3bc4"/>
<path d="M20 390v-62a22 22 0 0 1 44 0v62zM236 390v-52a20 20 0 0 1 40 0v52zM390 390v-34a14 14 0 0 1 28 0v34z" fill="#2b3bc4"/><path d="M96 300h20v28H96zM140 300h20v28h-20zM312 312h18v26h-18z" fill="#2b3bc4"/></g>
<g class="dx"><path d="M960 390Q980 340 1010 312H1068V270H1150V236H1226V262H1310V222H1440V390Z" fill="#d93a22"/>
<path d="M1010 312h58v78h-58zM1150 236h76v154h-76zM1310 222h130v168h-130z" fill="#f6b066"/><path d="M1068 270h82v120h-82z" fill="#fff3df"/><path d="M1226 262h84v128h-84z" fill="#e8765a"/>
<path d="M1002 314l37-26 37 26zM1060 272l49-28 49 28zM1142 238l46-30 46 30zM1218 264l50-28 50 28zM1302 224l69-36 69 36z" fill="#a82a1a"/>
<path d="M1236 250V96h50v154z" fill="#fff3df"/><path d="M1268 96h18v154h-18z" fill="#e5c39f"/><path d="M1228 98l33-54 33 54z" fill="#a82a1a"/><path d="M1261 22v24M1253 30h16" stroke="#15183a" stroke-width="4"/><path d="M1248 128a10 10 0 0 1 20 0v28h-20z" fill="#15183a"/>
<path d="M1028 334h20v26h-20zM1088 296h18v26h-18zM1118 296h18v26h-18zM1166 262h18v28h-18zM1194 262h18v28h-18zM1246 290h18v28h-18zM1276 290h18v28h-18zM1334 252h22v32h-22zM1376 252h22v32h-22zM1334 312h22v32h-22zM1376 312h22v32h-22z" fill="#2b3bc4"/><path d="M1094 390v-32a16 16 0 0 1 32 0v32zM1172 390v-42a16 16 0 0 1 32 0v42z" fill="#15183a"/></g>
<g class="nave"><path d="M556 288h150l-20 34H580z" fill="#15183a"/><path d="M572 274h112v14H572z" fill="#fff"/><path d="M590 256h70v18h-70z" fill="#fff"/><path d="M618 234h18v22h-18z" fill="#d93a22"/><path d="M536 326h180" stroke="#aeb8ff" stroke-width="4" stroke-linecap="round"/></g>
</svg>`;

const scheda = (a, l) => `<article data-testo="${esc([a.titolo_it, a.titolo_ar, a.sommario_it, a.sommario_ar].join(' '))}">${fotoDi(a) ? `<a class="quadro" href="${vai(l, a.slug, l)}" tabindex="-1" aria-hidden="true">${img(fotoDi(a), l, '(max-width:700px) 92vw, 400px')}</a>` : ''}<p class="meta"><b>${esc(cfg.temi[a.tema][l])}</b> · <time datetime="${a.data}">${data(a.data, l)}</time></p><h3><a href="${vai(l, a.slug, l)}">${esc(a['titolo_' + l])}</a></h3><p>${esc(a['sommario_' + l])}</p></article>`;
const lista = (aa, l) => `<div class="lista">${aa.map(a => scheda(a, l)).join('')}</div>`;

function prima(l) {
  const [a, ...resto] = articoli, t = T[l], date = cfg.agenda.filter(e => e.data >= oggi).sort((x, y) => x.data.localeCompare(y.data)).slice(0, 4);
  return `<section class="hero"><div class="in"><div class="testo"><p class="meta">${esc(cfg.temi[a.tema][l])} · <time datetime="${a.data}">${data(a.data, l)}</time></p><h1><a href="${vai(l, a.slug, l)}">${esc(a['titolo_' + l])}</a></h1><p>${esc(a['sommario_' + l])}</p><a class="btn" href="${vai(l, a.slug, l)}">${t.leggi}</a></div>${fotoDi(a) ? `<a class="arco" href="${vai(l, a.slug, l)}" tabindex="-1" aria-hidden="true">${img(fotoDi(a), l, '(max-width:760px) 92vw, 460px', true)}</a>` : ''}</div>${PANORAMA}</section>
${date.length ? `<section class="agenda"><div class="in"><h2>${t.agenda}</h2><ul>${date.map(e => `<li data-data="${e.data}"><time datetime="${e.data}">${data(e.data, l)}</time>${giorno(e.data, l)}<br>${esc(e[l])}</li>`).join('')}</ul></div></section>` : ''}
${resto.length ? `<section class="in"><div class="top"><h2>${t.ultimi}</h2><label class="cerca" for="cerca-${l}">${t.cerca}<input type="search" id="cerca-${l}" autocomplete="off"></label></div>${lista(resto, l)}<p class="vuoto" role="status" hidden>${t.vuoto}</p></section>` : ''}`;
}
function articolo(a, l) {
  const t = T[l], o = altra(l), altri = [...articoli.filter(x => x !== a && x.tema === a.tema), ...articoli.filter(x => x.tema !== a.tema)].slice(0, 3);
  return `<div class="in"><article><div class="testa"><p class="meta"><a href="${vai(l, 'tema-' + a.tema, l)}">${esc(cfg.temi[a.tema][l])}</a> · <time datetime="${a.data}">${data(a.data, l)}</time></p><h1>${esc(a['titolo_' + l])}</h1><p class="som">${esc(a['sommario_' + l])}</p><button type="button" class="btn fronte" aria-pressed="false" data-due="${t.due}" data-uno="${t.uno}">${t.due}</button></div>${fotoDi(a) ? `<figure class="foto">${img(fotoDi(a), l, '(max-width:1240px) 92vw, 1160px', true)}<figcaption>${credito(fotoDi(a), l)}</figcaption></figure>` : ''}
<div class="pezzo">${a[l].map((b, i) => `<div class="par"><div>${b.html}</div><div class="alt" lang="${o}" dir="${dir(o)}">${a[o][i].html}</div></div>`).join('\n')}</div>
<div class="fonti"><h2>${t.fonti}</h2><ul>${a.fonti.map(f => `<li><a href="${esc(f.url)}" dir="auto">${esc(f.nome)}</a></li>`).join('')}</ul>${a.automatico === 'si' ? `<p class="auto">${t.auto}</p>` : ''}<p class="nota">${a.automatico === 'si' ? t.nota.replace(NOTA_CONTROLLO[l], '') : t.nota}</p></div></article>
${altri.length ? `<section class="altri"><h2>${t.altri}</h2>${lista(altri, l)}</section>` : ''}</div>`;
}
const chiSiamo = JSON.parse(readFileSync(join(RADICE, 'contenuti/chi-siamo.json'), 'utf8'));
const pagChi = l => `<div class="in"><div class="prosa"><h1>${T[l].chi}</h1>${blocchi(chiSiamo[l].join('\n\n')).map(b => b.html).join('')}${cfg.email ? `<p><a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></p>` : ''}</div></div>`;

// La pagina privacy esce solo quando config.json contiene titolare ed email
const PRIVACY = Boolean(cfg.titolare && cfg.email);
const privacy = JSON.parse(readFileSync(join(RADICE, 'contenuti/privacy.json'), 'utf8'));
const pagPrivacy = l => `<div class="in"><div class="prosa"><h1>${T[l].privacy}</h1>${blocchi(privacy[l].join('\n\n').replaceAll('{titolare}', () => cfg.titolare).replaceAll('{email}', () => cfg.email)).map(b => b.html).join('')}</div></div>`;
if (!PRIVACY) console.warn('Nota: mancano "titolare" o "email" in config.json, quindi la pagina privacy non viene pubblicata.');

const pagCrediti = l => `<div class="in"><div class="testa"><h1>${T[l].crediti}</h1><p>${T[l].creditiTesto}</p></div><div class="lista">${Object.keys(FOTO).map(k => `<figure class="cred">${img(k, l, '(max-width:700px) 92vw, 400px')}<figcaption>${esc(FOTO[k]['alt_' + l])}<br>${credito(k, l)}</figcaption></figure>`).join('')}</div></div>`;

const nomeHtml = l => esc(cfg.nome[l]).replace(/ 24$/, ' <b>24</b>');
const guscio = (l, pag, corpo) => {
  const t = T[l], o = altra(l), voce = (p, n) => `<a href="${vai(l, p, l)}"${p === pag ? ' aria-current="page"' : ''}>${n}</a>`;
  return `<a class="salta" href="#${ANTEPRIMA ? `${l}-${pag}` : 'contenuto'}">${t.salta}</a>
<header><div class="in"><a class="logo" href="${vai(l, 'index', l)}">${nomeHtml(l)}</a><nav aria-label="${t.menu}">${temi.map(x => voce('tema-' + x, esc(cfg.temi[x][l]))).join('')}${voce('chi-siamo', t.chi)}</nav><a class="lang" lang="${o}" hreflang="${o}" href="${vai(o, pag, l)}">${t.cambia}</a></div><div class="fregio"></div></header>
<main${ANTEPRIMA ? '' : ' id="contenuto"'}>${corpo}</main>
<footer><div class="fregio"></div><div class="in"><div><a class="logo" href="${vai(l, 'index', l)}">${nomeHtml(l)}</a><p>${esc(cfg.motto[l])}</p></div><div><h2>${t.numeri}</h2><ul>${NUMERI.map(n => `<li><b class="n" dir="ltr">${n[0]}</b><span>${n[l === 'it' ? 1 : 2]}</span></li>`).join('')}</ul></div><div><h2>${t.menu}</h2><ul>${temi.map(x => `<li>${voce('tema-' + x, esc(cfg.temi[x][l]))}</li>`).join('')}<li>${voce('chi-siamo', t.chi)}</li><li>${voce('crediti', t.crediti)}</li>${PRIVACY ? `<li>${voce('privacy', t.privacy)}</li>` : ''}</ul></div></div></footer>`;
};

const pagine = LINGUE.flatMap(l => [
  { l, pag: 'index', titolo: SEO[l].titolo, desc: SEO[l].desc, corpo: prima(l) },
  ...articoli.map(a => ({ l, pag: a.slug, a, titolo: `${a['titolo_' + l]} | ${cfg.nome[l]}`, desc: a['sommario_' + l], corpo: articolo(a, l) })),
  ...temi.map(x => ({ l, pag: 'tema-' + x, titolo: `${cfg.temi[x][l]} | ${cfg.nome[l]}`, desc: SEO[l].tema(cfg.temi[x][l]), corpo: `<div class="in"><div class="testa"><h1>${esc(cfg.temi[x][l])}</h1></div>${lista(articoli.filter(a => a.tema === x), l)}</div>` })),
  { l, pag: 'chi-siamo', titolo: `${T[l].chi} | ${cfg.nome[l]}`, desc: `${T[l].chi}. ${cfg.motto[l]}`, corpo: pagChi(l) },
  { l, pag: 'crediti', titolo: `${T[l].crediti} | ${cfg.nome[l]}`, desc: `${T[l].crediti}. ${cfg.motto[l]}`, corpo: pagCrediti(l) },
  ...(PRIVACY ? [{ l, pag: 'privacy', titolo: `${T[l].privacy} | ${cfg.nome[l]}`, desc: `${T[l].privacy}. ${cfg.motto[l]}`, corpo: pagPrivacy(l) }] : []),
]);

rmSync(USCITA, { recursive: true, force: true });
mkdirSync(USCITA, { recursive: true });
cpSync(join(RADICE, 'assets'), join(USCITA, 'assets'), { recursive: true });
const base = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';

if (ANTEPRIMA) {
  writeFileSync(join(USCITA, 'index.html'), `<!DOCTYPE html>
<html lang="it" dir="ltr"><head>${base}<title>Straniero 24</title><meta name="claude:search" content="Sito di notizie bilingue in italiano e arabo per chi vive in Italia: permesso di soggiorno, flussi, cittadinanza e salute. Si leggono gli articoli, si cambia lingua, si attiva il testo a fronte e si cerca tra i titoli. Grafica blu, albicocca e rossa con un panorama sul mare."><link rel="stylesheet" href="assets/stile.css"><style>.vista[hidden]{display:none}</style></head><body>
${pagine.map(p => `<div class="vista" data-v="${p.l}-${p.pag}" data-t="${esc(p.titolo)}" lang="${p.l}" dir="${dir(p.l)}"${p.l === 'it' && p.pag === 'index' ? '' : ' hidden'}>${guscio(p.l, p.pag, p.corpo).replaceAll('id="mare"', `id="mare-${p.l}"`).replaceAll('url(#mare)', `url(#mare-${p.l})`)}</div>`).join('\n')}
<script src="assets/sito.js"></script><script>{const vv=[...document.querySelectorAll('.vista')];const apri=()=>{const h=location.hash.slice(1),v=vv.find(x=>x.dataset.v===h)||vv[0];vv.forEach(x=>x.hidden=x!==v);document.documentElement.lang=v.lang;document.title=v.dataset.t;scrollTo(0,0)};addEventListener('hashchange',apri);apri()}</script></body></html>`);
} else {
  for (const p of pagine) {
    const file = `${p.l}/${p.pag}.html`, o = altra(p.l);
    const seo = SITO ? `<link rel="canonical" href="${SITO}/${file}">${LINGUE.map(x => `<link rel="alternate" hreflang="${x}" href="${SITO}/${x}/${p.pag}.html">`).join('')}<link rel="alternate" hreflang="x-default" href="${SITO}/it/${p.pag}.html"><meta property="og:site_name" content="${esc(cfg.nome[p.l])}"><meta property="og:locale" content="${p.l === 'ar' ? 'ar_AR' : 'it_IT'}"><link rel="alternate" type="application/rss+xml" title="${esc(cfg.nome[p.l])}" href="${SITO}/${p.l}/rss.xml"><meta property="og:url" content="${SITO}/${file}">` : '';
    const editore = { '@type': 'Organization', name: cfg.nome.it, ...(SITO && { url: `${SITO}/it/index.html`, logo: `${SITO}/assets/icona-180.png` }) };
    const dati = p.a ? [{ '@type': 'NewsArticle', headline: p.a['titolo_' + p.l], description: p.desc, datePublished: p.a.data, dateModified: p.a.aggiornato || p.a.data, inLanguage: p.l, articleSection: cfg.temi[p.a.tema][p.l], author: editore, publisher: editore, ...(SITO && { mainEntityOfPage: `${SITO}/${file}`, ...(fotoDi(p.a) && { image: [`${SITO}/assets/foto/${fotoDi(p.a)}-1280.webp`] }) }) },
      ...(SITO ? [{ '@type': 'BreadcrumbList', itemListElement: [[cfg.nome[p.l], 'index'], [cfg.temi[p.a.tema][p.l], 'tema-' + p.a.tema], [p.a['titolo_' + p.l], p.pag]].map(([name, x], n) => ({ '@type': 'ListItem', position: n + 1, name, item: `${SITO}/${p.l}/${x}.html` })) }] : [])]
      : p.pag === 'index' && SITO ? [{ '@type': 'WebSite', name: cfg.nome[p.l], alternateName: cfg.nome[altra(p.l)], url: `${SITO}/${file}`, inLanguage: p.l, publisher: editore }] : [];
    const ld = dati.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': dati }).replace(/</g, '\\u003c')}</script>` : '';
    mkdirSync(join(USCITA, p.l), { recursive: true });
    writeFileSync(join(USCITA, file), `<!DOCTYPE html>
<html lang="${p.l}" dir="${dir(p.l)}"><head>${base}<title>${esc(p.titolo)}</title><meta name="description" content="${esc(p.desc)}"><meta property="og:title" content="${esc(p.titolo)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:type" content="${p.a ? 'article' : 'website'}">${SITO ? `<meta property="og:image" content="${SITO}/assets/foto/${(p.a && fotoDi(p.a)) || 'copertina'}-og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}${seo}${cfg.google_verifica ? `<meta name="google-site-verification" content="${esc(cfg.google_verifica)}">` : ''}<link rel="icon" href="../assets/icona.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../assets/icona-180.png"><link rel="stylesheet" href="../assets/stile.css">${ld}</head><body>
${guscio(p.l, p.pag, p.corpo)}
<script src="../assets/sito.js"></script></body></html>`);
  }
  writeFileSync(join(USCITA, 'index.html'), `<!DOCTYPE html>
<html lang="it"><head>${base}<title>Straniero 24</title>${cfg.google_verifica ? `<meta name="google-site-verification" content="${esc(cfg.google_verifica)}">` : ''}${SITO ? `<link rel="canonical" href="${SITO}/it/index.html">` : ''}<link rel="icon" href="assets/icona.svg" type="image/svg+xml"><script>location.replace(((navigator.language||'').startsWith('ar')?'ar':'it')+'/index.html')</script></head><body><p><a href="it/index.html">Italiano</a> · <a href="ar/index.html" lang="ar">العربية</a></p></body></html>`);
  if (SITO) {
    writeFileSync(join(USCITA, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pagine.map(p => `<url><loc>${esc(`${SITO}/${p.l}/${p.pag}.html`)}</loc>${p.a ? `<lastmod>${p.a.aggiornato || p.a.data}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
    for (const l of LINGUE) writeFileSync(join(USCITA, l, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(cfg.nome[l])}</title><link>${SITO}/${l}/index.html</link><description>${esc(cfg.motto[l])}</description><language>${l}</language>${articoli.slice(0, 30).map(a => `<item><title>${esc(a['titolo_' + l])}</title><link>${SITO}/${l}/${a.slug}.html</link><guid>${SITO}/${l}/${a.slug}.html</guid><pubDate>${new Date(a.data + 'T06:00:00Z').toUTCString()}</pubDate><description>${esc(a['sommario_' + l])}</description></item>`).join('')}</channel></rss>\n`);
  } else console.warn('Nota: "url" è vuoto in config.json, quindi sitemap e RSS non sono stati creati.');
}
console.log(`${articoli.length} articoli pubblicati, ${tutti.length - articoli.length} programmati, ${pagine.length} pagine in ${USCITA}`);
