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
    type: z.literal('emergency_cancelled'),
    emergencyId: z.string(),
    reason: z.string().optional(),
    notes: z.string().optional(),
  }),

  z.object({
    type: z.literal('emergency_finalization_confirmed'),
    emergencyId: z.string(),
    action: z.enum(['resolve', 'cancel']),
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
  }),

  // Type for operator sending specific status updates/messages to mobile
  z.object({
    type: z.literal('dashboard_response'),
    emergencyId: z.string(),
    status: z.string().optional(),
    message: z.string(),
    operator: z.string().optional(),
    responseType: z.string().optional(),
  }),

  // Type for mobile requesting reinforcements
  z.object({
    type: z.literal('mobile_reinforcements_request'),
    emergencyId: z.string(),
    message: z.string(),
    timestamp: z.string().optional(),
  }),

  // Add missing emergency_comment format
  z.object({
    type: z.literal('emergency_comment'),
    emergencyId: z.string(),
    text: z.string(),
    operator: z.string().optional(),
    timestamp: z.string().optional(),
  })
]);

module.exports = {
  socketMessageSchema
};
