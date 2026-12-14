import { z } from 'zod';

const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/[a-z]/, 'Include at least one lowercase letter')
  .regex(/[0-9]/, 'Include at least one number');

// Text, not a number: preserve the country prefix and any significant leading zero.
const phoneField = z
  .string()
  .trim()
  .refine((val) => !val || /^\d{10}$/.test(val), 'Phone number must be exactly 10 digits.')
  .optional()
  .transform((value, ctx) => {
    if (!value) return undefined;
    const compact = value.replace(/[ ()-]/g, '');
    if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
    if (/^[6-9]\d{9}$/.test(compact)) return `+91${compact}`;
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a 10-digit Indian mobile number or a number with its country code (e.g. +91)' });
    return z.NEVER;
  });
const registrationName = z.string().trim().min(2, 'Enter your full name (at least 2 characters)')
  .max(120, 'Full name must be 120 characters or fewer')
  .refine((name) => /\p{L}/u.test(name), 'Full name must contain at least one letter');
const registrationPassword = strongPassword.refine(
  (password) => new TextEncoder().encode(password).length <= 72,
  'Password is too long (maximum 72 bytes)',
);

export const trainerContactDetailsSchema = z.object({
  fullName: registrationName,
  phone: phoneField.pipe(z.string({ required_error: 'Phone number is required for trainers' })),
});

export const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    role: z.enum(['APPLICANT', 'TRAINER']),
    fullName: registrationName,
    email: z.string().trim().email('Enter a valid email address').max(160, 'Email must be 160 characters or fewer'),
    phone: phoneField,
    password: registrationPassword,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    city: z.string().trim().max(100, 'City must be 100 characters or fewer').optional(),
    primaryExpertise: z.string().trim().max(150, 'Primary expertise must be 150 characters or fewer').optional(),
    applicantType: z.enum(['INDIVIDUAL', 'CORPORATE']).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'TRAINER' && !data.phone) ctx.addIssue({code: z.ZodIssueCode.custom, path: ['phone'], message: 'Phone number is required for trainers'});
    if (data.role === 'APPLICANT' && !data.applicantType) ctx.addIssue({code: z.ZodIssueCode.custom, path: ['applicantType'], message: 'Select an applicant type'});
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const forgotPasswordFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;

export const resetPasswordFormSchema = z
  .object({
    token: z.string().min(10, 'Invalid or missing reset token'),
    newPassword: strongPassword,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
