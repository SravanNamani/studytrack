const express = require('express');
const c = require('../controllers/topicController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(c.listTopics).post(c.createTopic);
router.route('/:id').all(validateObjectId).put(c.updateTopic).delete(c.deleteTopic);
router.post('/:id/revise', validateObjectId, c.reviseTopic);

module.exports = router;
