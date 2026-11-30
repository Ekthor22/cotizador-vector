/* Cotizador Vector · PDF Vendedor (cotización sin costos ni márgenes) y PDF Gerencia (evaluación de margen, uso interno) */
(function (root) {
  'use strict';
  var C = root.CotCore, P = root.MiniPDF;
  var NAVY = [11, 20, 51], BLUE = [30, 58, 138], GREY = [100, 116, 139], LIGHT = [241, 245, 249], LINE = [226, 232, 240], TXT = [15, 23, 42];
  var CLS = { A: [21, 128, 61], B: [29, 78, 216], C: [194, 65, 12], D: [185, 28, 28] };
  var M = 32; // margen de página

  function Doc(title, sub, meta) {
    var d = new P({ meta: { title: title, author: 'Grupo Vector' } }); d.y = 0; d.title = title; d.sub = sub; d.meta2 = meta || ''; d.pageN = 0;
    d.newPage = function () {
      d.addPage(); d.pageN++;
      d.rect(0, 0, d.W, 58, { fill: NAVY });
      d.text(M, 24, 'GRUPO VECTOR', { size: 9, bold: true, color: [251, 191, 36] });
      d.text(M, 42, d.title, { size: 15, bold: true, color: [255, 255, 255], maxW: d.W - 2 * M - 150 });
      d.text(d.W - M, 24, d.sub || '', { size: 9, color: [203, 213, 225], align: 'right' });
      d.text(d.W - M, 42, d.meta2 || '', { size: 9, color: [203, 213, 225], align: 'right' });
      d.y = 76;
    };
    d.ensure = function (h) { if (d.y + h > d.H - 40) { d.newPage(); return true; } return false; };
    d.h2 = function (t) { d.ensure(70); d.y += 6; d.text(M, d.y + 10, t, { size: 11, bold: true, color: BLUE }); d.line(M, d.y + 15, d.W - M, d.y + 15, { color: [191, 219, 254], lw: 1 }); d.y += 24; };
    d.par = function (t, o) { o = o || {}; var size = o.size || 9, ls = d.wrap(t, size, o.bold, d.W - 2 * M); ls.forEach(function (l) { d.ensure(size + 4); d.text(M, d.y + size, l, { size: size, bold: o.bold, color: o.color || TXT }); d.y += size + 3; }); d.y += 2; };
    d.kv = function (pairs, cols) { // tarjetas clave-valor
      cols = cols || 3; var w = (d.W - 2 * M - (cols - 1) * 8) / cols, h = 40;
      for (var i = 0; i < pairs.length; i += cols) { d.ensure(h + 6); for (var j = 0; j < cols && i + j < pairs.length; j++) { var p = pairs[i + j], x = M + j * (w + 8); d.rect(x, d.y, w, h, { fill: [248, 250, 252], stroke: LINE }); d.rect(x, d.y, 3, h, { fill: p[2] || BLUE }); d.text(x + 9, d.y + 13, String(p[0]).toUpperCase(), { size: 7, bold: true, color: GREY, maxW: w - 14 }); d.text(x + 9, d.y + 28, p[1], { size: 11, bold: true, color: TXT, maxW: w - 14 }); if (p[3]) d.text(x + 9, d.y + 37, p[3], { size: 6.5, color: GREY, maxW: w - 14 }); } d.y += h + 6; }
    };
    /* tabla: cols = [{h, w (pt), a:'l'|'r'|'c', f(r) → texto, c(r) → color, b(r) → negrita}] */
    d.table = function (cols, rows, o) {
      o = o || {}; var tw = d.W - 2 * M, sum = cols.reduce(function (s, c) { return s + c.w; }, 0), k = tw / sum, fs = o.size || 8, rh = fs + 7;
      cols.forEach(function (c) { c._w = c.w * k; });
      var head = function () { d.rect(M, d.y, tw, rh + 2, { fill: BLUE }); var x = M; cols.forEach(function (c) { var tx = c.a === 'r' ? x + c._w - 4 : c.a === 'c' ? x + c._w / 2 : x + 4; d.text(tx, d.y + rh - 2, c.h, { size: fs - 0.5, bold: true, color: [255, 255, 255], align: c.a === 'r' ? 'right' : c.a === 'c' ? 'center' : 'left', maxW: c._w - 6 }); x += c._w; }); d.y += rh + 2; };
      d.ensure(rh * 3); head();
      rows.forEach(function (r, i) {
        if (d.ensure(rh)) head();
        if (i % 2) d.rect(M, d.y, tw, rh, { fill: [248, 250, 252] });
        var x = M; cols.forEach(function (c) { var t = String(c.f(r) == null ? '' : c.f(r)), tx = c.a === 'r' ? x + c._w - 4 : c.a === 'c' ? x + c._w / 2 : x + 4; d.text(tx, d.y + rh - 4, t, { size: fs, bold: c.b ? c.b(r) : false, color: c.c ? c.c(r) || TXT : TXT, align: c.a === 'r' ? 'right' : c.a === 'c' ? 'center' : 'left', maxW: c._w - 6 }); x += c._w; });
        d.line(M, d.y + rh, M + tw, d.y + rh, { color: LINE, lw: 0.4 }); d.y += rh;
      });
      if (o.foot) { d.ensure(rh + 2); d.rect(M, d.y, tw, rh + 2, { fill: LIGHT }); var x2 = M; cols.forEach(function (c, ix) { var t = o.foot[ix]; if (t != null && t !== '') d.text(c.a === 'r' ? x2 + c._w - 4 : x2 + 4, d.y + rh - 2, String(t), { size: fs, bold: true, color: TXT, align: c.a === 'r' ? 'right' : 'left', maxW: c._w - 6 }); x2 += c._w; }); d.y += rh + 2; }
      d.y += 8;
    };
    d.totals = function (rows) { var w = 230, x = d.W - M - w; rows.forEach(function (r) { d.ensure(18); if (r[2]) d.rect(x, d.y, w, 18, { fill: NAVY }); d.text(x + 8, d.y + 12.5, r[0], { size: r[2] ? 10 : 9, bold: !!r[2], color: r[2] ? [255, 255, 255] : GREY }); d.text(x + w - 8, d.y + 12.5, r[1], { size: r[2] ? 11 : 9.5, bold: true, color: r[2] ? [255, 255, 255] : TXT, align: 'right' }); d.y += 18; }); d.y += 8; };
    d.foot = function () { for (var i = 0; i < d.pages.length; i++) { d.cur = d.pages[i]; d.line(M, d.H - 30, d.W - M, d.H - 30, { color: LINE }); d.text(M, d.H - 18, 'Grupo Vector · Comercial e Industrial Vector Ltda. · vectorsa.cl', { size: 7, color: GREY }); d.text(d.W - M, d.H - 18, 'Página ' + (i + 1) + ' de ' + d.pages.length, { size: 7, color: GREY, align: 'right' }); } };
    d.newPage();
    return d;
  }
  function hoy() { var x = new Date(); return ('0' + x.getDate()).slice(-2) + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + x.getFullYear(); }
  function cliBlock(d, cli, extra) {
    var lines = [['Cliente', cli ? cli.nom : 'Sin cliente seleccionado'], ['RUT', cli ? (cli.rut && String(cli.rut).length >= 7 ? C.rutFmt(cli.rut) : cli.rut || cli.id) : '—'], ['Dirección', cli ? [cli.dir, cli.com, cli.ciu].filter(Boolean).join(', ') || '—' : '—'], ['Condición', cli && cli.cond ? cli.cond : '—']].concat(extra || []);
    var h = 14 + Math.ceil(lines.length / 2) * 14; d.ensure(h + 8); d.rect(M, d.y, d.W - 2 * M, h, { fill: [248, 250, 252], stroke: LINE });
    var cw = (d.W - 2 * M) / 2; lines.forEach(function (l, i) { var x = M + 10 + (i % 2) * cw, y = d.y + 16 + Math.floor(i / 2) * 14; d.text(x, y, l[0] + ':', { size: 8, bold: true, color: GREY }); d.text(x + 72, y, l[1], { size: 8.5, color: TXT, maxW: cw - 90 }); });
    d.y += h + 10;
  }

  /* ─────────── PDF VENDEDOR / CLIENTE (sin costos ni márgenes) ─────────── */
  function vendedor(Q, opt) {
    opt = opt || {}; var cli = Q.cli, R = Q.R, t = Q.tot, h = Q.hdr || {}, conABCD = !opt.cliente;
    var d = Doc('Cotización N° ' + (h.num || '—'), 'Fecha ' + hoy() + ' · Validez ' + (h.validez || 7) + ' días', (h.emisor || Q.vendedor || '') + (h.fono ? ' · ' + h.fono : ''));
    cliBlock(d, cli, [['Vendedor', h.emisor || Q.vendedor || (cli && cli.ven) || '—'], ['OC cliente', h.oc || '—']]);
    var cols = [{ h: 'Código', w: 46, f: function (r) { return r.sku; } }, { h: 'Descripción', w: 170, f: function (r) { return r.desc; } }, { h: 'UM', w: 26, a: 'c', f: function (r) { return r.um; } },
      { h: 'Cantidad', w: 50, a: 'r', f: function (r) { return C.nf(r.q, r.q % 1 ? 2 : 0) + (r.nPal && Math.abs(r.nPal - Math.round(r.nPal)) < 1e-6 ? ' (' + Math.round(r.nPal) + ' pal.)' : ''); } },
      { h: 'Precio unit.', w: 52, a: 'r', f: function (r) { return C.clp(r.p0); } }, { h: 'Subtotal', w: 60, a: 'r', b: function () { return true; }, f: function (r) { return C.clp(r.q * r.p0); } }];
    if (conABCD) cols.push({ h: 'Clase', w: 28, a: 'c', b: function () { return true; }, f: function (r) { return r.claseSku || '—'; }, c: function (r) { return CLS[r.claseSku]; } });
    var bruto = R.reduce(function (s, r) { return s + r.q * r.p0; }, 0);
    d.h2('Detalle');
    d.table(cols, R);
    var tr = [['Neto', C.clp(bruto)]]; if (+h.dG > 0) tr.push(['Descuento ' + C.nf(+h.dG, 1) + '%', '-' + C.clp(bruto - t.neto)], ['Neto con descuento', C.clp(t.neto)]);
    tr.push(['IVA ' + Math.round(C.cfg.iva * 100) + '%', C.clp(t.iva)], ['TOTAL', C.clp(t.total), 1]); d.totals(tr);
    var obs = [];
    if (h.glosa) obs.push(h.glosa);
    R.forEach(function (r) { if (r.falta > 0) obs.push(r.sku + ' ' + r.desc + ': disponibilidad sujeta a stock' + (r.s && r.s.st && r.s.st.eta ? ' (próxima llegada ' + r.s.st.eta + ')' : '') + '.'); });
    obs.push('Precios netos en pesos chilenos, más IVA. Validez ' + (h.validez || 7) + ' días desde la fecha de emisión. Sujeto a stock al momento de la orden de compra.');
    d.h2('Observaciones'); obs.forEach(function (o) { d.par('• ' + o, { size: 8.5 }); });
    if (conABCD) { d.y += 4; d.par('Clase ABCD: A Prioridad comercial · B Desarrollo comercial · C Venta complementaria (precio lista, sin descuentos) · D Venta controlada (requiere autorización de Gerencia). Documento para el vendedor: para el cliente usa la versión "Para el cliente".', { size: 7.5, color: GREY }); }
    d.foot(); return d.output();
  }

  /* ─────────── PDF GERENCIA (uso interno: costos, margen, piso, autorización) ─────────── */
  function gerencia(Q) {
    var cli = Q.cli, R = Q.R, t = Q.tot, h = Q.hdr || {}, pkg = Q.pkg || {};
    var d = Doc('Evaluación de cotización N° ' + (h.num || '—'), 'USO INTERNO · Gerencia', 'Emitido ' + hoy() + ' · datos ' + (pkg.generado ? pkg.generado.slice(0, 10).split('-').reverse().join('-') : '—'));
    var dv = cli && cli.deu;
    cliBlock(d, cli, [['Vendedor', (cli && cli.ven) || h.emisor || '—'], ['Lista', cli ? C.LISTAS[cli.lp] + (cli.lpn ? ' · ' + cli.lpn : '') : '—'], ['Deuda total', dv ? C.clp(dv.t) : 'sin datos'], ['Deuda vencida', dv ? C.clp(dv.v) + (dv.dm ? ' · ' + dv.dm + ' días mora máx.' : '') : 'sin datos']]);
    var col = t.mg == null ? GREY : t.mg < C.cfg.piso ? CLS.D : CLS.A;
    d.kv([['Neto cotización', C.clp(t.neto), BLUE, t.n + ' líneas' + (+h.dG > 0 ? ' · dcto global ' + C.nf(+h.dG, 1) + '%' : '')], ['Margen mix', C.pc(t.mg), col, 'clase ' + (t.clase || '—') + ' · piso ' + Math.round(C.cfg.piso * 100) + '%'], ['Margen $', C.clp(t.mgM), col, 'costo ' + C.clp(t.costo)],
      ['Margen cedido vs lista', C.clp(t.ceded), CLS.C, 'descuentos sobre precio lista'], ['Dcto. adicional máx. (piso)', t.dctoMax == null ? '—' : C.pc(t.dctoMax), BLUE, 'mantiene el mix en ' + Math.round(C.cfg.piso * 100) + '%'], ['Total con IVA', C.clp(t.total), NAVY, 'IVA ' + C.clp(t.iva)]], 3);
    d.h2('Autorización');
    C.autorizacion(t, R, 'gerencia').forEach(function (a) { d.par(['OK', 'Info', 'Atención', 'Requiere'][a[0]] + ' · ' + a[1], { size: 8.5, color: a[0] >= 3 ? CLS.D : a[0] === 2 ? CLS.C : a[0] === 0 ? CLS.A : TXT }); });
    if (Q.politica) { d.par('Descuento por política sugerido: ' + C.nf(Q.politica.pct, 1) + '% (tramo ' + Q.politica.base + '%' + (Q.politica.fid ? ' +1 fidelidad' : '') + (Q.politica.cont ? ' +2 contado' : '') + '). ' + Q.politica.msgs.join(' '), { size: 8.5 }); }
    d.h2('Líneas');
    d.table([{ h: 'Código', w: 40, f: function (r) { return r.sku; } }, { h: 'Descripción', w: 118, f: function (r) { return r.desc; } }, { h: 'Cant.', w: 34, a: 'r', f: function (r) { return C.nf(r.q, r.q % 1 ? 2 : 0); } },
      { h: 'Lista', w: 42, a: 'r', f: function (r) { return r.pl ? C.clp(r.pl) : '—'; } }, { h: 'Precio', w: 42, a: 'r', b: function () { return true; }, f: function (r) { return C.clp(r.p); } }, { h: 'Dcto', w: 28, a: 'r', f: function (r) { return r.dEf != null ? C.pc(r.dEf) : '—'; } },
      { h: 'Costo', w: 40, a: 'r', f: function (r) { return r.c != null ? C.clp(r.c) + (r.manualC ? '*' : '') : '—'; } }, { h: 'Piso 35%', w: 42, a: 'r', f: function (r) { return C.clp(r.piso); } },
      { h: 'Mg %', w: 32, a: 'r', b: function () { return true; }, f: function (r) { return C.pc(r.mg); }, c: function (r) { return r.mg == null ? GREY : r.mg < C.cfg.piso ? CLS.D : CLS.A; } }, { h: 'Mg $', w: 46, a: 'r', f: function (r) { return C.clp(r.mgM); } },
      { h: 'ABCD', w: 26, a: 'c', b: function () { return true; }, f: function (r) { return (r.clase || '·') + '/' + (r.claseSku || '·'); }, c: function (r) { return CLS[r.clase || r.claseSku]; } },
      { h: 'Disp.', w: 34, a: 'r', f: function (r) { return r.disp == null ? '—' : C.nf(r.disp); }, c: function (r) { return r.falta > 0 ? CLS.D : null; } }], R,
      { foot: ['', 'Total', '', '', '', '', '', '', C.pc(t.mg), C.clp(t.mgM), '', ''] });
    d.par('ABCD = clase a este precio / clase del SKU en el catálogo (Manual técnico). * costo manual ingresado en el cotizador. Costo base = máx. entre costo real 90 días y reposición; si no hay, inventario.', { size: 7, color: GREY });
    // última compra
    var uc = R.map(function (r) { var a = Q.ucCli && Q.ucCli[r.sku], k = r.s && r.s.uk; return { r: r, a: a, k: k }; }).filter(function (x) { return x.a || x.k; });
    if (uc.length) {
      d.h2('Precio de última compra ' + (pkg.anio || ''));
      d.table([{ h: 'Código', w: 40, f: function (x) { return x.r.sku; } }, { h: 'Descripción', w: 112, f: function (x) { return x.r.desc; } }, { h: 'Fuente', w: 80, f: function (x) { return x.a ? 'Cliente' : 'Otro cliente: ' + (x.k[4] || ''); } },
        { h: 'Fecha', w: 52, a: 'r', f: function (x) { return C.fecha((x.a || x.k)[0]); } }, { h: 'Factura', w: 38, a: 'r', f: function (x) { return (x.a || x.k)[1]; } }, { h: 'Cant.', w: 34, a: 'r', f: function (x) { return C.nf((x.a || x.k)[2]); } },
        { h: 'Precio', w: 42, a: 'r', b: function () { return true; }, f: function (x) { return C.clp((x.a || x.k)[3]); } }, { h: 'Costo', w: 40, a: 'r', f: function (x) { var v = (x.a || x.k)[5]; return v != null ? C.clp(v) : '—'; } },
        { h: 'Mg %', w: 32, a: 'r', f: function (x) { var a = x.a || x.k; return a[5] != null && a[3] > 0 ? C.pc(1 - a[5] / a[3]) : '—'; } }, { h: 'Cotizado vs últ.', w: 46, a: 'r', f: function (x) { var a = x.a || x.k; return a[3] > 0 ? (x.r.p / a[3] - 1 >= 0 ? '+' : '') + C.pc(x.r.p / a[3] - 1) : '—'; } }], uc);
    }
    // vendedor
    if (Q.vend) {
      var vi = C.vendImpacto(Q.vend, t);
      if (vi) {
        d.h2('Margen del vendedor · ' + (Q.vendNombre || '') + ' · mes ' + (pkg.mes || ''));
        d.kv([['Venta del mes', C.clp(vi.venta), BLUE, vi.meta ? 'meta ' + C.clp(vi.meta) + ' · ' + C.pc(vi.pctMeta) : 'sin meta'], ['Con esta cotización', C.clp(vi.ventaN), BLUE, vi.meta ? C.pc(vi.pctMetaN) + ' de la meta' : ''], ['Margen del mes', C.pc(vi.mg), vi.mg != null && vi.mg < C.cfg.piso ? CLS.D : CLS.A, 'margen $ ' + C.clp(vi.mgM)],
          ['Margen con la cotización', C.pc(vi.mgN), vi.mgN != null && vi.mgN < C.cfg.piso ? CLS.D : CLS.A, (vi.dPts != null ? (vi.dPts >= 0 ? '+' : '') + C.nf(vi.dPts, 1) + ' pts' : '') + ' · ' + C.clp(vi.mgMN)], ['Venta del año', C.clp(vi.ventaAno), GREY, 'margen ' + C.pc(vi.mgAno)]], 3);
      }
    }
    var subs = C.subImpacto(pkg, R);
    if (subs.length) { d.h2('Efecto en el margen del mes del subgrupo (canal Ferretería)'); d.table([{ h: 'Subgrupo', w: 200, f: function (x) { return x.sg; } }, { h: 'Venta cotizada', w: 80, a: 'r', f: function (x) { return C.clp(x.v); } }, { h: 'Margen mes', w: 70, a: 'r', f: function (x) { return C.pc(x.antes); } }, { h: 'Con cotización', w: 70, a: 'r', b: function () { return true; }, f: function (x) { return C.pc(x.despues); } }], subs); }
    if (h.glosa) { d.h2('Observaciones'); d.par(h.glosa, { size: 8.5 }); }
    d.foot(); return d.output();
  }
  root.CotDocs = { vendedor: vendedor, gerencia: gerencia };
  if (typeof module !== 'undefined') module.exports = root.CotDocs;
})(typeof window !== 'undefined' ? window : globalThis);
