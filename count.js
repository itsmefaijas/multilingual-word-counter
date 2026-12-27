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
  /** rough English syllable count used for readability */
  function syllables(word) {
    var w = String(word).toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    var m = w.match(/[aeiouy]{1,2}/g); return Math.max(1, m ? m.length : 1);
  }
  /** Flesch reading ease and grade for the Latin-script part of the text */
  function readability(text) {
    var s = String(text || ''), w = words(s).filter(function (x) { return script(x) === 'Latin'; }), sents = sentences(s).filter(function (x) { return /\p{Script=Latin}/u.test(x); }).length || (w.length ? 1 : 0);
    if (w.length < 1) return null;
    var syl = w.reduce(function (a, x) { return a + syllables(x); }, 0), wps = w.length / sents, spw = syl / w.length;
    var ease = Math.round((206.835 - 1.015 * wps - 84.6 * spw) * 10) / 10, grade = Math.round((0.39 * wps + 11.8 * spw - 15.59) * 10) / 10;
    var label = ease >= 90 ? 'Very easy' : ease >= 70 ? 'Easy' : ease >= 60 ? 'Plain English' : ease >= 50 ? 'Fairly hard' : ease >= 30 ? 'Hard' : 'Very hard';
    return { ease: ease, grade: Math.max(0, grade), label: label, wordsPerSentence: Math.round(wps * 10) / 10, syllablesPerWord: Math.round(spw * 100) / 100 };
  }
  /** sentences longer than max words */
  function longSentences(text, max) {
    max = max || 25; return sentences(String(text || '')).map(function (x) { return { text: x.trim(), words: words(x).length }; }).filter(function (x) { return x.words > max; }).sort(function (a, b) { return b.words - a.words; });
  }
  /** repeated phrases of n words, at least twice */
  function phrases(text, n, k) {
    var w = words(String(text || '')).map(function (x) { return x.toLowerCase(); }), f = {};
    for (var i = 0; i + n <= w.length; i++) { var p = w.slice(i, i + n); if (p.every(function (x) { return STOP.indexOf(x) >= 0; })) continue; var key = p.join(' '); f[key] = (f[key] || 0) + 1; }
    return Object.keys(f).filter(function (x) { return f[x] > 1; }).map(function (x) { return { phrase: x, count: f[x] }; }).sort(function (a, b) { return b.count - a.count || (a.phrase < b.phrase ? -1 : 1); }).slice(0, k || 10);
  }
  /** the same word twice in a row: "the the" */
  function doubles(text) {
    var out = [], re = /(^|[^\p{L}\p{M}])([\p{L}\p{M}]+)\s+\2(?![\p{L}\p{M}])/giu, m;
    while ((m = re.exec(String(text || '')))) { out.push(m[2]); re.lastIndex = m.index + m[0].length - m[2].length; }
    return out;
  }
  /** hashtags, mentions, links, emails, emoji and numbers in the text */
  function extras(text) {
    var s = String(text || '');
    var emoji = graphemes(s).filter(function (g) { return /\p{Extended_Pictographic}/u.test(g); }).length;
    return {
      hashtags: s.match(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu) ? s.match(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu).length : 0,
      mentions: (s.match(/(^|\s)@[\w.]+/g) || []).length,
      links: (s.match(/https?:\/\/\S+|www\.\S+/gi) || []).length,
      emails: (s.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []).length,
      emoji: emoji, numbers: (s.match(/\p{N}+(?:[.,]\p{N}+)?/gu) || []).length
    };
  }
  /** characters that push an SMS to Unicode, and a version with look-alike swaps */
  var GSM_SWAP = { '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', ' ': ' ', '•': '-', '´': "'" };
  function nonGsm(s) { var seen = {}; Array.from(String(s || '')).forEach(function (c) { if (GSM.indexOf(c) < 0 && GSM_EXT.indexOf(c) < 0) seen[c] = (seen[c] || 0) + 1; }); return Object.keys(seen).map(function (c) { return { ch: c, count: seen[c], fix: GSM_SWAP[c] || null }; }); }
  function gsmFix(s) { return String(s || '').replace(/[‘’“”–—… •´]/g, function (c) { return GSM_SWAP[c]; }); }
  /** tidy text: opts.spaces, opts.emptyLines, opts.trim */
  function clean(s, o) {
    s = String(s || ''); o = o || { spaces: true, emptyLines: true, trim: true };
    if (o.spaces) s = s.replace(/[ \t\u00A0]{2,}/g, ' ').replace(/ +([,.!?;:،؛؟])/g, '$1');
    if (o.trim) s = s.split('\n').map(function (l) { return l.trim(); }).join('\n').trim();
    if (o.emptyLines) s = s.replace(/\n{3,}/g, '\n\n');
    return s;
  }
  function changeCase(s, mode) {
    s = String(s || '');
    if (mode === 'upper') return s.toUpperCase(); if (mode === 'lower') return s.toLowerCase();
    if (mode === 'title') return s.toLowerCase().replace(/(^|[\s\-("'])(\p{Ll})/gu, function (m, a, b) { return a + b.toUpperCase(); });
    if (mode === 'sentence') return s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{Ll})/gu, function (m, a, b) { return a + b.toUpperCase(); });
    return s;
  }
  /** writing goal progress */
  function goal(n, target) { target = +target || 0; if (!target) return null; var pct = Math.min(100, Math.round(n / target * 100)); return { pct: pct, left: Math.max(0, target - n), over: Math.max(0, n - target), done: n >= target }; }
  function report(text) {
    var s = stats(text), r = readability(text), e = extras(text);
    return ['Words: ' + s.words, 'Characters: ' + s.chars, 'Without spaces: ' + s.charsNoSpaces, 'Sentences: ' + s.sentences, 'Paragraphs: ' + s.paragraphs, 'Reading time: ' + duration(s.readSec), 'Speaking time: ' + duration(s.speakSec), 'SMS: ' + s.sms.parts + ' parts (' + s.sms.encoding + ')']
      .concat(r ? ['Reading ease (English): ' + r.ease + ' ' + r.label + ', grade ' + r.grade] : [])
      .concat(Object.keys(s.scripts).map(function (k) { return k + ' words: ' + s.scripts[k]; }))
      .concat(['Hashtags: ' + e.hashtags, 'Emoji: ' + e.emoji, 'Links: ' + e.links]).join('\n');
  }
  return { syllables: syllables, readability: readability, longSentences: longSentences, phrases: phrases, doubles: doubles, extras: extras, nonGsm: nonGsm, gsmFix: gsmFix, clean: clean, changeCase: changeCase, goal: goal, report: report, READ: READ, SPEAK: SPEAK, words: words, graphemes: graphemes, sentences: sentences, script: script, sms: sms, utf8: utf8, stats: stats, keywords: keywords, duration: duration };
});
