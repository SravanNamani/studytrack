const express = require('express');
const c = require('../controllers/sessionController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(c.listSessions).post(c.createSession);
router.delete('/:id', validateObjectId, c.deleteSession);

module.exports = router;
