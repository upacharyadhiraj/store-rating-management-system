const express = require('express');
const { Role } = require('@prisma/client');
const storeController = require('../controllers/storeController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uuidParamSchema } = require('../validators/authValidator');
const { listStoresQuerySchema } = require('../validators/storeValidator');

const router = express.Router();

router.use(authenticate, authorizeRoles(Role.NORMAL_USER));

router.get('/', validate(listStoresQuerySchema, 'query'), storeController.listStores);
router.get('/:id', validate(uuidParamSchema, 'params'), storeController.getStoreById);

module.exports = router;
