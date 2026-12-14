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
    'politely disagreeing', 'agreeing and adding a point', 'buying time to think', 'asking for clarification',
    'giving an opinion', 'summarizing a discussion', 'interrupting politely', 'changing the topic',
    'making a suggestion', 'expressing uncertainty', 'giving bad news softly', 'asking for help',
    'following up on a task', 'explaining a problem', 'small talk with colleagues', 'ending a conversation',
    'checking understanding', 'emphasizing a point', 'giving an example', 'talking about plans and deadlines',
    'apologizing professionally', 'negotiating', 'giving feedback', 'reacting to news'
];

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

        const prompt = `You are a speaking coach helping a Turkish professional reach a confident, professional level of spoken English.
Suggest ONE natural, high-frequency spoken English chunk (a fixed multi-word expression native speakers use in conversation), useful in meetings, at work or in everyday professional talk, for this situation: ${situation}. Level B2-C1. Avoid rare idioms and single words.
Do NOT suggest any of these or close variants: ${JSON.stringify(known)}

Return ONLY valid JSON, no markdown:
{
  "chunk": "the English chunk",
  "tr": "natural Turkish equivalent",
  "context": "one or two Turkish words for when to use it, e.g. toplantı, fikir belirtme, kibarca itiraz",
  "examples": [
    {"en": "Natural workplace example sentence.", "tr": "Turkish translation."},
    {"en": "Natural everyday example sentence.", "tr": "Turkish translation."}
  ]
}`;

        let text;
        let lastError;
        for (const name of ['gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-2.5-flash-lite']) {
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
