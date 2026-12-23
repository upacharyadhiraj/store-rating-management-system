const { z } = require('zod');

const nameSchema = z
  .string({ required_error: 'Name is required.' })
  .trim()
  .min(20, 'Name must be at least 20 characters long.')
  .max(60, 'Name must not exceed 60 characters.');

const emailSchema = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address.')
  .max(255, 'Email must not exceed 255 characters.');

const addressSchema = z
  .string({ required_error: 'Address is required.' })
  .trim()
  .min(1, 'Address is required.')
  .max(400, 'Address must not exceed 400 characters.');

const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters long.')
  .max(16, 'Password must not exceed 16 characters.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character.');

const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid ID format.'),
});

const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password is required.'),
});

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Current password is required.' })
      .min(1, 'Current password is required.'),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  });

module.exports = {
  nameSchema,
  emailSchema,
  addressSchema,
  passwordSchema,
  uuidParamSchema,
  registerSchema,
  loginSchema,
  changePasswordSchema,
};
