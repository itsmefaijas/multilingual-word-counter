(function () {
  'use strict';
  var C = window.Count, $ = function (id) { return document.getElementById(id); }, KEY = 'mwc-text', DK = 'mwc-drafts', LK = 'mwc-limits', GK = 'mwc-goal', last = null, undoText = null;
  var drafts = [], cur = 0, myLimits = [];
  try { drafts = JSON.parse(localStorage.getItem(DK)) || []; myLimits = JSON.parse(localStorage.getItem(LK)) || []; $('goal').value = localStorage.getItem(GK) || ''; } catch (e) {}
  if (!drafts.length) { var old = ''; try { old = localStorage.getItem(KEY) || ''; } catch (e) {} drafts = [{ name: 'Draft 1', text: old }]; }
  function store() { try { localStorage.setItem(DK, JSON.stringify(drafts)); localStorage.setItem(LK, JSON.stringify(myLimits)); localStorage.setItem(GK, $('goal').value); } catch (e) {} }
  function paintDrafts() { var d = $('drafts'); d.textContent = ''; drafts.forEach(function (x, i) { var o = document.createElement('option'); o.value = i; o.textContent = x.name + ' (' + C.stats(x.text).words + ' words)'; d.appendChild(o); }); d.value = cur; $('delDraft').disabled = drafts.length < 2; }
  var LIMITS = [['X post', 280], ['Instagram caption', 2200], ['Meta description (SEO)', 160], ['Page title (SEO)', 60], ['YouTube title', 100], ['LinkedIn post', 3000]];
  $('text').value = drafts[0].text;
  function cell(tag, t) { var e = document.createElement(tag); e.textContent = t; return e; }
  function row(tb, cells) { var tr = document.createElement('tr'); cells.forEach(function (c) { tr.appendChild(cell('td', c)); }); tb.appendChild(tr); }
  function render() {
    var t = $('text').value, s = C.stats(t); last = s;
    var box = $('stats'); box.textContent = '';
    var ex = C.extras(t);
    [['Words', s.words], ['Characters', s.chars], ['Without spaces', s.charsNoSpaces], ['Sentences', s.sentences], ['Paragraphs', s.paragraphs], ['Reading time', C.duration(s.readSec)], ['Speaking time', C.duration(s.speakSec)], ['Avg word length', s.avgWord], ['UTF-8 bytes', s.bytes], ['SMS parts', s.sms.parts + ' (' + s.sms.encoding + ')'], ['Lines', s.lines], ['Hashtags', ex.hashtags], ['Mentions', ex.mentions], ['Emoji', ex.emoji], ['Links', ex.links], ['Numbers', ex.numbers]].forEach(function (x) { var d = document.createElement('div'), b = cell('b', x[1]); d.appendChild(b); d.appendChild(document.createTextNode(x[0])); box.appendChild(d); });
    var lim = $('limits'); lim.textContent = '';
    LIMITS.concat(myLimits).forEach(function (l, li) { var p = document.createElement('div'), left = l[1] - s.chars; p.textContent = l[0] + ': ' + s.chars + ' / ' + l[1] + (left < 0 ? ' (' + (-left) + ' over)' : ' (' + left + ' left)'); if (left < 0) p.className = 'over'; if (li >= LIMITS.length) { var x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.className = 'mini'; x.setAttribute('aria-label', 'Remove ' + l[0]); x.onclick = function () { myLimits.splice(li - LIMITS.length, 1); store(); render(); }; p.appendChild(x); } lim.appendChild(p); });
    var sms = document.createElement('div'); sms.textContent = 'SMS: ' + s.sms.units + ' units, ' + s.sms.perPart + ' per part (' + s.sms.encoding + '). Arabic, Malayalam or emoji switch SMS to Unicode, which fits only 70 per part.'; lim.appendChild(sms);
    var sc = $('scripts'); sc.textContent = ''; Object.keys(s.scripts).forEach(function (k) { row(sc, [k, String(s.scripts[k]), C.READ[k] + ' words/min']); });
    if (!Object.keys(s.scripts).length) row(sc, ['—', '0', '']);
    var kw = $('kw'); kw.textContent = ''; C.keywords(t, 10, $('stop').checked).forEach(function (k) { row(kw, [k.word, String(k.count), k.pct + '%']); });
    // SMS helper
    var g = $('gsm'); g.textContent = ''; var bad = C.nonGsm(t);
    if (bad.length && t) { var fixable = bad.filter(function (b) { return b.fix; }); g.appendChild(cell('span', 'Unicode because of: ' + bad.slice(0, 12).map(function (b) { return b.ch === ' ' ? 'space' : b.ch; }).join(' ') + (bad.length > 12 ? ' …' : '') + '. '));
      if (fixable.length) { var fb = cell('button', 'Swap ' + fixable.length + ' look-alike character' + (fixable.length > 1 ? 's' : '') + ' for plain ones'); fb.type = 'button'; fb.onclick = function () { setText(C.gsmFix($('text').value)); }; g.appendChild(fb); } }
    // readability
    var r = C.readability(t), rd = $('read'); rd.textContent = '';
    if (r) { rd.appendChild(cell('p', 'Reading ease ' + r.ease + ' · ' + r.label + ' · about grade ' + r.grade + ' · ' + r.wordsPerSentence + ' words per sentence · ' + r.syllablesPerWord + ' syllables per word')); var bar = document.createElement('div'); bar.className = 'ease'; var f = document.createElement('i'); f.style.width = Math.max(0, Math.min(100, r.ease)) + '%'; bar.appendChild(f); rd.appendChild(bar); rd.appendChild(cell('p', 'For English text. 60 or more is easy for most readers; shorter sentences and shorter words raise the score.')).className = 'note'; }
    else rd.appendChild(cell('p', 'Reading ease is worked out for English text. Add some English to see it.')).className = 'note';
    var ls = C.longSentences(t, +$('maxLen').value), ol = $('longs'); ol.textContent = '';
    ls.slice(0, 8).forEach(function (x) { var li = cell('li', x.text.length > 160 ? x.text.slice(0, 160) + '…' : x.text); li.appendChild(cell('b', ' ' + x.words + ' words')); ol.appendChild(li); });
    if (!ls.length) ol.appendChild(cell('li', 'None. Nice and readable.'));
    var dbl = C.doubles(t); var dc = {}; dbl.forEach(function (x) { var k = x.toLowerCase(); dc[k] = (dc[k] || 0) + 1; }); $('doubles').textContent = dbl.length ? 'Word typed twice in a row: ' + Object.keys(dc).map(function (x) { return '"' + x + ' ' + x + '"' + (dc[x] > 1 ? ' ×' + dc[x] : ''); }).join(', ') : 'No doubled words.';
    var ph = $('phr'); ph.textContent = ''; C.phrases(t, 3, 5).concat(C.phrases(t, 2, 8)).slice(0, 10).forEach(function (x) { row(ph, [x.phrase, String(x.count)]); }); if (!ph.children.length) row(ph, ['No phrase repeats yet', '']);
    // goal
    var gl = C.goal(s.words, $('goal').value); $('goalbar').hidden = !gl;
    if (gl) { $('goalfill').style.width = gl.pct + '%'; $('goalfill').className = gl.done ? 'done' : ''; $('goaltext').textContent = gl.done ? '🎉 Goal reached' + (gl.over ? ', ' + gl.over + ' over' : '') : gl.pct + '% · ' + gl.left + ' words to go'; }
    drafts[cur].text = t; store(); var opt = $('drafts').options[cur]; if (opt) opt.textContent = drafts[cur].name + ' (' + s.words + ' words)';
    try { localStorage.setItem(KEY, t); } catch (e) {}
  }
  function setText(v) { undoText = $('text').value; $('undo').disabled = false; $('text').value = v; render(); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-case]'), function (b) { b.onclick = function () { var ta = $('text'), a = ta.selectionStart, z = ta.selectionEnd, v = ta.value; if (z > a) setText(v.slice(0, a) + C.changeCase(v.slice(a, z), b.dataset.case) + v.slice(z)); else setText(C.changeCase(v, b.dataset.case)); }; });
  $('tidy').onclick = function () { setText(C.clean($('text').value)); };
  $('undo').onclick = function () { if (undoText == null) return; $('text').value = undoText; undoText = null; $('undo').disabled = true; render(); };
  function selInfo() { var ta = $('text'), v = ta.value.slice(ta.selectionStart, ta.selectionEnd); if (!v) { $('sel').textContent = ''; return; } var x = C.stats(v); $('sel').textContent = 'Selected: ' + x.words + ' words, ' + x.chars + ' characters'; }
  ['select', 'keyup', 'mouseup'].forEach(function (k) { $('text').addEventListener(k, selInfo); });
  $('goal').addEventListener('input', render); $('maxLen').onchange = render;
  $('addLimit').onclick = function () { var n = $('myName').value.trim(), m = +$('myMax').value; if (!n || !(m > 0)) return; myLimits.push([n, m]); $('myName').value = ''; $('myMax').value = ''; store(); render(); };
  $('drafts').onchange = function () { cur = +$('drafts').value; $('text').value = drafts[cur].text; undoText = null; $('undo').disabled = true; render(); };
  $('newDraft').onclick = function () { var n = 1; while (drafts.some(function (d) { return d.name === 'Draft ' + n; })) n++; drafts.push({ name: 'Draft ' + n, text: '' }); cur = drafts.length - 1; paintDrafts(); $('text').value = ''; render(); $('text').focus(); };
  $('delDraft').onclick = function () { if (drafts.length < 2 || !confirm('Delete "' + drafts[cur].name + '"?')) return; drafts.splice(cur, 1); cur = 0; paintDrafts(); $('text').value = drafts[0].text; render(); };
  $('open').onchange = function () { var f = this.files[0]; if (!f) return; f.text().then(function (txt) { drafts.push({ name: f.name.replace(/\.[^.]+$/, '').slice(0, 30), text: txt }); cur = drafts.length - 1; paintDrafts(); $('text').value = txt; render(); }); this.value = ''; };
  $('dl').onclick = function () { var b = new Blob([C.report($('text').value) + '\n'], { type: 'text/plain' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'word-count-report.txt'; document.body.appendChild(a); a.click(); a.remove(); };
  paintDrafts();
  $('text').addEventListener('input', render); $('stop').addEventListener('change', render);
  $('clear').onclick = function () { $('text').value = ''; render(); $('text').focus(); };
  $('copy').onclick = function () { var s = last; navigator.clipboard.writeText(s.words + ' words, ' + s.chars + ' characters, ' + s.sentences + ' sentences, about ' + C.duration(s.readSec) + ' to read.').then(function () { $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy summary'; }, 1200); }); };
  render();
})();
