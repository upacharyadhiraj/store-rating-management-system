const asyncHandler = require('../utils/asyncHandler');
const storeService = require('../services/storeService');

const listStores = asyncHandler(async (req, res) => {
  const data = await storeService.listStoresForUser(req.user.id, req.query);

  res.status(200).json({
    success: true,
    data,
  });
});

const getStoreById = asyncHandler(async (req, res) => {
  const store = await storeService.getStoreByIdForUser(req.params.id, req.user.id);

  res.status(200).json({
    success: true,
    data: { store },
  });
});

module.exports = {
  listStores,
  getStoreById,
};
