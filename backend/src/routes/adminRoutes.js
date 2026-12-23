const express = require('express');
const { Role } = require('@prisma/client');
const adminController = require('../controllers/adminController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uuidParamSchema } = require('../validators/authValidator');
const {
  createUserSchema,
  createStoreSchema,
  updateStoreOwnerSchema,
  listUsersQuerySchema,
  listAdminStoresQuerySchema,
} = require('../validators/adminValidator');

const router = express.Router();

router.use(authenticate, authorizeRoles(Role.SYSTEM_ADMIN));

router.get('/dashboard', adminController.getDashboard);

router.post('/users', validate(createUserSchema), adminController.createUser);
router.get('/users', validate(listUsersQuerySchema, 'query'), adminController.listUsers);
router.get('/users/:id', validate(uuidParamSchema, 'params'), adminController.getUserById);

router.get('/stores', validate(listAdminStoresQuerySchema, 'query'), adminController.listStores);
router.post('/stores', validate(createStoreSchema), adminController.createStore);
router.patch(
  '/stores/:id/owner',
  validate(uuidParamSchema, 'params'),
  validate(updateStoreOwnerSchema),
  adminController.reassignStoreOwner
);

module.exports = router;
