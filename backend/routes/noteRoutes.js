const express = require('express');
const router = express.Router();

const noteController = require('../controllers/noteController');
const { authenticate } = require('../middleware/authMiddleware');

router.get('/', authenticate, noteController.getNotes);
router.post('/chunk-suggestion', authenticate, noteController.suggestChunk);
router.put('/:category', authenticate, noteController.updateNote);

module.exports = router;
