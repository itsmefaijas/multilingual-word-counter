(function () {
  'use strict';
  var C = window.Count, $ = function (id) { return document.getElementById(id); }, KEY = 'mwc-text', last = null;
  var LIMITS = [['X post', 280], ['Instagram caption', 2200], ['Meta description (SEO)', 160], ['Page title (SEO)', 60], ['YouTube title', 100], ['LinkedIn post', 3000]];
  try { $('text').value = localStorage.getItem(KEY) || ''; } catch (e) {}
  function cell(tag, t) { var e = document.createElement(tag); e.textContent = t; return e; }
  function row(tb, cells) { var tr = document.createElement('tr'); cells.forEach(function (c) { tr.appendChild(cell('td', c)); }); tb.appendChild(tr); }
  function render() {
    var t = $('text').value, s = C.stats(t); last = s;
    var box = $('stats'); box.textContent = '';
    [['Words', s.words], ['Characters', s.chars], ['Without spaces', s.charsNoSpaces], ['Sentences', s.sentences], ['Paragraphs', s.paragraphs], ['Reading time', C.duration(s.readSec)], ['Speaking time', C.duration(s.speakSec)], ['Avg word length', s.avgWord], ['UTF-8 bytes', s.bytes], ['SMS parts', s.sms.parts + ' (' + s.sms.encoding + ')']].forEach(function (x) { var d = document.createElement('div'), b = cell('b', x[1]); d.appendChild(b); d.appendChild(document.createTextNode(x[0])); box.appendChild(d); });
    var lim = $('limits'); lim.textContent = '';
    LIMITS.forEach(function (l) { var p = document.createElement('div'), left = l[1] - s.chars; p.textContent = l[0] + ': ' + s.chars + ' / ' + l[1] + (left < 0 ? ' (' + (-left) + ' over)' : ' (' + left + ' left)'); if (left < 0) p.className = 'over'; lim.appendChild(p); });
    var sms = document.createElement('div'); sms.textContent = 'SMS: ' + s.sms.units + ' units, ' + s.sms.perPart + ' per part (' + s.sms.encoding + '). Arabic, Malayalam or emoji switch SMS to Unicode, which fits only 70 per part.'; lim.appendChild(sms);
    var sc = $('scripts'); sc.textContent = ''; Object.keys(s.scripts).forEach(function (k) { row(sc, [k, String(s.scripts[k]), C.READ[k] + ' words/min']); });
    if (!Object.keys(s.scripts).length) row(sc, ['—', '0', '']);
    var kw = $('kw'); kw.textContent = ''; C.keywords(t, 10, $('stop').checked).forEach(function (k) { row(kw, [k.word, String(k.count), k.pct + '%']); });
    try { localStorage.setItem(KEY, t); } catch (e) {}
  }
  $('text').addEventListener('input', render); $('stop').addEventListener('change', render);
  $('clear').onclick = function () { $('text').value = ''; render(); $('text').focus(); };
  $('copy').onclick = function () { var s = last; navigator.clipboard.writeText(s.words + ' words, ' + s.chars + ' characters, ' + s.sentences + ' sentences, about ' + C.duration(s.readSec) + ' to read.').then(function () { $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy summary'; }, 1200); }); };
  render();
})();
