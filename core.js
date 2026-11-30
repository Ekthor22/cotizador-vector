/* Cotizador Vector · núcleo de cálculo (sin interfaz). Reglas de la política comercial de Grupo Vector:
 *  · Piso de margen bruto 35% (referencia; no cambia el precio cotizado). Margen = (precio − costo) / precio.
 *  · Lista por cliente: LP01 (RM, V, VI y norte de Auriol/Macías/Rony) · LP07 (Maule al sur). Viene en el archivo de datos.
 *  · ABCD: A ≥44% · B ≥35% · C ≥25% · D <25%. C sin descuentos adicionales; D requiere autorización de Gerencia General.
 *  · Descuento por monto (con facturas al día): <$0,5 MM 2% · $0,5–2 MM 3% · $2–5 MM 5% · $5–10 MM 8% · ≥$10 MM 10%;
 *    +1 fidelidad, +2 pago contado; máximo 13%; si deja el mix bajo 35% se baja al mayor que mantenga 35%.
 *  · Mix bajo clase B en operaciones > $5 MM: revisión con Gerencia General.
 *  · Costo base: costo manual > costo base del archivo (máx. entre costo real 90 días y reposición; si no hay, inventario). */
(function (root) {
  'use strict';
  var C = {};
  C.cfg = { piso: 0.35, abcd: [0.44, 0.35, 0.25], iva: 0.19, umbralGG: 5000000 };
  C.LISTAS = { l1: 'LP01', l7: 'LP07', lb: 'LP Base', lc: 'Cadenas' };
  C.CLASE_TXT = { A: 'Prioridad comercial', B: 'Desarrollo comercial', C: 'Venta complementaria', D: 'Venta controlada' };
  C.setPkg = function (pkg) { if (!pkg) return; if (pkg.piso) C.cfg.piso = +pkg.piso; if (pkg.abcd && pkg.abcd.length === 3) C.cfg.abcd = pkg.abcd.map(Number); if (pkg.iva != null) C.cfg.iva = +pkg.iva; };

  function num(x) { x = +x; return isFinite(x) ? x : 0; }
  C.clase = function (mg) { if (mg == null || !isFinite(mg)) return ''; var t = C.cfg.abcd; return mg >= t[0] ? 'A' : mg >= t[1] ? 'B' : mg >= t[2] ? 'C' : 'D'; };
  C.precioLista = function (s, lp) { if (!s) return 0; return num(s[lp]) || 0; };
  C.costo = function (s, sku, manual) { var m = manual && num(manual[sku]); if (m > 0) return m; return s && num(s.c) > 0 ? num(s.c) : null; };
  C.piso = function (c) { return c > 0 ? c / (1 - C.cfg.piso) : null; };

  /* línea: { sku, q, lp, d (dcto % sobre lista), pr (precio manual > 0 manda) }  ·  ctx: { pkg, manual, dG (dcto global %) } */
  C.linea = function (l, ctx) {
    var pkg = ctx.pkg || {}, s = (pkg.skus || {})[l.sku] || null, q = num(l.q), pl = C.precioLista(s, l.lp || 'l1');
    var p0 = num(l.pr) > 0 ? num(l.pr) : pl * (1 - num(l.d) / 100), dG = num(ctx.dG) / 100, p = p0 * (1 - dG), neto = q * p;
    var c = C.costo(s, l.sku, ctx.manual), mg = c != null && p > 0 ? 1 - c / p : null, mgM = c != null ? q * (p - c) : null;
    var st = s && s.st, disp = st ? num(st.d) : null, pal = s && s.pal && s.pal.u > 0 ? s.pal.u : null;
    var r = { sku: l.sku, s: s, desc: (s && s.d) || l.desc || '', um: (s && s.um) || '', q: q, lp: l.lp || 'l1', pl: pl, p0: p0, p: p, neto: neto, c: c, mg: mg, mgM: mgM,
      piso: C.piso(c), ceded: pl > 0 ? q * Math.max(0, pl - p) : 0, dEf: pl > 0 ? 1 - p / pl : null, clase: C.clase(mg), claseSku: (s && s.ab) || '',
      bajoPiso: mg != null && mg < C.cfg.piso, disp: disp, falta: disp != null && q > disp ? q - Math.max(0, disp) : 0, pal: pal, nPal: pal ? q / pal : null, manualC: !!(ctx.manual && num(ctx.manual[l.sku]) > 0), A: [] };
    if (!s) r.A.push([2, 'SKU no está en el archivo de datos']);
    if (!(p > 0)) r.A.push([3, 'Precio $0: ingresa un precio']);
    if (pl <= 0 && num(l.pr) > 0) r.A.push([1, 'Sin precio de lista: se usa el precio manual']);
    if (r.bajoPiso) r.A.push([3, 'Bajo el piso de ' + Math.round(C.cfg.piso * 100) + '% (piso ' + C.clp(r.piso) + ')']);
    if (c == null && pkg.perfil !== 'vendedor') r.A.push([1, 'Sin costo: margen sin calcular']);
    if (r.clase === 'D' || (!r.clase && r.claseSku === 'D')) r.A.push([3, 'Clase D: requiere autorización de Gerencia General']);
    var cl = r.clase || r.claseSku; if (cl === 'C' && r.dEf != null && r.dEf > 0.0005) r.A.push([2, 'Clase C se vende a precio lista, sin descuentos']);
    if (r.falta > 0) r.A.push([2, 'Stock disponible ' + C.nf(disp) + ': faltan ' + C.nf(r.falta)]);
    if (pal && Math.abs(r.nPal - Math.round(r.nPal)) > 1e-6 && r.nPal > 0.5) r.A.push([0, C.nf(r.nPal, 2) + ' pallets (no es pallet completo)']);
    r.worst = r.A.reduce(function (m, a) { return Math.max(m, a[0]); }, 0);
    return r;
  };
  C.totales = function (R) {
    var t = { neto: 0, netoC: 0, costo: 0, ceded: 0, n: R.length, sinCosto: 0, bajo: 0, claseD: 0, falta: 0, mix: { A: 0, B: 0, C: 0, D: 0, '': 0 }, mixSku: { A: 0, B: 0, C: 0, D: 0, '': 0 } };
    R.forEach(function (r) { t.neto += r.neto; t.ceded += r.ceded; if (r.c != null) { t.netoC += r.neto; t.costo += r.q * r.c; } else t.sinCosto++; if (r.bajoPiso) t.bajo++; if ((r.clase || r.claseSku) === 'D') t.claseD++; if (r.falta > 0) t.falta++; t.mix[r.clase] = (t.mix[r.clase] || 0) + r.neto; t.mixSku[r.claseSku] = (t.mixSku[r.claseSku] || 0) + r.neto; });
    t.mgM = t.netoC ? t.netoC - t.costo : null; t.mg = t.netoC ? t.mgM / t.netoC : null; t.clase = C.clase(t.mg);
    t.iva = t.neto * C.cfg.iva; t.total = t.neto + t.iva;
    t.dctoMax = t.netoC > 0 ? Math.max(0, 1 - t.costo / ((1 - C.cfg.piso) * t.netoC)) : null; // dcto global adicional que aún deja el mix en el piso
    return t;
  };
  C.dctoTramo = function (neto) { return neto >= 10e6 ? 10 : neto >= 5e6 ? 8 : neto >= 2e6 ? 5 : neto >= 0.5e6 ? 3 : 2; };
  /* sugerencia de descuento según política (sobre el neto a lista, sin dcto global) */
  C.dctoPolitica = function (tot, o) {
    o = o || {}; var r = { base: C.dctoTramo(tot.neto), fid: o.fid ? 1 : 0, cont: o.contado ? 2 : 0 }, msgs = [];
    r.pct = Math.min(13, r.base + r.fid + r.cont);
    if (o.vencida > 0) { r.pct = 0; msgs.push('Cliente con deuda vencida: no aplica descuento (condición no negociable).'); }
    else if (tot.mg != null) {
      if (tot.mg < C.cfg.piso) { r.pct = 0; msgs.push('El mix ya está bajo ' + Math.round(C.cfg.piso * 100) + '% sin descuento: no hay descuento.'); }
      else { var mx = Math.floor(tot.dctoMax * 1000) / 10; if (r.pct > mx) { msgs.push('Se baja a ' + C.nf(mx, 1) + '% para mantener el mix en ' + Math.round(C.cfg.piso * 100) + '% (primero se reducen los bonos).'); r.pct = Math.max(0, mx); } }
    } else msgs.push('Sin costo en el archivo: no se puede verificar el piso del mix.');
    r.msgs = msgs; return r;
  };
  C.autorizacion = function (tot, R, perfil) {
    var A = [];
    if (perfil === 'vendedor') {
      if (tot.claseD) A.push([3, tot.claseD + ' línea(s) clase D: Gerencia General debe autorizar la venta y cualquier descuento.']);
      A.push([1, 'La autorización por margen de la NV la hace Gerencia Comercial.']);
      return A;
    }
    if (tot.mg == null) { A.push([2, 'Sin costos: no se puede evaluar la autorización por margen.']); return A; }
    var cl = tot.clase;
    if (cl === 'A' || cl === 'B') A.push([0, 'Mix clase ' + cl + ' (' + C.pc(tot.mg) + '): autorizado.']);
    else if (tot.neto > C.cfg.umbralGG) A.push([3, 'Mix clase ' + cl + ' (' + C.pc(tot.mg) + ') en operación sobre ' + C.clp(C.cfg.umbralGG) + ': revisión con Gerencia General (consolidado diario).']);
    else A.push([2, 'Mix clase ' + cl + ' (' + C.pc(tot.mg) + ') bajo B: lo revisa Gerencia Comercial.']);
    if (tot.claseD) A.push([3, tot.claseD + ' línea(s) clase D: requieren autorización de Gerencia General.']);
    if (tot.bajo) A.push([2, tot.bajo + ' línea(s) bajo el piso de ' + Math.round(C.cfg.piso * 100) + '%.']);
    if (tot.sinCosto) A.push([1, tot.sinCosto + ' línea(s) sin costo: no entran al margen.']);
    return A;
  };
  /* efecto de la cotización en el margen del mes del vendedor (perfil Gerencia) */
  C.vendImpacto = function (v, tot) {
    if (!v || !v.mes) return null; var vm = num(v.mes[0]), cm = v.mes.length > 1 ? num(v.mes[1]) : null;
    var o = { meta: num(v.meta), venta: vm, ventaN: vm + tot.neto, pctMeta: v.meta ? vm / v.meta : null, pctMetaN: v.meta ? (vm + tot.neto) / v.meta : null };
    if (cm != null) { o.mg = vm ? 1 - cm / vm : null; var V2 = vm + tot.netoC, C2 = cm + tot.costo; o.mgN = V2 ? 1 - C2 / V2 : null; o.mgM = vm - cm; o.mgMN = V2 - C2; o.dPts = o.mg != null && o.mgN != null ? (o.mgN - o.mg) * 100 : null; }
    if (v.ano) { o.ventaAno = num(v.ano[0]); if (v.ano.length > 1) o.mgAno = num(v.ano[0]) ? 1 - num(v.ano[1]) / num(v.ano[0]) : null; }
    return o;
  };
  C.subImpacto = function (pkg, R) { // margen del mes del subgrupo (canal Ferretería) con y sin la cotización
    if (!pkg || !pkg.sub) return []; var g = {};
    R.forEach(function (r) { var sg = r.s && r.s.sg; if (!sg || r.c == null) return; var a = g[sg] || (g[sg] = { v: 0, c: 0 }); a.v += r.neto; a.c += r.q * r.c; });
    return Object.keys(g).map(function (sg) { var b = pkg.sub[sg] || [0, 0], v = num(b[0]), c = num(b[1]); return { sg: sg, antes: v ? 1 - c / v : null, despues: v + g[sg].v ? 1 - (c + g[sg].c) / (v + g[sg].v) : null, v: g[sg].v }; });
  };

  /* formato */
  C.nf = function (x, d) { if (x == null || !isFinite(x)) return '—'; return Number(x).toLocaleString('es-CL', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  C.clp = function (x) { return x == null || !isFinite(x) ? '—' : (x < 0 ? '-$' : '$') + C.nf(Math.abs(Math.round(x))); };
  C.pc = function (x, d) { return x == null || !isFinite(x) ? '—' : C.nf(100 * x, d == null ? 1 : d) + '%'; };
  C.fecha = function (d) { if (d == null || !isFinite(d)) return '—'; var x = new Date(d * 864e5); return ('0' + x.getUTCDate()).slice(-2) + '-' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '-' + x.getUTCFullYear(); };
  C.norm = function (s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); };
  C.rut = function (s) { return String(s == null ? '' : s).replace(/\./g, '').replace(/\s/g, '').replace(/-[\dkK]$/, '').replace(/\D/g, '').replace(/^0+/, ''); };
  C.rutFmt = function (b) { b = C.rut(b); if (!b) return ''; var s = 1, m = 0, x = b; for (; x; x = Math.floor(x / 10)) s = (s + x % 10 * (9 - m++ % 6)) % 11; var dv = s ? String(s - 1) : 'K'; return b.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + dv; };

  root.CotCore = C;
  if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
