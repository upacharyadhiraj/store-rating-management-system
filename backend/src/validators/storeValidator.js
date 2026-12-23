const { z } = require('zod');

const listStoresQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  name: z.string().trim().max(100).optional(),
  address: z.string().trim().max(200).optional(),
  sortBy: z.enum(['name', 'address', 'averageRating', 'ratingCount', 'createdAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const listOwnerRatingsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  storeId: z.string().uuid('Invalid store ID.').optional(),
  sortBy: z.enum(['rating', 'createdAt', 'userName', 'userEmail', 'storeName']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

module.exports = {
  listStoresQuerySchema,
  listOwnerRatingsQuerySchema,
};
