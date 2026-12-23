const asyncHandler = require('../utils/asyncHandler');
const ratingService = require('../services/ratingService');

const createRating = asyncHandler(async (req, res) => {
  const data = await ratingService.submitRating(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message: 'Rating submitted successfully.',
    data,
  });
});

const updateRating = asyncHandler(async (req, res) => {
  const data = await ratingService.updateRating(req.user.id, req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: 'Rating updated successfully.',
    data,
  });
});

const getMyRatings = asyncHandler(async (req, res) => {
  const ratings = await ratingService.getMyRatings(req.user.id);

  res.status(200).json({
    success: true,
    data: { ratings },
  });
});

module.exports = {
  createRating,
  updateRating,
  getMyRatings,
};
