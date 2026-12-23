const express = require('express');
const { Role } = require('@prisma/client');
const ownerController = require('../controllers/ownerController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  listStoresQuerySchema,
  listOwnerRatingsQuerySchema,
} = require('../validators/storeValidator');

const router = express.Router();

router.use(authenticate, authorizeRoles(Role.STORE_OWNER));

router.get('/dashboard', ownerController.getDashboard);
router.get('/stores', validate(listStoresQuerySchema, 'query'), ownerController.listStores);
router.get('/ratings', validate(listOwnerRatingsQuerySchema, 'query'), ownerController.listRatings);

module.exports = router;
