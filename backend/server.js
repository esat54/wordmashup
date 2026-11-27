require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const wordRoutes = require('./routes/wordRoutes');
const dictionaryRoutes = require("./routes/dictionaryRoutes");
const oxfordRoutes = require("./routes/oxfordRoutes");
const grammarRoutes = require("./routes/grammarRoutes");
const quizRoutes = require("./routes/quizRoutes");
const phraseRoutes = require("./routes/phraseRoutes");
const noteRoutes = require("./routes/noteRoutes");

const app = express();
const PORT = process.env.PORT || 3001;

connectDB().catch(err => {
  console.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true
};
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json({ limit: '500kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/words', wordRoutes);
app.use("/api/dictionary", dictionaryRoutes);
app.use("/api/oxford", oxfordRoutes);
app.use("/api/grammar", grammarRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/phrases", phraseRoutes);
app.use("/api/notes", noteRoutes);

app.listen(PORT, () => console.log(`Server running on ${PORT}`));