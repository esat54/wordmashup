const Note = require('../models/noteModel');
const { NOTE_MAX_LENGTH, NOTE_CATEGORIES } = require('../models/noteModel');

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

        res.json({ notes: result });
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
        const { text } = req.body;

        if (!NOTE_CATEGORIES.includes(category)) {
            return res.status(400).json({ error: 'Validation Error', message: 'Geçersiz kategori' });
        }

        if (typeof text !== 'string') {
            return res.status(400).json({ error: 'Validation Error', message: 'Metin bir string olmalıdır' });
        }

        if (text.length > NOTE_MAX_LENGTH) {
            return res.status(400).json({ error: 'Validation Error', message: `Metin en fazla ${NOTE_MAX_LENGTH} karakter olabilir` });
        }

        const note = await Note.findOneAndUpdate(
            { userId: req.userId },
            { $set: { [category]: text } },
            { upsert: true, new: true }
        );

        res.json({ category, text: note[category] });
    } catch (error) {
        console.error('Update note error:', error);
        res.status(500).json({ error: 'Internal Server Error', message: error.message });
    }
};
