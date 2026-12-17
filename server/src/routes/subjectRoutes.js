const express = require('express');
const c = require('../controllers/subjectController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(c.listSubjects).post(c.createSubject);
router
  .route('/:id')
  .all(validateObjectId)
  .get(c.getSubject)
  .put(c.updateSubject)
  .delete(c.deleteSubject);

module.exports = router;
