/* Cotizador Vector · app (PWA Android). Datos: archivo JSON generado por el Dashboard Vector (botón 📱 Datos Cotizador Android).
 * Los datos quedan solo en el teléfono (IndexedDB). Nada se envía a internet. */
(function () {
  'use strict';
  var C = window.CotCore, APPV = '1.4.0', NATIVO = !!(window.AndroidBridge && window.AndroidBridge.sharePdf);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var clp = C.clp, pc = C.pc, nf = C.nf;

  /* ───────── almacenamiento ───────── */
  var IDB = {
    db: null,
    open: function () { var self = this; return new Promise(function (ok, ko) { if (self.db) return ok(self.db); var r = indexedDB.open('cotizador-vector', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { self.db = r.result; ok(self.db); }; r.onerror = function () { ko(r.error); }; }); },
    get: function (k) { return this.open().then(function (db) { return new Promise(function (ok, ko) { var q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ko(q.error); }; }); }); },
    set: function (k, v) { return this.open().then(function (db) { return new Promise(function (ok, ko) { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = function () { ok(); }; tx.onerror = function () { ko(tx.error); }; }); }); },
    del: function (k) { return this.open().then(function (db) { return new Promise(function (ok) { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = function () { ok(); }; }); }); }
  };
  var LS = 'cotvec:state:v1';
  var S = { pkg: null, tab: 'cli', cliId: null, lines: [], hdr: null, manual: {}, aj: { emisor: '', cargo: '', fono: '', mail: '', vista: 'gerencia', nextNum: 1 }, hist: [], qCli: '', qSku: '', edit: null, verTodosCli: false };
  function newHdr() { return { num: String(S.aj.nextNum || 1), validez: 7, oc: '', glosa: '', dG: 0, fid: false, contado: false, vend: '', creada: Date.now() }; }
  function save() { try { localStorage.setItem(LS, JSON.stringify({ tab: S.tab, cliId: S.cliId, lines: S.lines, hdr: S.hdr, manual: S.manual, aj: S.aj })); } catch (e) { } }
  function load() { try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o) { S.tab = o.tab || 'cli'; S.cliId = o.cliId || null; S.lines = o.lines || []; S.hdr = o.hdr || null; S.manual = o.manual || {}; S.aj = Object.assign(S.aj, o.aj || {}); } } catch (e) { } if (!S.hdr) S.hdr = newHdr(); }

  /* ───────── datos ───────── */
  var IX = { cli: [], sku: [], cliById: {} };
  function setPkg(pkg) {
    S.pkg = pkg; C.setPkg(pkg); IX.cli = []; IX.sku = []; IX.cliById = {};
    (pkg.clientes || []).forEach(function (c) { c._k = C.norm([c.nom, c.rut, C.rutFmt(c.rut), c.cod, c.com, c.ciu, c.ven].join(' ')); IX.cli.push(c); IX.cliById[c.id] = c; });
    Object.keys(pkg.skus || {}).forEach(function (k) { var s = pkg.skus[k]; IX.sku.push({ sku: k, s: s, _k: C.norm(k + ' ' + s.d + ' ' + s.sg + ' ' + s.g) }); });
    IX.sku.sort(function (a, b) { return ((b.s.r90 || {}).q || 0) - ((a.s.r90 || {}).q || 0); });
    if (S.cliId && !IX.cliById[S.cliId]) S.cliId = null;
  }
  function isG() { return S.pkg && S.pkg.perfil === 'gerencia' && S.aj.vista !== 'vendedor'; }
  function cli() { return S.cliId ? IX.cliById[S.cliId] || null : null; }
  function lpCli() { var c = cli(); return c ? c.lp : 'l1'; }
  function ucCli() { var c = cli(); return c && S.pkg && S.pkg.uc ? S.pkg.uc[c.id] || null : null; }
  function ctx() { return { pkg: S.pkg, manual: S.manual, dG: +S.hdr.dG || 0 }; }
  function calc() { var R = S.lines.map(function (l) { return C.linea(l, ctx()); }), t = C.totales(R); return { R: R, t: t }; }
  function vendSel() { var c = cli(), v = S.hdr.vend || (c && c.ven) || ''; return v && S.pkg && S.pkg.vend && S.pkg.vend[v] ? v : ''; }

  function buscar(arr, q, n) { q = C.norm(q); if (!q) return []; var tk = q.split(' ').filter(Boolean), out = []; for (var i = 0; i < arr.length && out.length < (n || 40); i++) { var k = arr[i]._k, ok = true; for (var j = 0; j < tk.length; j++) if (k.indexOf(tk[j]) < 0) { ok = false; break; } if (ok) out.push(arr[i]); } return out; }

  /* ───────── utilidades UI ───────── */
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  function clsB(c) { return c ? '<span class="cls ' + c + '">' + c + '</span>' : '<span class="cls x">·</span>'; }
  function mgS(x) { if (x == null) return '<span class="mut">—</span>'; return '<span class="b ' + (x < C.cfg.piso ? 'bad' : 'ok') + '">' + pc(x) + '</span>'; }
  function kpi(k, v, s, col) { return '<div class="kpi" style="border-left-color:' + (col || 'var(--blue2)') + '"><div class="k">' + k + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>'; }
  function al(a) { return '<div class="al l' + a[0] + '">' + esc(a[1]) + '</div>'; }
  function fechaHoy() { var x = new Date(); return ('0' + x.getDate()).slice(-2) + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + x.getFullYear(); }
  function rutTxt(c) { return c.rut && String(c.rut).length >= 7 ? C.rutFmt(c.rut) : (c.rut || c.id); }

  function header() {
    var p = S.pkg, ch = $('#hchip'), sub = $('#hsub'); var hcN = $('#hcotn'); if (hcN) hcN.textContent = S.lines.length;
    if (!p) { ch.className = 'chip'; ch.textContent = 'sin datos'; sub.textContent = 'Grupo Vector · carga el archivo de datos'; return; }
    ch.className = 'chip ' + (isG() ? 'g' : 'v'); ch.textContent = isG() ? 'Gerencia' : 'Vendedor' + (p.vendedor ? ' · ' + p.vendedor.split(' ')[0] : '');
    sub.textContent = 'Datos ' + (p.generado || '').slice(0, 10).split('-').reverse().join('-') + ' · ' + (p.dashboard || '');
    var b = $('#nbadge'); b.hidden = !S.lines.length; b.textContent = S.lines.length; var hc = $('#hcotn'); if (hc) hc.textContent = S.lines.length;
    document.querySelectorAll('nav button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-tab') === S.tab); });
  }
  function render() { header(); var v = $('#view'); if (!S.pkg && S.tab !== 'mas') { v.innerHTML = sinDatos(); return; } v.innerHTML = ({ cli: vCli, sku: vSku, cot: vCot, mas: vMas }[S.tab] || vCli)(); }
  function sinDatos() { return '<div class="card"><h2>Bienvenido</h2><p>Carga el archivo de datos que genera el <b>Dashboard Vector</b> (Cotizador → <b>📱 Datos Cotizador Android</b>). Queda guardado solo en este teléfono.</p><button class="btn w" data-act="cargar">📂 Cargar archivo de datos</button><p class="mut" style="font-size:12px">Perfil Gerencia: con costos y margen. Perfil Vendedor: sin costos (clase ABCD).</p></div>'; }

  /* ───────── CLIENTE ───────── */
  function irCot() { return S.lines.length ? '<button class="btn dark w" data-tab="cot" style="margin-bottom:10px">🧾 Ver cotización · ' + S.lines.length + ' línea' + (S.lines.length > 1 ? 's' : '') + ' · ' + clp(calc().t.neto) + '</button>' : ''; }
  function vCli() {
    var c = cli(), h = irCot() + '<div class="card"><div class="row"><input id="qCli" placeholder="Buscar cliente: nombre, RUT, comuna, vendedor…" value="' + esc(S.qCli) + '" autocomplete="off">' + (c ? '<button class="btn sec sm" data-act="cliQuitar">Quitar</button>' : '') + '</div><div id="cliRes" class="list"></div></div>';
    if (c) h += cliCard(c); else h += '<div class="empty">Elige un cliente para usar su lista de precios (LP01 / LP07), su deuda y su última compra.<br>También puedes cotizar sin cliente.</div>';
    return h;
  }
  function cliRes() {
    var box = $('#cliRes'); if (!box) return; var R = buscar(IX.cli, S.qCli, 40);
    box.innerHTML = !S.qCli ? '' : R.length ? R.map(function (c) { var d = c.deu; return '<div class="it" data-act="cliSel" data-id="' + esc(c.id) + '"><div class="grow"><div class="t">' + esc(c.nom) + '</div><div class="s">' + esc(rutTxt(c)) + ' · ' + esc(c.com || c.reg || '—') + ' · ' + esc(c.ven || 'sin vendedor') + '</div></div>' + (d && d.v > 0 ? '<span class="pill bad">vencido ' + clp(d.v) + '</span>' : '') + '<span class="pill">' + C.LISTAS[c.lp] + '</span></div>'; }).join('') : '<div class="empty">Sin resultados</div>';
  }
  function cliCard(c) {
    var d = c.deu, uc = ucCli() || {}, ks = Object.keys(uc).sort(function (a, b) { return uc[b][0] - uc[a][0]; }), y = S.pkg.anio, g = isG();
    var h = '<div class="card"><h2>' + esc(c.nom) + '</h2><div class="kpis">' +
      kpi('RUT', esc(rutTxt(c)), esc([c.dir, c.com, c.ciu].filter(Boolean).join(', ') || c.reg || '')) + kpi('Lista de precios', C.LISTAS[c.lp], esc(c.lpn || ''), 'var(--teal)') +
      kpi('Vendedor', esc(c.ven || '—'), esc(c.cond || '')) + kpi('Deuda vencida', d ? clp(d.v) : 'sin datos', d ? 'total ' + clp(d.t) + (d.dm ? ' · mora máx. ' + d.dm + ' d' : '') : 'carga Cobranza en el dashboard', d && d.v > 0 ? 'var(--bad)' : 'var(--ok)') +
      kpi('Última compra', C.fecha(c.last), ks.length + ' SKU comprados en ' + y, '#64748b') + '</div>';
    if (d && d.v > 0) h += al([3, 'Tiene deuda vencida: no aplica descuento por política (condición no negociable).']);
    if (!c.act) h += al([2, 'Cliente marcado inactivo o bloqueado en la Cartera.']);
    h += '</div>';
    if (ks.length) {
      var lim = S.verTodosCli ? ks.length : 30;
      h += '<div class="card"><h2>Precios de última compra ' + y + '</h2><div class="list">' +
        ks.slice(0, lim).map(function (k) { var a = uc[k], s = S.pkg.skus[k] || {}, pl = C.precioLista(s, c.lp), mg = a[5] != null && a[3] > 0 ? 1 - a[5] / a[3] : null;
          return '<div class="it" data-act="skuOpen" data-sku="' + esc(k) + '" data-pr="' + a[3] + '"><div>' + clsB(s.ab) + '</div><div class="grow"><div class="t">' + esc(s.d || k) + '</div><div class="s">' + esc(k) + ' · ' + C.fecha(a[0]) + ' · F ' + esc(a[1]) + ' · ' + nf(a[2]) + ' ' + esc(s.um || '') + '</div>' +
            '<div class="s">' + (g ? 'costo ' + (a[5] != null ? clp(a[5]) : '—') + ' · mg ' + mgS(mg) + ' · ' : '') + 'lista hoy ' + (pl ? clp(pl) + ' <span class="' + (a[3] < pl ? 'warn' : 'ok') + '">(' + (a[3] / pl - 1 >= 0 ? '+' : '') + pc(a[3] / pl - 1) + ')</span>' : '—') + '</div></div><div class="r"><div class="b">' + clp(a[3]) + '</div><div class="s mut">＋ cotizar</div></div></div>'; }).join('') +
        '</div>' + (ks.length > lim ? '<button class="btn sec w" style="margin-top:8px" data-act="cliTodos">Ver los ' + ks.length + ' SKU</button>' : '') + '</div>';
    }
    return h;
  }

  /* ───────── PRODUCTO ───────── */
  function vSku() { return irCot() + '<div class="card"><input id="qSku" placeholder="Buscar SKU o descripción: rombo 1,5, alambre púa, 120271…" value="' + esc(S.qSku) + '" autocomplete="off"><div class="mut" style="font-size:12px;margin-top:6px">' + (cli() ? 'Precios en ' + C.LISTAS[lpCli()] + ' para ' + esc(cli().nom) : 'Sin cliente: precios en LP01') + '</div></div><div class="card list" id="skuRes"></div>'; }
  function skuRes() {
    var box = $('#skuRes'); if (!box) return; var R = S.qSku ? buscar(IX.sku, S.qSku, 60) : IX.sku.slice(0, 25), lp = lpCli(), uc = ucCli() || {};
    box.innerHTML = (S.qSku ? '' : '<div class="k" style="margin-bottom:4px">Más vendidos (90 días)</div>') + (R.length ? R.map(function (x) { var s = x.s, pl = C.precioLista(s, lp), st = s.st;
      return '<div class="it" data-act="skuOpen" data-sku="' + esc(x.sku) + '"><div>' + clsB(s.ab) + '</div><div class="grow"><div class="t">' + esc(s.d) + '</div><div class="s">' + esc(x.sku) + ' · ' + esc(s.um) + ' · disp. ' + (st ? '<b class="' + (st.d > 0 ? 'ok' : 'bad') + '">' + nf(st.d) + '</b>' : '—') + (uc[x.sku] ? ' · <span class="ok">compró ' + clp(uc[x.sku][3]) + '</span>' : '') + '</div></div><div class="r"><div class="b">' + (pl ? clp(pl) : '<span class="warn">sin lista</span>') + '</div><div class="s mut">' + C.LISTAS[lp] + '</div></div></div>'; }).join('') : '<div class="empty">Sin resultados</div>');
  }
  /* ficha del producto + formulario de línea */
  function openSku(sku, idx, pr) {
    var l = idx != null && idx >= 0 ? S.lines[idx] : null;
    S.edit = l ? { sku: l.sku, q: l.q, lp: l.lp, d: l.d || 0, pr: l.pr || 0, idx: idx, modo: 'um' } : { sku: sku, q: 1, lp: lpCli(), d: 0, pr: +pr > 0 ? +pr : 0, idx: -1, modo: 'um' };
    var s = S.pkg.skus[S.edit.sku]; if (!l && s && s.pal && s.pal.u > 0 && s.um !== 'UN') { /* sugerencia: 1 pallet visible, cantidad 1 */ }
    renderSheet(); $('#sheet').classList.add('on'); var sb = $('#sheet .body'); if (sb) sb.scrollTop = 0;
  }
  function closeSheet() { $('#sheet').classList.remove('on'); S.edit = null; }
  function renderSheet() {
    var E = S.edit; if (!E) return; var s = S.pkg.skus[E.sku] || null, g = isG(), c = cli(), uc = ucCli() || {}, a = uc[E.sku], k = s && s.uk, st = s && s.st, pal = s && s.pal;
    var r = C.linea(E, ctx()), y = S.pkg.anio;
    var h = '<div class="top"><button class="btn sec sm" data-act="sheetClose">←</button><div class="grow">' + esc(E.sku) + ' · ' + esc(s ? s.d : 'SKU sin datos') + '</div>' + clsB(s && s.ab) + '</div><div class="body">';
    if (!s) h += al([2, 'Este SKU no viene en el archivo de datos. Puedes cotizarlo con precio manual.']);
    else {
      h += '<div class="card"><h2>Precios</h2><div class="kpis">' + ['l1', 'l7', 'lb', 'lc'].filter(function (x) { return +s[x] > 0; }).map(function (x) { return kpi(C.LISTAS[x] + (x === lpCli() && c ? ' · cliente' : ''), clp(s[x]), x === E.lp ? 'en uso' : '', x === E.lp ? 'var(--teal)' : '#94a3b8'); }).join('') +
        (s.ab ? kpi('Clase catálogo', s.ab, C.CLASE_TXT[s.ab] || '', 'var(--' + s.ab + ')') : '') + '</div>' + (!(+s.l1 > 0) ? al([2, 'Precio de lista pendiente: ingresa el precio manual.']) : '') + '</div>';
      h += '<div class="card"><h2>Stock</h2><div class="kpis">' + (st ? kpi('Disponible', nf(st.d) + ' ' + esc(s.um), 'físico ' + nf(st.s) + ' · reservado ' + nf(st.r), st.d > 0 ? 'var(--ok)' : 'var(--bad)') + kpi('En OC', nf(st.oc), st.eta ? 'ETA ' + esc(st.eta) : 'sin ETA', '#7c3aed') : kpi('Stock', 'sin datos', 'carga Stock en el dashboard', '#94a3b8')) +
        (s.r90 ? kpi('Rotación', nf(s.r90.q / 3) + ' /mes', s.r90.cli + ' clientes en 90 días', '#64748b') : '') + (pal ? kpi('Pallet', nf(pal.u, 2) + ' ' + esc(s.um), nf(pal.b, 2) + ' bultos × ' + nf(pal.m, 2), '#7c3aed') : '') + '</div></div>';
      h += '<div class="card"><h2>Última compra ' + y + '</h2><div class="kpis">' + (c ? (a ? kpi('Cliente · ' + C.fecha(a[0]), clp(a[3]), 'Factura ' + esc(a[1]) + ' · ' + nf(a[2]) + ' ' + esc(s.um) + (g && a[5] != null ? ' · costo ' + clp(a[5]) + ' · mg ' + pc(1 - a[5] / a[3]) : ''), 'var(--teal)') : kpi('Cliente', 'sin compra ' + y, '', '#94a3b8')) : '') +
        (k ? kpi('Compañía · ' + C.fecha(k[0]), clp(k[3]), 'Factura ' + esc(k[1]) + ' · ' + esc(k[4] || '') + (g && k[5] != null ? ' · costo ' + clp(k[5]) + ' · mg ' + pc(1 - k[5] / k[3]) : ''), '#64748b') : kpi('Compañía', 'sin venta ' + y, '', '#94a3b8')) + '</div></div>';
      if (g) h += '<div class="card"><h2>Costo y piso</h2><div class="kpis">' + kpi('Costo base', s.c ? clp(s.c) : '—', 'real 90d ' + clp(s.ct || null) + ' · reposición ' + clp(s.cr || null), '#475569') + kpi('Costo inventario', s.ci ? clp(s.ci) : '—', 'planta ' + clp(s.cp || null), '#475569') +
        kpi('Precio piso ' + Math.round(C.cfg.piso * 100) + '%', clp(r.piso), r.c != null ? 'margen a lista ' + pc(r.pl > 0 ? 1 - r.c / r.pl : null) : 'sin costo', 'var(--warn)') + '</div>' +
        '<div class="row" style="margin-top:8px"><div class="grow"><label class="f">Costo manual / nuevo costo</label><input type="number" inputmode="decimal" id="eCosto" placeholder="' + (s.c ? nf(s.c) : 'pendiente') + '" value="' + (S.manual[E.sku] || '') + '"></div>' + (S.manual[E.sku] ? '<button class="btn sec sm" data-act="costoQuitar" style="margin-top:16px">Quitar</button>' : '') + '</div></div>';
    }
    // formulario
    var palOn = pal && pal.u > 0;
    h += '<div class="card"><h2>Línea de cotización</h2><div class="grid2"><div><label class="f">Lista</label><select id="eLp">' + ['l1', 'l7', 'lb', 'lc'].filter(function (x) { return !s || +s[x] > 0 || x === E.lp; }).map(function (x) { return '<option value="' + x + '"' + (x === E.lp ? ' selected' : '') + '>' + C.LISTAS[x] + (s && +s[x] > 0 ? ' · ' + clp(s[x]) : '') + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f">Cantidad' + (palOn ? ' · <span class="seg" style="display:inline-flex;padding:1px;vertical-align:middle"><button data-act="modo" data-m="um" class="' + (E.modo === 'um' ? 'on' : '') + '" style="padding:1px 8px">' + esc(s.um || 'UM') + '</button><button data-act="modo" data-m="pal" class="' + (E.modo === 'pal' ? 'on' : '') + '" style="padding:1px 8px">Pallet</button></span>' : '') + '</label>' +
      '<input type="number" inputmode="decimal" id="eQ" value="' + (E.modo === 'pal' && palOn ? +(E.q / pal.u).toFixed(3) : E.q) + '"></div>' +
      '<div><label class="f">Descuento %</label><input type="number" inputmode="decimal" id="eD" value="' + (E.d || '') + '" placeholder="0"></div><div><label class="f">Precio manual (manda)</label><input type="number" inputmode="decimal" id="eP" value="' + (E.pr || '') + '" placeholder="' + (r.pl ? nf(r.pl) : 'requerido') + '"></div></div>' +
      (palOn ? '<div class="mut" style="font-size:12px;margin-top:6px">1 pallet = ' + nf(pal.u, 2) + ' ' + esc(s.um) + ' · ' + nf(r.q, 2) + ' ' + esc(s.um) + ' = <b>' + nf(r.nPal, 2) + ' pallets</b> <button class="btn sec sm" data-act="pal" data-n="1">1 pal.</button> <button class="btn sec sm" data-act="pal" data-n="2">2</button> <button class="btn sec sm" data-act="pal" data-n="5">5</button></div>' : '') +
      '<div id="ePrev">' + prevHTML(r) + '</div></div>';
    h += '</div><div class="foot">' + (E.idx >= 0 ? '<button class="btn bad" data-act="lineDel" data-i="' + E.idx + '">Eliminar</button>' : '') + '<button class="btn ok grow" data-act="lineSave">' + (E.idx >= 0 ? 'Guardar cambios' : '＋ Agregar a la cotización') + '</button></div>';
    var ob = $('#sheet .body'), st = ob ? ob.scrollTop : 0; $('#sheet').innerHTML = h; var nb = $('#sheet .body'); if (nb) nb.scrollTop = st;
  }
  function prevHTML(r) {
    var g = isG(), a = (ucCli() || {})[r.sku], k = r.s && r.s.uk, ref = a || k;
    var h = '<div class="kpis" style="margin-top:10px">' + kpi('Precio', clp(r.p), r.dEf != null ? 'dcto ' + pc(r.dEf) + ' vs lista' : '', 'var(--blue2)') + kpi('Subtotal', clp(r.neto), nf(r.q, 2) + ' ' + esc(r.um), 'var(--navy)');
    if (g) h += kpi('Margen', r.mg != null ? pc(r.mg) : '—', r.mgM != null ? clp(r.mgM) + ' · clase ' + (r.clase || '—') : 'sin costo', r.mg == null ? '#94a3b8' : r.mg < C.cfg.piso ? 'var(--bad)' : 'var(--ok)');
    else h += kpi('Clase', r.claseSku || '—', C.CLASE_TXT[r.claseSku] || '', r.claseSku ? 'var(--' + r.claseSku + ')' : '#94a3b8');
    if (ref && ref[3] > 0) h += kpi('vs última compra', (r.p / ref[3] - 1 >= 0 ? '+' : '') + pc(r.p / ref[3] - 1), (a ? 'cliente ' : 'compañía ') + clp(ref[3]) + ' · ' + C.fecha(ref[0]), '#64748b');
    h += '</div>'; r.A.forEach(function (x) { if (g || !/piso|margen|costo/i.test(x[1])) h += al(x); });
    return h;
  }
  function readSheet() { var E = S.edit, s = S.pkg.skus[E.sku], pal = s && s.pal; var q = parseFloat(($('#eQ') || {}).value) || 0; E.q = E.modo === 'pal' && pal && pal.u > 0 ? Math.round(q * pal.u * 1000) / 1000 : q; E.lp = ($('#eLp') || {}).value || E.lp; E.d = parseFloat(($('#eD') || {}).value) || 0; E.pr = parseFloat(($('#eP') || {}).value) || 0; }

  /* ───────── COTIZACIÓN ───────── */
  function vCot() {
    var c = cli(), H = S.hdr, X = calc(), R = X.R, t = X.t, g = isG(), dv = c && c.deu ? c.deu.v : 0;
    var h = '<div class="grid2" style="margin-bottom:10px"><button class="btn ok" data-act="nueva">🆕 Nueva cotización</button><button class="btn sec" data-act="guardar"' + (R.length ? '' : ' disabled') + '>💾 Guardar</button></div><div class="card"><div class="row wrap"><div class="grow"><div class="k">Cotización N°</div><div class="v">' + esc(H.num) + '</div></div><div class="grow"><div class="k">Cliente</div><div class="b" style="font-size:14px">' + (c ? esc(c.nom) : '<span class="warn">sin cliente</span>') + '</div><div class="mut" style="font-size:12px">' + (c ? [C.LISTAS[c.lp], c.ven].filter(Boolean).map(esc).join(' · ') : '') + '</div></div></div>' +
      '<div class="grid3" style="margin-top:8px"><div><label class="f">Validez (días)</label><input type="number" id="hVal" value="' + esc(H.validez) + '"></div><div><label class="f">OC cliente</label><input id="hOc" value="' + esc(H.oc) + '"></div><div><label class="f">Dcto. global %</label><input type="number" inputmode="decimal" id="hDg" value="' + (H.dG || '') + '" placeholder="0"></div></div>' +
      '<label class="f" style="margin-top:8px">Observaciones</label><textarea id="hGl" rows="2">' + esc(H.glosa) + '</textarea></div>';
    if (!R.length) return h + '<div class="empty">Agrega productos desde <b>Producto</b> o desde la última compra del cliente.</div>' + botones(false);
    h += '<div class="card"><h2>Líneas (' + R.length + ')</h2>' + R.map(function (r, i) {
      var pills = (r.nPal && r.nPal >= 0.5 ? '<span class="pill">' + nf(r.nPal, 2) + ' pallets</span>' : '') + (r.falta > 0 ? '<span class="pill bad">falta stock ' + nf(r.falta) + '</span>' : '') + (r.manualC ? '<span class="pill warn">costo manual</span>' : '') + (r.bajoPiso && g ? '<span class="pill bad">bajo piso</span>' : '');
      return '<div class="ln w' + (g ? r.worst : Math.min(r.worst, r.claseSku === 'D' ? 3 : 1)) + '" data-act="lineEdit" data-i="' + i + '"><div class="row"><div>' + clsB(g ? r.clase || r.claseSku : r.claseSku) + '</div><div class="grow"><div class="t b" style="font-size:14px">' + esc(r.desc || r.sku) + '</div><div class="mut" style="font-size:12px">' + esc(r.sku) + ' · ' + C.LISTAS[r.lp] + (r.dEf > 0.0005 ? ' · dcto ' + pc(r.dEf) : '') + '</div></div><div class="r"><div class="b">' + clp(r.neto) + '</div><div class="mut" style="font-size:12px">' + nf(r.q, 2) + ' × ' + clp(r.p) + '</div>' + (g ? '<div style="font-size:12px">' + mgS(r.mg) + '</div>' : '') + '</div></div>' + (pills ? '<div>' + pills + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    var bruto = R.reduce(function (s, r) { return s + r.q * r.p0; }, 0);
    h += '<div class="card"><h2>Totales</h2><div class="tot"><span>Neto</span><b>' + clp(bruto) + '</b></div>' + (+H.dG > 0 ? '<div class="tot"><span>Dcto. global ' + nf(+H.dG, 1) + '%</span><b class="warn">-' + clp(bruto - t.neto) + '</b></div><div class="tot"><span>Neto con descuento</span><b>' + clp(t.neto) + '</b></div>' : '') +
      '<div class="tot"><span>IVA ' + Math.round(C.cfg.iva * 100) + '%</span><b>' + clp(t.iva) + '</b></div><div class="tot big"><span>Total</span><span>' + clp(t.total) + '</span></div></div>';
    // margen de la cotización
    if (g) {
      h += '<div class="card"><h2>Margen de la cotización</h2><div class="kpis">' + kpi('Margen mix', pc(t.mg), 'clase ' + (t.clase || '—') + ' · piso ' + Math.round(C.cfg.piso * 100) + '%', t.mg == null ? '#94a3b8' : t.mg < C.cfg.piso ? 'var(--bad)' : 'var(--ok)') + kpi('Margen $', clp(t.mgM), 'costo ' + clp(t.costo)) +
        kpi('Cedido vs lista', clp(t.ceded), 'descuentos', 'var(--warn)') + kpi('Dcto. adicional máx.', t.dctoMax == null ? '—' : pc(t.dctoMax), 'sin bajar del piso', 'var(--teal)') + '</div>' + mixBar(t.mix) + '</div>';
    } else h += '<div class="card"><h2>Mix ABCD de la cotización</h2>' + mixBar(t.mixSku) + '<div class="mut" style="font-size:12px;margin-top:6px">A Prioridad · B Desarrollo · C Complementaria (precio lista) · D Controlada (requiere autorización)</div></div>';
    // política de descuento
    var pol = C.dctoPolitica(C.totales(S.lines.map(function (l) { return C.linea(l, { pkg: S.pkg, manual: S.manual, dG: 0 }); })), { fid: H.fid, contado: H.contado, vencida: dv });
    h += '<div class="card"><h2>Descuento por política</h2><div class="row wrap"><label class="row" style="gap:6px"><input type="checkbox" id="hFid" ' + (H.fid ? 'checked' : '') + ' style="width:auto"> Fidelidad (2 de 3 meses)</label><label class="row" style="gap:6px"><input type="checkbox" id="hCont" ' + (H.contado ? 'checked' : '') + ' style="width:auto"> Pago contado (transferencia)</label></div>' +
      '<div class="row" style="margin-top:8px"><div class="grow"><div class="k">Sugerido</div><div class="v">' + nf(pol.pct, 1) + '%</div><div class="mut" style="font-size:12px">tramo ' + pol.base + '%' + (pol.fid ? ' +1' : '') + (pol.cont ? ' +2' : '') + ' · máx. 13%</div></div><button class="btn sec sm" data-act="polAplicar" data-p="' + pol.pct + '">Aplicar como dcto. global</button></div>' + pol.msgs.filter(function (m) { return g || !/mix|piso|costo/i.test(m); }).map(function (m) { return al([2, m]); }).join('') + '</div>';
    // autorización
    h += '<div class="card"><h2>Autorización</h2>' + C.autorizacion(t, R, g ? 'gerencia' : 'vendedor').map(al).join('') + '</div>';
    // margen del vendedor
    var vs = vendSel(), vlist = Object.keys((S.pkg && S.pkg.vend) || {}).sort();
    if (vlist.length) {
      var vi = vs ? C.vendImpacto(S.pkg.vend[vs], t) : null;
      h += '<div class="card"><h2>' + (g ? 'Margen del vendedor' : 'Avance del vendedor') + '</h2><select id="hVend"><option value="">— vendedor —</option>' + vlist.map(function (v) { return '<option' + (v === vs ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select>';
      if (vi) {
        h += '<div class="kpis" style="margin-top:8px">' + kpi('Venta del mes', clp(vi.venta), vi.meta ? 'meta ' + clp(vi.meta) + ' · ' + pc(vi.pctMeta) : 'sin meta') + kpi('Con esta cotización', clp(vi.ventaN), vi.meta ? pc(vi.pctMetaN) + ' de la meta' : '', 'var(--teal)');
        if (g && vi.mg != null) h += kpi('Margen del mes', pc(vi.mg), 'margen $ ' + clp(vi.mgM), vi.mg < C.cfg.piso ? 'var(--bad)' : 'var(--ok)') + kpi('Margen con cotización', pc(vi.mgN), (vi.dPts >= 0 ? '+' : '') + nf(vi.dPts, 1) + ' pts · ' + clp(vi.mgMN), vi.mgN < C.cfg.piso ? 'var(--bad)' : 'var(--ok)') + kpi('Año', clp(vi.ventaAno), 'margen ' + pc(vi.mgAno), '#64748b');
        h += '</div>' + (g ? mesesVend(S.pkg.vend[vs]) : '');
      }
      h += '</div>';
    }
    return h + botones(true);
  }
  function mixBar(m) { var tot = 0; ['A', 'B', 'C', 'D', ''].forEach(function (k) { tot += Math.max(0, m[k] || 0); }); if (!tot) return ''; var col = { A: 'var(--A)', B: 'var(--B)', C: 'var(--C)', D: 'var(--D)', '': '#94a3b8' };
    return '<div class="bar" style="margin-top:10px">' + ['A', 'B', 'C', 'D', ''].map(function (k) { var v = Math.max(0, m[k] || 0); return v ? '<span style="width:' + (100 * v / tot) + '%;background:' + col[k] + '"></span>' : ''; }).join('') + '</div><div class="row wrap" style="margin-top:4px;font-size:12px">' + ['A', 'B', 'C', 'D', ''].filter(function (k) { return m[k] > 0; }).map(function (k) { return '<span>' + (k || 's/c') + ' ' + pc(m[k] / tot, 0) + '</span>'; }).join(' · ') + '</div>'; }
  function mesesVend(v) { if (!v || !v.meses) return ''; var M = ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return '<div class="tw" style="margin-top:8px;max-height:none"><table class="t"><thead><tr><th>Mes</th><th class="r">Venta</th><th class="r">Margen</th></tr></thead><tbody>' + v.meses.map(function (m) { var mg = m[1] ? 1 - m[2] / m[1] : null; return '<tr><td>' + M[m[0]] + '</td><td class="r">' + clp(m[1]) + '</td><td class="r">' + mgS(mg) + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
  function botones(on) {
    var g = S.pkg && S.pkg.perfil === 'gerencia';
    return '<div class="card"><h2>Documentos</h2><div class="grid2"><button class="btn dark" data-act="pdfV" ' + (on ? '' : 'disabled') + '>📄 PDF Vendedor</button><button class="btn dark" data-act="pdfC" ' + (on ? '' : 'disabled') + '>📄 PDF para el cliente</button>' +
      (g ? '<button class="btn" data-act="pdfG" ' + (on ? '' : 'disabled') + ' style="grid-column:1/-1;background:#7c3aed">🔒 PDF Gerencia (margen, uso interno)</button>' : '') + '</div>' +
      '<div class="mut" style="font-size:12px;margin-top:6px">PDF Vendedor: precios y clase ABCD, sin costos ni márgenes. PDF para el cliente: igual, sin ABCD.' + (g ? ' PDF Gerencia: costos, piso, margen, autorización y margen del vendedor.' : '') + '</div>' +
      '<div class="grid2" style="margin-top:10px"><button class="btn ok" data-act="guardar" ' + (on ? '' : 'disabled') + '>💾 Guardar</button><button class="btn sec" data-act="nueva">🆕 Nueva cotización</button></div></div>';
  }
  function quote() { var X = calc(), c = cli(), vs = vendSel(); return { cli: c, R: X.R, tot: X.t, hdr: Object.assign({}, S.hdr, { emisor: [S.aj.emisor, S.aj.cargo].filter(Boolean).join(' · '), fono: [S.aj.fono, S.aj.mail].filter(Boolean).join(' · ') }), pkg: S.pkg, ucCli: ucCli(), vend: vs ? S.pkg.vend[vs] : null, vendNombre: vs, vendedor: c && c.ven,
    politica: C.dctoPolitica(C.totales(S.lines.map(function (l) { return C.linea(l, { pkg: S.pkg, manual: S.manual, dG: 0 }); })), { fid: S.hdr.fid, contado: S.hdr.contado, vencida: c && c.deu ? c.deu.v : 0 }) }; }
  function nombreArch(tipo) { var c = cli(), n = (c ? c.nom : 'SinCliente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40); return 'Cotizacion_' + S.hdr.num + '_' + n + '_' + tipo + '_' + fechaHoy() + '.pdf'; }
  function b64de(bytes) { var s = '', CH = 0x8000; for (var i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(s); }
  function sharePdf(bytes, name) {
    if (NATIVO) { try { window.AndroidBridge.sharePdf(b64de(bytes), name); return; } catch (e) { toast('No pude compartir: ' + e.message); return; } }
    var blob = new Blob([bytes], { type: 'application/pdf' }), file = null;
    try { file = new File([blob], name, { type: 'application/pdf' }); } catch (e) { }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(function (e) { if (e && e.name !== 'AbortError') descargar(blob, name); }); return; }
    descargar(blob, name);
  }
  function descargar(blob, name) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000); toast('PDF descargado: ' + name); }

  /* ───────── MÁS: datos, historial, ajustes ───────── */
  function vMas() {
    var p = S.pkg, h = '<div class="card"><h2>Datos</h2>';
    if (p) h += '<div class="kpis">' + kpi('Perfil', p.perfil === 'gerencia' ? 'Gerencia' : 'Vendedor', p.vendedor ? 'cartera de ' + esc(p.vendedor) : 'todos los clientes', p.perfil === 'gerencia' ? 'var(--gold)' : '#7c3aed') + kpi('Generado', (p.generado || '').slice(0, 10).split('-').reverse().join('-'), 'Dashboard ' + esc(p.dashboard || '')) +
      kpi('SKU', nf(Object.keys(p.skus || {}).length), 'mes ' + p.mes + '-' + p.anio) + kpi('Clientes', nf((p.clientes || []).length), nf(Object.keys(p.uc || {}).length) + ' con última compra') + '</div>';
    h += '<button class="btn w" style="margin-top:10px" data-act="cargar">📂 ' + (p ? 'Actualizar' : 'Cargar') + ' archivo de datos</button><div class="mut" style="font-size:12px;margin-top:6px">Se genera en el Dashboard Vector: Cotizador → 📱 Datos Cotizador Android. Pásalo al teléfono por WhatsApp, Drive, correo o cable. Acepta .json, .zip y el winmail.dat de Outlook. Atajo: en WhatsApp o el correo, mantén presionado el archivo → Compartir → Cotizador.</div></div>';
    if (p && p.perfil === 'gerencia') h += '<div class="card"><h2>Vista</h2><div class="seg"><button data-act="vista" data-v="gerencia" class="' + (S.aj.vista !== 'vendedor' ? 'on' : '') + '">Gerencia</button><button data-act="vista" data-v="vendedor" class="' + (S.aj.vista === 'vendedor' ? 'on' : '') + '">Como vendedor</button></div><div class="mut" style="font-size:12px;margin-top:6px">"Como vendedor" oculta costos y márgenes en pantalla.</div></div>';
    h += '<div class="card"><h2>Historial</h2>' + (S.hist.length ? '<div class="list">' + S.hist.slice().reverse().map(function (q) { return '<div class="it"><div class="grow"><div class="t">N° ' + esc(q.hdr.num) + ' · ' + esc(q.cliNom || 'sin cliente') + '</div><div class="s">' + new Date(q.fecha).toLocaleDateString('es-CL') + ' · ' + q.lines.length + ' líneas · ' + clp(q.total) + (q.mg != null ? ' · mg ' + pc(q.mg) : '') + '</div></div><button class="btn sec sm" data-act="histAbrir" data-id="' + q.id + '">Abrir</button><button class="btn sec sm" data-act="histDup" data-id="' + q.id + '">Copiar</button><button class="btn sec sm" data-act="histDel" data-id="' + q.id + '">✕</button></div>'; }).join('') + '</div>' : '<div class="empty">Sin cotizaciones guardadas</div>') + '</div>';
    h += '<div class="card"><h2>Mis datos para el PDF</h2><div class="grid2"><div><label class="f">Nombre</label><input id="aEm" value="' + esc(S.aj.emisor) + '"></div><div><label class="f">Cargo</label><input id="aCa" value="' + esc(S.aj.cargo) + '"></div><div><label class="f">Teléfono</label><input id="aFo" value="' + esc(S.aj.fono) + '"></div><div><label class="f">Correo</label><input id="aMa" value="' + esc(S.aj.mail) + '"></div><div><label class="f">Próximo N° de cotización</label><input type="number" id="aNum" value="' + esc(S.aj.nextNum) + '"></div></div></div>';
    var ks = Object.keys(S.manual); if (ks.length) h += '<div class="card"><h2>Costos manuales activos</h2>' + ks.map(function (k) { return '<div class="row" style="padding:4px 0"><div class="grow">' + esc(k) + ' · ' + esc(((p && p.skus[k]) || {}).d || '') + '</div><b>' + clp(S.manual[k]) + '</b><button class="btn sec sm" data-act="costoDel" data-sku="' + esc(k) + '">✕</button></div>'; }).join('') + '</div>';
    h += '<div class="card"><h2>Acerca de</h2><div class="mut" style="font-size:12px">Cotizador Vector ' + APPV + (NATIVO ? ' · app Android ' + esc(window.AndroidBridge.version()) : ' · web') + ' · Grupo Vector. Los datos se guardan solo en este teléfono.</div><button class="btn sec w" style="margin-top:8px" data-act="borrar">Borrar datos del teléfono</button></div>';
    return h;
  }

  /* ───────── eventos ───────── */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act],[data-tab]'); if (!t) return;
    var tab = t.getAttribute('data-tab'); if (tab) { S.tab = tab; save(); render(); after(); $('#view').scrollTop = 0; return; }
    var a = t.getAttribute('data-act');
    switch (a) {
      case 'cargar': $('#fileData').click(); break;
      case 'cliSel': S.cliId = t.getAttribute('data-id'); S.qCli = ''; S.verTodosCli = false; S.lines.forEach(function (l) { if (!l.lpFix) l.lp = lpCli(); }); save(); render(); toast('Cliente: ' + cli().nom); break;
      case 'cliQuitar': S.cliId = null; save(); render(); break;
      case 'cliTodos': S.verTodosCli = true; render(); break;
      case 'skuOpen': e.stopPropagation(); openSku(t.getAttribute('data-sku'), -1, t.getAttribute('data-pr')); break;
      case 'sheetClose': closeSheet(); break;
      case 'modo': e.preventDefault(); readSheet(); S.edit.modo = t.getAttribute('data-m'); renderSheet(); break;
      case 'pal': { readSheet(); var s = S.pkg.skus[S.edit.sku]; if (s && s.pal) { S.edit.q = +t.getAttribute('data-n') * s.pal.u; } renderSheet(); break; }
      case 'costoQuitar': delete S.manual[S.edit.sku]; save(); renderSheet(); break;
      case 'costoDel': delete S.manual[t.getAttribute('data-sku')]; save(); render(); break;
      case 'lineSave': {
        readSheet(); var E = S.edit, r = C.linea(E, ctx());
        if (!(E.q > 0)) { toast('Ingresa una cantidad'); break; } if (!(r.p > 0)) { toast('Ingresa un precio (el SKU no tiene precio de lista)'); break; }
        var l = { sku: E.sku, q: E.q, lp: E.lp, d: E.d, pr: E.pr, desc: r.desc, lpFix: E.lp !== lpCli() };
        if (E.idx >= 0) S.lines[E.idx] = l; else S.lines.push(l);
        save(); closeSheet(); render(); after(); toast(E.idx >= 0 ? 'Línea actualizada' : 'Agregado: ' + (r.desc || E.sku)); break;
      }
      case 'lineEdit': openSku(null, +t.getAttribute('data-i')); break;
      case 'lineDel': S.lines.splice(+t.getAttribute('data-i'), 1); save(); closeSheet(); render(); break;
      case 'polAplicar': S.hdr.dG = +t.getAttribute('data-p') || 0; save(); render(); toast('Descuento global ' + nf(S.hdr.dG, 1) + '%'); break;
      case 'pdfV': case 'pdfC': case 'pdfG': {
        if (!S.lines.length) break; var Q = quote(), b;
        try { b = a === 'pdfG' ? window.CotDocs.gerencia(Q) : window.CotDocs.vendedor(Q, { cliente: a === 'pdfC' }); } catch (er) { toast('No pude generar el PDF: ' + er.message); console.error(er); break; }
        sharePdf(b, nombreArch(a === 'pdfG' ? 'Gerencia' : a === 'pdfC' ? 'Cliente' : 'Vendedor')); break;
      }
      case 'guardar': guardar(); break;
      case 'nueva': if (S.lines.length && !confirm('¿Empezar una cotización nueva? La actual se guarda en el historial.')) break; if (S.lines.length) guardar(true); S.lines = []; S.hdr = newHdr(); S.tab = 'cli'; save(); render(); after(); $('#view').scrollTop = 0; toast('Cotización N° ' + S.hdr.num + ': elige el cliente y agrega productos'); break;
      case 'histAbrir': case 'histDup': { var q = S.hist.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (!q) break; S.lines = JSON.parse(JSON.stringify(q.lines)); S.cliId = q.cliId && IX.cliById[q.cliId] ? q.cliId : null; S.hdr = a === 'histDup' ? Object.assign(newHdr(), { glosa: q.hdr.glosa, validez: q.hdr.validez }) : Object.assign({}, q.hdr); S.tab = 'cot'; save(); render(); break; }
      case 'histDel': S.hist = S.hist.filter(function (x) { return x.id !== t.getAttribute('data-id'); }); IDB.set('hist', S.hist); render(); break;
      case 'vista': S.aj.vista = t.getAttribute('data-v'); save(); render(); break;
      case 'borrar': if (confirm('¿Borrar el archivo de datos, el historial y los ajustes de este teléfono?')) { IDB.del('pkg'); IDB.del('hist'); localStorage.removeItem(LS); location.reload(); } break;
    }
  });
  function guardar(silencio) {
    var X = calc(), c = cli(), id = S.hdr.id || ('q' + Date.now()), o = { id: id, fecha: Date.now(), hdr: Object.assign({}, S.hdr, { id: id }), cliId: S.cliId, cliNom: c ? c.nom : '', lines: JSON.parse(JSON.stringify(S.lines)), total: X.t.total, mg: isG() ? X.t.mg : null };
    var i = S.hist.findIndex(function (x) { return x.id === id; }); if (i >= 0) S.hist[i] = o; else { S.hist.push(o); if (+S.hdr.num >= +S.aj.nextNum) S.aj.nextNum = +S.hdr.num + 1; }
    S.hdr.id = id; IDB.set('hist', S.hist); save(); if (!silencio) { toast('Cotización N° ' + S.hdr.num + ' guardada'); render(); }
  }
  document.addEventListener('input', function (e) {
    var t = e.target, id = t.id;
    if (id === 'qCli') { S.qCli = t.value; cliRes(); return; }
    if (id === 'qSku') { S.qSku = t.value; skuRes(); return; }
    if (S.edit && /^e(Q|D|P|Lp)$/.test(id)) { readSheet(); $('#ePrev').innerHTML = prevHTML(C.linea(S.edit, ctx())); return; }
    if (id === 'eCosto' && S.edit) { var v = parseFloat(t.value) || 0; if (v > 0) S.manual[S.edit.sku] = Math.round(v); else delete S.manual[S.edit.sku]; save(); $('#ePrev').innerHTML = prevHTML(C.linea(S.edit, ctx())); return; }
    var map = { hVal: 'validez', hOc: 'oc', hGl: 'glosa', hDg: 'dG' };
    if (map[id]) { S.hdr[map[id]] = id === 'hDg' || id === 'hVal' ? (parseFloat(t.value) || 0) : t.value; save(); if (id === 'hDg') rerenderCot(); return; }
    var aj = { aEm: 'emisor', aCa: 'cargo', aFo: 'fono', aMa: 'mail', aNum: 'nextNum' };
    if (aj[id]) { S.aj[aj[id]] = id === 'aNum' ? (parseInt(t.value, 10) || 1) : t.value; if (id === 'aNum' && !S.lines.length) S.hdr.num = String(S.aj.nextNum); save(); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'eCosto' && S.edit) { renderSheet(); return; }
    if (t.id === 'hFid' || t.id === 'hCont') { S.hdr[t.id === 'hFid' ? 'fid' : 'contado'] = t.checked; save(); rerenderCot(); return; }
    if (t.id === 'hVend') { S.hdr.vend = t.value; save(); rerenderCot(); return; }
    if (t.id === 'eLp' && S.edit) { readSheet(); renderSheet(); return; }
  });
  var rcT; function rerenderCot() { clearTimeout(rcT); rcT = setTimeout(function () { var y = $('#view').scrollTop, f = document.activeElement && document.activeElement.id; render(); if (f && $('#' + f)) { var el = $('#' + f); el.focus(); try { var v = el.value; el.value = ''; el.value = v; } catch (e) { } } $('#view').scrollTop = y; }, 350); }
  /* lectura robusta del archivo de datos: .json directo, winmail.dat de Outlook (TNEF), .zip o .gz */
  var SIG = '{"app":"cotizador-vector"';
  function inflate(bytes, fmt) { if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('Este navegador no descomprime archivos: envía el .json sin comprimir')); return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function zipEntries(b) { // directorio central del .zip
    for (var e = b.length - 22; e >= Math.max(0, b.length - 66000); e--) if (u32(b, e) === 0x06054b50) break;
    if (e < 0 || u32(b, e) !== 0x06054b50) throw new Error('ZIP dañado');
    var n = u16(b, e + 10), o = u32(b, e + 16), out = [];
    for (var k = 0; k < n; k++) { if (u32(b, o) !== 0x02014b50) break; var m = u16(b, o + 10), cs = u32(b, o + 20), nl = u16(b, o + 28), xl = u16(b, o + 30), cl = u16(b, o + 32), lo = u32(b, o + 42), name = new TextDecoder().decode(b.subarray(o + 46, o + 46 + nl));
      var ds = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28); out.push({ name: name, m: m, data: b.subarray(ds, ds + cs) }); o += 46 + nl + xl + cl; }
    return out;
  }
  function buscarJSON(b) { // ubica {"app":"cotizador-vector"…} dentro de cualquier envoltorio (TNEF, correo, etc.) y lo recorta por llaves
    var sig = new TextEncoder().encode(SIG), i, j;
    outer: for (i = 0; i <= b.length - sig.length; i++) { if (b[i] !== 123) continue; for (j = 1; j < sig.length; j++) if (b[i + j] !== sig[j]) continue outer; break; }
    if (i > b.length - sig.length) return null;
    var depth = 0, str = false, escp = false;
    for (j = i; j < b.length; j++) { var c = b[j]; if (str) { if (escp) escp = false; else if (c === 92) escp = true; else if (c === 34) str = false; continue; } if (c === 34) str = true; else if (c === 123) depth++; else if (c === 125) { depth--; if (depth === 0) return b.subarray(i, j + 1); } }
    return null;
  }
  function extraerDatos(b, nivel) {
    nivel = nivel || 0; if (nivel > 3) return Promise.reject(new Error('Archivo demasiado anidado'));
    if (b[0] === 0x1f && b[1] === 0x8b) return inflate(b, 'gzip').then(function (x) { return extraerDatos(x, nivel + 1); });
    if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4) {
      var E = zipEntries(b).filter(function (e) { return !/\/$/.test(e.name); }); E.sort(function (a, c) { return (/\.json$/i.test(c.name) ? 1 : 0) - (/\.json$/i.test(a.name) ? 1 : 0); });
      var tryE = function (k) { if (k >= E.length) return Promise.reject(new Error('El ZIP no trae el archivo de datos del cotizador')); var e = E[k]; var p = e.m === 0 ? Promise.resolve(e.data) : e.m === 8 ? inflate(e.data, 'deflate-raw') : Promise.reject(new Error('compresión no soportada'));
        return p.then(function (x) { return extraerDatos(x, nivel + 1); }).catch(function () { return tryE(k + 1); }); };
      return tryE(0);
    }
    var tnef = u32(b, 0) === 0x223e9f78, j = buscarJSON(b);
    if (!j) return Promise.reject(new Error(tnef ? 'El winmail.dat no trae el archivo de datos del cotizador' : 'No es un archivo de datos del Cotizador Vector'));
    var o = JSON.parse(new TextDecoder('utf-8').decode(j)); o.__origen = tnef ? 'winmail.dat (Outlook)' : ''; return Promise.resolve(o);
  }
  function cargarBytes(u8, nombre) {
    toast('Leyendo ' + nombre + '…');
    return extraerDatos(u8).then(function (p) {
      if (!p || p.app !== 'cotizador-vector' || !p.skus) throw new Error('No es un archivo de datos del Cotizador Vector');
      var orig = p.__origen; delete p.__origen;
      return IDB.set('pkg', p).then(function () { setPkg(p); if (S.tab === 'mas' && !S.lines.length) S.tab = 'cli'; save(); render(); after(); toast('Datos cargados' + (orig ? ' desde ' + orig : '') + ': ' + Object.keys(p.skus).length + ' SKU · ' + p.clientes.length + ' clientes'); });
    }).catch(function (er) { alert('No pude leer el archivo: ' + er.message + '\n\nSi llegó por correo como winmail.dat, también puedes pedir que lo reenvíen en formato HTML o mandarlo por WhatsApp o Drive.'); });
  }
  $('#fileData').addEventListener('change', function () {
    var f = this.files && this.files[0], inp = this; if (!f) return;
    f.arrayBuffer().then(function (ab) { return cargarBytes(new Uint8Array(ab), f.name); }).then(function () { inp.value = ''; });
  });
  function recibirCompartido() { // archivo enviado con Compartir → Cotizador
    if (!/[?&]compartido=1/.test(location.search) || !window.caches) return;
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    caches.open('cotizador-vector-share').then(function (c) { return c.match('archivo').then(function (res) { if (!res) { toast('No llegó ningún archivo'); return; } var nom = decodeURIComponent(res.headers.get('x-nombre') || 'archivo');
      return res.arrayBuffer().then(function (ab) { return c.delete('archivo').then(function () { return cargarBytes(new Uint8Array(ab), nom); }); }); }); });
  }
  function after() { if (S.tab === 'cli') cliRes(); if (S.tab === 'sku') skuRes(); }

  /* ───────── inicio ───────── */
  load();
  Promise.all([IDB.get('pkg').catch(function () { return null; }), IDB.get('hist').catch(function () { return null; })]).then(function (r) {
    if (r[0]) setPkg(r[0]); S.hist = r[1] || []; if (!S.pkg) S.tab = 'cli'; render(); after(); recibirCompartido();
  });
  if (!NATIVO && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () { });
  /* app nativa (APK): archivo recibido con Compartir / Abrir con → Cotizador, y botón Atrás */
  window._cotRecibir = function (b64, nombre) { try { var bin = atob(b64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); cargarBytes(u8, nombre || 'archivo'); } catch (e) { alert('No pude leer el archivo: ' + e.message); } };
  window._cotBack = function () { if ($('#sheet').classList.contains('on')) { closeSheet(); return true; } if (S.tab !== 'cli') { S.tab = 'cli'; save(); render(); after(); return true; } return false; };
  window._cot = { S: S, calc: calc, quote: quote, setPkg: setPkg };
})();
