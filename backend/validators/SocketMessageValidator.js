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
  }).passthrough(),
  
  z.object({
    type: z.literal('location_update'),
    emergencyId: z.string(),
    location: locationSchema,
  }).passthrough(),

  z.object({
    type: z.literal('emergency_resolve'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }).passthrough(),

  // New type for pending resolve requests
  z.object({
    type: z.literal('emergency_resolve_pending'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_cancel'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_cancelled'),
    emergencyId: z.string(),
    reason: z.string().optional(),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_finalization_confirmed'),
    emergencyId: z.string(),
    action: z.enum(['resolve', 'cancel']),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_finalization_rejected'),
    emergencyId: z.string(),
    reason: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_attend'),
    emergencyId: z.string(),
    operator: z.string().optional(),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('request_initial_data'),
    page: z.number().optional(),
    limit: z.number().optional(),
  }).passthrough(),

  // Type for operator sending specific status updates/messages to mobile
  z.object({
    type: z.literal('dashboard_response'),
    emergencyId: z.string(),
    status: z.string().optional(),
    message: z.string(),
    operator: z.string().optional(),
    responseType: z.string().optional(),
  }).passthrough(),

  // Type for mobile requesting reinforcements
  z.object({
    type: z.literal('mobile_reinforcements_request'),
    emergencyId: z.string(),
    message: z.string().optional(),
    timestamp: z.string().optional(),
  }).passthrough(),

  // Add missing emergency_comment format
  z.object({
    type: z.literal('emergency_comment'),
    emergencyId: z.string(),
    text: z.string(),
    operator: z.string().optional(),
    timestamp: z.string().optional(),
  }).passthrough(),

  // Acciones forzadas y rechazos desde el dashboard
  z.object({
    type: z.literal('emergency_force_resolve'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_force_cancel'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }).passthrough(),

  z.object({
    type: z.literal('emergency_reject_finalization'),
    emergencyId: z.string(),
    notes: z.string().optional(),
  }).passthrough()
]);

module.exports = {
  socketMessageSchema
};
