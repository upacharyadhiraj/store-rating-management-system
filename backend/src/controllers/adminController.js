const asyncHandler = require('../utils/asyncHandler');
const adminService = require('../services/adminService');

const getDashboard = asyncHandler(async (_req, res) => {
  const data = await adminService.getDashboardStats();

  res.status(200).json({
    success: true,
    data,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await adminService.createUser(req.body);

  res.status(201).json({
    success: true,
    message: 'User created successfully.',
    data: { user },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query);

  res.status(200).json({
    success: true,
    data,
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await adminService.getUserDetails(req.params.id);

  res.status(200).json({
    success: true,
    data: { user },
  });
});

const listStores = asyncHandler(async (req, res) => {
  const data = await adminService.listStores(req.query);

  res.status(200).json({
    success: true,
    data,
  });
});

const createStore = asyncHandler(async (req, res) => {
  const store = await adminService.createStore(req.body);

  res.status(201).json({
    success: true,
    message: 'Store created successfully.',
    data: { store },
  });
});

const reassignStoreOwner = asyncHandler(async (req, res) => {
  const store = await adminService.reassignStoreOwner(req.params.id, req.body.ownerId);

  res.status(200).json({
    success: true,
    message: 'Store owner updated successfully.',
    data: { store },
  });
});

module.exports = {
  getDashboard,
  createUser,
  listUsers,
  getUserById,
  listStores,
  createStore,
  reassignStoreOwner,
};
