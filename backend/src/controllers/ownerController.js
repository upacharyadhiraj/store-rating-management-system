const asyncHandler = require('../utils/asyncHandler');
const ownerService = require('../services/ownerService');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await ownerService.getOwnerDashboard(req.user.id);

  res.status(200).json({
    success: true,
    data,
  });
});

const listStores = asyncHandler(async (req, res) => {
  const data = await ownerService.listOwnerStores(req.user.id, req.query);

  res.status(200).json({
    success: true,
    data,
  });
});

const listRatings = asyncHandler(async (req, res) => {
  const data = await ownerService.listOwnerRatings(req.user.id, req.query);

  res.status(200).json({
    success: true,
    data,
  });
});

module.exports = {
  getDashboard,
  listStores,
  listRatings,
};
