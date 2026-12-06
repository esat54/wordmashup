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
