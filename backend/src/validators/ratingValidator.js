const { z } = require('zod');

const ratingValueSchema = z.coerce
  .number({ required_error: 'Rating is required.', invalid_type_error: 'Rating must be a number.' })
  .int('Rating must be a whole number between 1 and 5.')
  .min(1, 'Rating must be at least 1.')
  .max(5, 'Rating must not exceed 5.');

const createRatingSchema = z.object({
  storeId: z
    .string({ required_error: 'Store ID is required.' })
    .uuid('Invalid store ID.'),
  rating: ratingValueSchema,
});

const updateRatingSchema = z.object({
  rating: ratingValueSchema,
});

module.exports = {
  createRatingSchema,
  updateRatingSchema,
};
