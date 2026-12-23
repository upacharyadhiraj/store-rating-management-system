const { z } = require('zod');
const { Role } = require('@prisma/client');
const {
  nameSchema,
  emailSchema,
  addressSchema,
  passwordSchema,
} = require('./authValidator');

const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema,
  role: z.enum([Role.SYSTEM_ADMIN, Role.NORMAL_USER, Role.STORE_OWNER], {
    errorMap: () => ({ message: 'Role must be SYSTEM_ADMIN, NORMAL_USER, or STORE_OWNER.' }),
  }),
});

const createStoreSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  ownerId: z
    .string({ required_error: 'Store owner is required.' })
    .uuid('Invalid store owner ID.'),
});

const updateStoreOwnerSchema = z.object({
  ownerId: z
    .string({ required_error: 'Store owner is required.' })
    .uuid('Invalid store owner ID.'),
});

const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  name: z.string().trim().max(100).optional(),
  email: z.string().trim().max(100).optional(),
  address: z.string().trim().max(200).optional(),
  role: z.enum([Role.SYSTEM_ADMIN, Role.NORMAL_USER, Role.STORE_OWNER]).optional(),
  sortBy: z.enum(['name', 'email', 'address', 'role', 'createdAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const listAdminStoresQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  name: z.string().trim().max(100).optional(),
  email: z.string().trim().max(100).optional(),
  address: z.string().trim().max(200).optional(),
  sortBy: z.enum(['name', 'email', 'address', 'averageRating', 'ratingCount', 'createdAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

module.exports = {
  createUserSchema,
  createStoreSchema,
  updateStoreOwnerSchema,
  listUsersQuerySchema,
  listAdminStoresQuerySchema,
};
