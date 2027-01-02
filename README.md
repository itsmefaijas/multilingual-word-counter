# Multilingual Word Counter

A word and character counter that gets it right for English, Arabic, Malayalam, Hindi and mixed text. It counts letters the way people see them, splits words with the browser's language-aware segmenter, and estimates reading time per script.

**Live demo:** https://itsmefaijas.github.io/multilingual-word-counter/

## What it shows

- Words, characters (with and without spaces), sentences, paragraphs, average word length, UTF-8 bytes
- Reading time using a speed per script (English 238, Arabic 180, Malayalam 150 words per minute) and speaking time
- SMS parts: GSM-7 (160 / 153) or Unicode (70 / 67), important for Arabic and Malayalam texts
- Limits for X, Instagram, SEO title and description, YouTube title and LinkedIn
- Top keywords with density, skipping common English words
- Reading ease (Flesch) and grade for English, with a list of long sentences
- Repeated phrases and words typed twice in a row ("the the")
- Hashtags, mentions, emoji, links and numbers
- Shows which characters force an SMS into Unicode and swaps curly quotes, dashes and the like for plain ones
- Change case (UPPER, lower, Title, Sentence) for the whole text or a selection, tidy extra spaces, with undo
- Word goal with a progress bar, your own character limits, and counts for selected text
- Several drafts, open a .txt file, download a report
- Your text is saved only in this browser

## Use the library

```js
const Count = require('./count.js');
Count.stats('مرحبا بكم in Muscat').words; // 4
Count.sms('مرحبا').parts;                  // 1 (Unicode)
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
