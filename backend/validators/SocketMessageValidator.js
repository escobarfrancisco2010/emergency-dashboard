const { emergencyCreateSchema, emergencyUpdateSchema, locationSchema } = require('./EmergencyValidator');
const { z } = require('zod');

const socketMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('emergency_activated'),
    triggerType: z.string(),
    location: locationSchema,
    trackingId: z.string().optional(),
    sessionId: z.string().optional(),
    originalTimestamp: z.string().optional(),
  }).passthrough(), // Allow extra fields for now
  
  z.object({
    type: z.literal('location_update'),
    emergencyId: z.string(),
    location: locationSchema,
  }),

  z.object({
    type: z.literal('emergency_resolve'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }),

  z.object({
    type: z.literal('emergency_cancel'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }),

  z.object({
    type: z.literal('emergency_attend'),
    emergencyId: z.string(),
    operator: z.string().optional(),
    notes: z.string().optional(),
  }),

  z.object({
    type: z.literal('request_initial_data'),
    page: z.number().optional(),
    limit: z.number().optional(),
  })
]);

module.exports = {
  socketMessageSchema
};
