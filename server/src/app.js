const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const subjectRoutes = require('./routes/subjectRoutes');
const topicRoutes = require('./routes/topicRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const { getStats } = require('./controllers/statsController');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The app is built here and started in server.js,
// so tests can import the app without opening a port.
const app = express();

app.use(cors());
app.use(express.json({ limit: '10kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/subjects', subjectRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/sessions', sessionRoutes);
app.get('/api/stats', getStats);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
