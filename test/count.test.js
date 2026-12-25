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
