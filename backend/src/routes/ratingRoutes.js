const express = require('express');
const { Role } = require('@prisma/client');
const ratingController = require('../controllers/ratingController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uuidParamSchema } = require('../validators/authValidator');
const { createRatingSchema, updateRatingSchema } = require('../validators/ratingValidator');

const router = express.Router();

router.use(authenticate, authorizeRoles(Role.NORMAL_USER));

router.get('/my', ratingController.getMyRatings);
router.post('/', validate(createRatingSchema), ratingController.createRating);
router.patch(
  '/:id',
  validate(uuidParamSchema, 'params'),
  validate(updateRatingSchema),
  ratingController.updateRating
);

module.exports = router;
