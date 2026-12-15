const mongoose = require('mongoose');

const NOTE_MAX_LENGTH = 20000;

const noteSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    verbs: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    nouns: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    adjectives: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    adverbs: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    phrasalVerbs: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    idioms: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    phrases1: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    phrases2: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    other: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    mistakes: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    sentences: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
    learned: {
        verbs: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        nouns: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        adjectives: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        adverbs: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        phrasalVerbs: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        idioms: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        other: { type: String, default: '', maxlength: NOTE_MAX_LENGTH },
        mistakes: { type: String, default: '', maxlength: NOTE_MAX_LENGTH }
    }
}, {
    timestamps: true
});

const Note = mongoose.model('Note', noteSchema);

module.exports = Note;
module.exports.NOTE_MAX_LENGTH = NOTE_MAX_LENGTH;
module.exports.NOTE_CATEGORIES = ['verbs', 'nouns', 'adjectives', 'adverbs', 'phrasalVerbs', 'idioms', 'phrases1', 'phrases2', 'other', 'mistakes', 'sentences'];
module.exports.LEARNED_CATEGORIES = ['verbs', 'nouns', 'adjectives', 'adverbs', 'phrasalVerbs', 'idioms', 'other', 'mistakes'];
