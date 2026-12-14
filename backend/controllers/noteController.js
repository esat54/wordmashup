const { GoogleGenerativeAI } = require('@google/generative-ai');
const Note = require('../models/noteModel');
const { NOTE_MAX_LENGTH, NOTE_CATEGORIES, LEARNED_CATEGORIES } = require('../models/noteModel');

const TESTER_EMAIL = 'tester@gmail.com';

function isTester(req) {
    return req.user?.email === TESTER_EMAIL;
}

exports.getNotes = async (req, res) => {
    try {
        if (isTester(req)) {
            return res.status(403).json({ error: 'Forbidden', message: 'Tester hesabı bu özelliği kullanamaz' });
        }

        const note = await Note.findOne({ userId: req.userId });

        const result = {};
        NOTE_CATEGORIES.forEach((category) => {
            result[category] = note?.[category] || '';
        });

        const learned = {};
        LEARNED_CATEGORIES.forEach((category) => {
            learned[category] = note?.learned?.[category] || '';
        });

        res.json({ notes: result, learned });
    } catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({ error: 'Internal Server Error', message: error.message });
    }
};

exports.updateNote = async (req, res) => {
    try {
        if (isTester(req)) {
            return res.status(403).json({ error: 'Forbidden', message: 'Tester hesabı bu özelliği kullanamaz' });
        }

        const { category } = req.params;
        const { text, learned } = req.body;

        if (!NOTE_CATEGORIES.includes(category)) {
            return res.status(400).json({ error: 'Validation Error', message: 'Geçersiz kategori' });
        }

        if (typeof text !== 'string') {
            return res.status(400).json({ error: 'Validation Error', message: 'Metin bir string olmalıdır' });
        }

        if (text.length > NOTE_MAX_LENGTH) {
            return res.status(400).json({ error: 'Validation Error', message: `Metin en fazla ${NOTE_MAX_LENGTH} karakter olabilir` });
        }

        const update = { [category]: text };

        if (learned !== undefined) {
            if (!LEARNED_CATEGORIES.includes(category)) {
                return res.status(400).json({ error: 'Validation Error', message: 'Bu kategoride öğrenilenler listesi yok' });
            }
            if (typeof learned !== 'string') {
                return res.status(400).json({ error: 'Validation Error', message: 'Öğrenilenler metni bir string olmalıdır' });
            }
            if (learned.length > NOTE_MAX_LENGTH) {
                return res.status(400).json({ error: 'Validation Error', message: `Öğrenilenler metni en fazla ${NOTE_MAX_LENGTH} karakter olabilir` });
            }
            update[`learned.${category}`] = learned;
        }

        const note = await Note.findOneAndUpdate(
            { userId: req.userId },
            { $set: update },
            { upsert: true, new: true }
        );

        const response = { category, text: note[category] };
        if (learned !== undefined) response.learned = note.learned?.[category] || '';
        res.json(response);
    } catch (error) {
        console.error('Update note error:', error);
        res.status(500).json({ error: 'Internal Server Error', message: error.message });
    }
};

const CHUNK_SITUATIONS = [
    'agreeing', 'disagreeing politely', 'giving your opinion', 'buying time to think', 'asking someone to repeat',
    'reacting to good news', 'reacting to bad news', 'making plans with friends', 'saying you are busy',
    'apologizing', 'thanking someone', 'asking for a favor', 'talking about your day', 'starting a conversation',
    'ending a conversation', 'saying you do not know', 'changing your mind', 'making a suggestion',
    'complaining', 'showing surprise', 'encouraging someone', 'saying it does not matter', 'explaining yourself',
    'asking how someone is', 'talking about the weekend', 'ordering or shopping'
]

const chunkLines = (text) =>
    (text || '')
        .split('\n')
        .map((line) => line.split('\t')[0].split('=>')[0].trim())
        .filter(Boolean);

exports.suggestChunk = async (req, res) => {
    try {
        if (isTester(req)) {
            return res.status(403).json({ error: 'Forbidden', message: 'Tester hesabı bu özelliği kullanamaz' });
        }

        const note = await Note.findOne({ userId: req.userId });
        const extra = Array.isArray(req.body?.exclude) ? req.body.exclude.filter((x) => typeof x === 'string') : [];
        const known = [
            ...chunkLines(note?.other),
            ...chunkLines(note?.learned?.other),
            ...chunkLines(note?.phrases1),
            ...chunkLines(note?.phrases2),
            ...extra
        ].map((x) => x.slice(0, 120)).slice(-300);

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

        const situation = CHUNK_SITUATIONS[Math.floor(Math.random() * CHUNK_SITUATIONS.length)];

        const prompt = `You are a speaking coach helping a Turkish learner speak English fluently in daily life.
Suggest ONE of the most common everyday spoken English chunks (a short fixed multi-word expression) for this situation: ${situation}.
It must be something native speakers say all the time in daily conversation with friends, family or colleagues, and that appears in everyday TV series and podcasts.
Prefer short, simple, very high-frequency chunks like "I'm not sure", "It's up to you", "That makes sense", "I was wondering if", "No worries", "Let me know".
Avoid formal business jargon, rare idioms, slang, and anything a typical B1 learner would find unfamiliar or old-fashioned. Examples must be simple, natural daily-life sentences.
Do NOT suggest any of these or close variants: ${JSON.stringify(known)}

Return ONLY valid JSON, no markdown:
{
  "chunk": "the English chunk",
  "tr": "natural Turkish equivalent",
  "context": "one or two Turkish words for when to use it, e.g. fikir belirtme, kibarca itiraz, plan yapma",
  "examples": [
    {"en": "Simple everyday example sentence.", "tr": "Turkish translation."},
    {"en": "Another simple everyday example sentence.", "tr": "Turkish translation."}
  ]
}`;

        let text;
        let lastError;
        for (const name of ['gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
            try {
                const model = genAI.getGenerativeModel(
                    { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 1 } },
                    { timeout: 20000 }
                );
                const result = await model.generateContent(prompt);
                text = result.response.text();
                break;
            } catch (e) {
                lastError = e;
            }
        }
        if (text === undefined) throw lastError;

        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.error('Chunk suggestion parse error:', e.message, text);
            return res.status(500).json({ message: 'AI yanıtı işlenirken hata oluştu.' });
        }

        if (!data || typeof data.chunk !== 'string' || !data.chunk.trim()) {
            return res.status(500).json({ message: 'Geçersiz format' });
        }

        res.json({
            chunk: data.chunk.trim(),
            tr: typeof data.tr === 'string' ? data.tr.trim() : '',
            context: typeof data.context === 'string' ? data.context.trim() : '',
            examples: Array.isArray(data.examples)
                ? data.examples
                    .filter((e) => e && typeof e.en === 'string')
                    .slice(0, 2)
                    .map((e) => ({ en: e.en.trim(), tr: typeof e.tr === 'string' ? e.tr.trim() : '' }))
                : []
        });
    } catch (error) {
        console.error('Suggest chunk error:', error);
        res.status(500).json({ error: 'Internal Server Error', message: error.message });
    }
};
