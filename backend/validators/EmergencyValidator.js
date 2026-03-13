const { z } = require('zod');

const locationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().optional(),
  address: z.object({
    street: z.string().optional(),
    neighborhood: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
  }).optional().nullable(),
});

const emergencyCreateSchema = z.object({
  triggerType: z.enum(['panic_button', 'medical', 'accident', 'fire', 'theft', 'manual']),
  location: locationSchema,
  userProfile: z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    userId: z.string().optional(),
  }).optional(),
  medicalProfile: z.object({
    bloodType: z.string().optional(),
    allergies: z.array(z.string()).optional(),
    conditions: z.array(z.string()).optional(),
  }).optional(),
  contacts: z.array(z.object({
    name: z.string(),
    phone: z.string(),
    relationship: z.string().optional(),
  })).optional(),
});

const emergencyUpdateSchema = z.object({
  emergencyId: z.string(),
  status: z.enum(['active', 'attending', 'resolved', 'cancelled']),
  notes: z.string().optional(),
  operator: z.string().optional(),
});

module.exports = {
  emergencyCreateSchema,
  emergencyUpdateSchema,
  locationSchema
};
