/* Multilingual text statistics. Browser: window.Count. Node: require('./count.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Count = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SCRIPTS = [['Latin', /\p{Script=Latin}/u], ['Arabic', /\p{Script=Arabic}/u], ['Malayalam', /\p{Script=Malayalam}/u], ['Devanagari', /\p{Script=Devanagari}/u], ['Tamil', /\p{Script=Tamil}/u], ['Other', /\p{L}/u]];
  // average silent reading speed (words per minute) used for estimates
  var READ = { Latin: 238, Arabic: 180, Malayalam: 150, Devanagari: 180, Tamil: 150, Other: 200 }, SPEAK = 130;
  var STOP = 'a an the and or but if of to in on at for with by from is are was were be been it this that these those as not no do does did have has had i you he she we they them his her their our your my me us so than then there here what which who will would can could should about into over also just only very more most up out'.split(' ');
  function seg(s, g) { if (typeof Intl !== 'undefined' && Intl.Segmenter) return Array.from(new Intl.Segmenter(undefined, { granularity: g }).segment(s)); return null; }
  function words(s) {
    var w = seg(s, 'word');
    if (w) return w.filter(function (x) { return x.isWordLike; }).map(function (x) { return x.segment; });
    return (s.match(/[\p{L}\p{M}\p{N}'’_-]+/gu) || []);
  }
  function graphemes(s) { var g = seg(s, 'grapheme'); return g ? g.map(function (x) { return x.segment; }) : Array.from(s); }
  function sentences(s) { var x = seg(s, 'sentence'); return x ? x.map(function (y) { return y.segment; }).filter(function (y) { return /[\p{L}\p{N}]/u.test(y); }) : (s.match(/[^.!?؟।]+[.!?؟।]*/g) || []).filter(function (y) { return y.trim(); }); }
  function script(word) { for (var i = 0; i < SCRIPTS.length; i++) if (SCRIPTS[i][1].test(word)) return SCRIPTS[i][0]; return 'Other'; }
  /** GSM-7 check for SMS length */
  var GSM = '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà', GSM_EXT = '^{}\\[~]|€';
  function sms(s) {
    var gsm = true, units = 0;
    for (var i = 0; i < s.length; i++) { var c = s[i]; if (GSM.indexOf(c) >= 0) units++; else if (GSM_EXT.indexOf(c) >= 0) units += 2; else { gsm = false; break; } }
    if (!gsm) { units = s.length; return { encoding: 'Unicode (UCS-2)', units: units, parts: units <= 70 ? (units ? 1 : 0) : Math.ceil(units / 67), perPart: units <= 70 ? 70 : 67 }; }
    return { encoding: 'GSM-7', units: units, parts: units <= 160 ? (units ? 1 : 0) : Math.ceil(units / 153), perPart: units <= 160 ? 160 : 153 };
  }
  function utf8(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.codePointAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; if (c > 0xFFFF) i++; } return n; }
  function stats(text) {
    var s = String(text || ''), w = words(s), g = graphemes(s), by = {};
    w.forEach(function (x) { var k = script(x); by[k] = (by[k] || 0) + 1; });
    var minutes = Object.keys(by).reduce(function (m, k) { return m + by[k] / READ[k]; }, 0);
    var lens = w.map(function (x) { return graphemes(x).length; });
    return {
      words: w.length, chars: g.length, charsNoSpaces: g.filter(function (c) { return !/^\s+$/.test(c); }).length,
      sentences: sentences(s).length, paragraphs: s.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length, lines: s ? s.split('\n').length : 0,
      scripts: by, readSec: Math.round(minutes * 60), speakSec: Math.round(w.length / SPEAK * 60),
      avgWord: lens.length ? Math.round(lens.reduce(function (a, b) { return a + b; }, 0) / lens.length * 10) / 10 : 0,
      longest: w.reduce(function (a, b) { return graphemes(b).length > graphemes(a).length ? b : a; }, ''),
      bytes: utf8(s), sms: sms(s)
    };
  }
  /** keyword density: top n words (lower-cased; English stop words skipped unless keepStop) */
  function keywords(text, n, keepStop) {
    var f = {}, w = words(String(text || '')).map(function (x) { return x.toLowerCase(); }), total = w.length;
    w.forEach(function (x) { if (/^\d+$/.test(x) || (!keepStop && STOP.indexOf(x) >= 0) || x.length < 2) return; f[x] = (f[x] || 0) + 1; });
    return Object.keys(f).map(function (k) { return { word: k, count: f[k], pct: Math.round(f[k] / total * 1000) / 10 }; }).sort(function (a, b) { return b.count - a.count || (a.word < b.word ? -1 : 1); }).slice(0, n || 10);
  }
  function duration(sec) { if (sec < 60) return sec + ' sec'; var m = Math.floor(sec / 60), s = sec % 60; return m + ' min' + (s ? ' ' + s + ' sec' : ''); }
  return { READ: READ, SPEAK: SPEAK, words: words, graphemes: graphemes, sentences: sentences, script: script, sms: sms, utf8: utf8, stats: stats, keywords: keywords, duration: duration };
});
