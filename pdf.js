/* MiniPDF · generador PDF vectorial liviano (Helvetica / Helvetica-Bold, WinAnsi: tildes, ñ, °, €, comillas)
 * Sin dependencias, funciona offline. Coordenadas en puntos con origen arriba-izquierda. A4 = 595 × 842. */
(function (root) {
  'use strict';
  var WID = {"Helvetica":[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,556,222,556,333,1000,556,556,333,1000,667,333,1000,556,611,556,556,222,222,333,333,350,556,1000,333,1000,500,333,944,556,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],"Helvetica-Bold":[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,611,278,556,500,1000,556,556,333,1000,667,333,1000,611,611,611,611,278,278,500,500,350,556,1000,333,1000,556,333,944,611,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};
  var CP = { 0x20AC: 128, 0x201A: 130, 0x0192: 131, 0x201E: 132, 0x2026: 133, 0x2020: 134, 0x2021: 135, 0x02C6: 136, 0x2030: 137, 0x0160: 138, 0x2039: 139, 0x0152: 140, 0x017D: 142, 0x2018: 145, 0x2019: 146, 0x201C: 147, 0x201D: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x02DC: 152, 0x2122: 153, 0x0161: 154, 0x203A: 155, 0x0153: 156, 0x017E: 158, 0x0178: 159 };
  function code(ch) { var c = ch.charCodeAt(0); if (c >= 32 && c < 127) return c; if (c >= 160 && c <= 255) return c; if (CP[c]) return CP[c]; if (c === 9) return 32; if (c === 0x2264) return 60; if (c === 0x2265) return 62; if (c === 0x2192) return 62; if (c === 0x25B2 || c === 0x25BC) return 149; return 63; }
  function clean(s) { return String(s == null ? '' : s).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/[\r\n]+/g, ' '); }
  function MiniPDF(opt) { opt = opt || {}; this.W = opt.w || 595.28; this.H = opt.h || 841.89; this.pages = []; this.cur = null; this.meta = opt.meta || {}; }
  MiniPDF.prototype.addPage = function () { this.cur = []; this.pages.push(this.cur); return this; };
  MiniPDF.prototype.width = function (s, size, bold) { s = clean(s); var w = WID[bold ? 'Helvetica-Bold' : 'Helvetica'], t = 0; for (var i = 0; i < s.length; i++) { var c = code(s[i]); t += w[c - 32] || 556; } return t * (size || 10) / 1000; };
  MiniPDF.prototype.fit = function (s, size, bold, maxW) { s = clean(s); if (this.width(s, size, bold) <= maxW) return s; var e = '…'; while (s.length > 1 && this.width(s + e, size, bold) > maxW) s = s.slice(0, -1); return s.replace(/\s+$/, '') + e; };
  MiniPDF.prototype.wrap = function (s, size, bold, maxW) { var words = clean(s).split(/\s+/).filter(Boolean), lines = [], ln = ''; for (var i = 0; i < words.length; i++) { var t = ln ? ln + ' ' + words[i] : words[i]; if (this.width(t, size, bold) <= maxW || !ln) ln = t; else { lines.push(ln); ln = words[i]; } } if (ln) lines.push(ln); return lines.map(function (l) { return this.fit(l, size, bold, maxW); }, this); };
  function col(c) { return c ? (c[0] / 255).toFixed(3) + ' ' + (c[1] / 255).toFixed(3) + ' ' + (c[2] / 255).toFixed(3) : '0 0 0'; }
  function hex(s) { var h = ''; for (var i = 0; i < s.length; i++) { var c = code(s[i]); h += (c < 16 ? '0' : '') + c.toString(16); } return '<' + h + '>'; }
  MiniPDF.prototype.text = function (x, y, s, o) {
    o = o || {}; s = clean(s); if (!s) return this; var size = o.size || 10, bold = !!o.bold, w = this.width(s, size, bold);
    if (o.maxW && w > o.maxW) { s = this.fit(s, size, bold, o.maxW); w = this.width(s, size, bold); }
    var xx = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    this.cur.push('BT ' + col(o.color) + ' rg /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + xx.toFixed(2) + ' ' + (this.H - y).toFixed(2) + ' Td ' + hex(s) + ' Tj ET'); return this;
  };
  MiniPDF.prototype.rect = function (x, y, w, h, o) { o = o || {}; var c = []; if (o.fill) c.push(col(o.fill) + ' rg'); if (o.stroke) c.push(col(o.stroke) + ' RG ' + (o.lw || 0.6) + ' w'); c.push(x.toFixed(2) + ' ' + (this.H - y - h).toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re ' + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S')); this.cur.push('q ' + c.join(' ') + ' Q'); return this; };
  MiniPDF.prototype.line = function (x1, y1, x2, y2, o) { o = o || {}; this.cur.push('q ' + col(o.color || [148, 163, 184]) + ' RG ' + (o.lw || 0.5) + ' w ' + x1.toFixed(2) + ' ' + (this.H - y1).toFixed(2) + ' m ' + x2.toFixed(2) + ' ' + (this.H - y2).toFixed(2) + ' l S Q'); return this; };
  MiniPDF.prototype.output = function () {
    var objs = [], add = function (s) { objs.push(s); return objs.length; };
    var f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var pagesId = objs.length + 1; objs.push(null); var kids = [];
    for (var i = 0; i < this.pages.length; i++) {
      var content = this.pages[i].join('\n'), cid = add('<< /Length ' + utf8len(content) + ' >>\nstream\n' + content + '\nendstream');
      kids.push(add('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + this.W + ' ' + this.H + '] /Resources << /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R >> >> /Contents ' + cid + ' 0 R >>'));
    }
    objs[pagesId - 1] = '<< /Type /Pages /Kids [' + kids.map(function (k) { return k + ' 0 R'; }).join(' ') + '] /Count ' + kids.length + ' >>';
    var info = add('<< /Title ' + hex(this.meta.title || 'Documento') + ' /Author ' + hex(this.meta.author || 'Grupo Vector') + ' /Producer (MiniPDF Cotizador Vector) >>');
    var cat = add('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
    var out = '%PDF-1.4\n', offs = [];
    for (var j = 0; j < objs.length; j++) { offs.push(utf8len(out)); out += (j + 1) + ' 0 obj\n' + objs[j] + '\nendobj\n'; }
    var xref = utf8len(out); out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    offs.forEach(function (o) { out += ('0000000000' + o).slice(-10) + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + cat + ' 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    var b = new Uint8Array(out.length); for (var k = 0; k < out.length; k++) b[k] = out.charCodeAt(k) & 255; return b;
  };
  function utf8len(s) { return s.length; } // todo el contenido es ASCII (texto en hex)
  root.MiniPDF = MiniPDF;
  if (typeof module !== 'undefined') module.exports = MiniPDF;
})(typeof window !== 'undefined' ? window : globalThis);
