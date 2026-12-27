const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../count.js');
test('words across scripts', () => {
  assert.equal(C.words("Hello, world! It's 2026.").length, 4);
  assert.equal(C.words('مرحبا بكم في مسقط').length, 4);
  assert.equal(C.words('എന്റെ പേര് ഫൈജാസ്').length, 3);
  assert.equal(C.words('नमस्ते दुनिया').length, 2);
});
test('stats', () => {
  const s = C.stats('Hello world. This is a test.\n\nمرحبا بكم.\nനമസ്കാരം');
  assert.equal(s.words, 9); assert.equal(s.paragraphs, 2); assert.equal(s.sentences, 4);
  assert.deepEqual(s.scripts, { Latin: 6, Arabic: 2, Malayalam: 1 });
  assert.equal(s.readSec, Math.round((6 / 238 + 2 / 180 + 1 / 150) * 60));
  assert.equal(C.stats('').words, 0); assert.equal(C.stats('').chars, 0);
  assert.equal(C.stats('ab cde').longest, 'cde'); assert.equal(C.stats('ab cde').avgWord, 2.5);
});
test('sms and bytes', () => {
  assert.deepEqual(C.sms('Hi'), { encoding: 'GSM-7', units: 2, parts: 1, perPart: 160 });
  assert.equal(C.sms('x'.repeat(161)).parts, 2); assert.equal(C.sms('€').units, 2);
  assert.deepEqual(C.sms('مرحبا'), { encoding: 'Unicode (UCS-2)', units: 5, parts: 1, perPart: 70 });
  assert.equal(C.sms('م'.repeat(71)).parts, 2);
  assert.equal(C.utf8('aé€😀'), 1 + 2 + 3 + 4);
});
test('keywords and duration', () => {
  const k = C.keywords('The car service. Car oil and car tyres. Oil check.', 3);
  assert.deepEqual(k[0], { word: 'car', count: 3, pct: 30 }); assert.equal(k[1].word, 'oil');
  assert.equal(C.duration(45), '45 sec'); assert.equal(C.duration(125), '2 min 5 sec'); assert.equal(C.duration(120), '2 min');
});
test('readability', () => {
  assert.equal(C.syllables('cat'), 1); assert.equal(C.syllables('table'), 2); assert.equal(C.syllables('reading'), 2); assert.equal(C.syllables('computer'), 3);
  const r = C.readability('The cat sat on the mat. It was a good day.'); assert.ok(r.ease > 90, r.ease); assert.equal(r.label, 'Very easy');
  const h = C.readability('Comprehensive organisational transformation necessitates considerable institutional commitment.'); assert.ok(h.ease < 30, h.ease);
  assert.equal(C.readability('مرحبا بكم'), null);
});
test('long sentences, phrases and doubles', () => {
  const long = 'one '.repeat(30).trim() + '. Short one.';
  assert.equal(C.longSentences(long, 25).length, 1); assert.equal(C.longSentences(long, 25)[0].words, 30);
  const p = C.phrases('oil change today. Book an oil change now. Oil change is cheap.', 2);
  assert.deepEqual(p[0], { phrase: 'oil change', count: 3 });
  assert.deepEqual(C.doubles('This is is a test the the end'), ['is', 'the']); assert.deepEqual(C.doubles('in in the'), ['in']);
});
test('extras, gsm and cleanup', () => {
  const e = C.extras('Hi @ali see #Muscat #عمان https://x.com mail a@b.com 😀 costs 12.5');
  assert.equal(e.hashtags, 2); assert.equal(e.mentions, 1); assert.equal(e.links, 1); assert.equal(e.emails, 1); assert.equal(e.emoji, 1); assert.ok(e.numbers >= 1);
  assert.deepEqual(C.nonGsm('It’s “ok”').map(x => x.ch).sort(), ['’', '“', '”'].sort());
  assert.equal(C.gsmFix('It’s “ok” — fine…'), 'It\'s "ok" - fine...'); assert.equal(C.sms(C.gsmFix('It’s')).encoding, 'GSM-7');
  assert.equal(C.clean('  a   b ,c \n\n\n\n d  '), 'a b,c\n\nd');
  assert.equal(C.changeCase('hello world. new day', 'sentence'), 'Hello world. New day'); assert.equal(C.changeCase('hello big world', 'title'), 'Hello Big World');
  assert.deepEqual(C.goal(250, 500), { pct: 50, left: 250, over: 0, done: false }); assert.equal(C.goal(5, 0), null);
  assert.ok(C.report('Hello world.').includes('Words: 2'));
});
