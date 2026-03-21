export interface Location {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: string;
  address?: {
    street?: string;
    city?: string;
    neighborhood?: string;
    full?: string;
    fullAddress?: string;
    referencePoint?: string;
  };
}

export interface UserProfile {
  id?: string;
  name?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  phoneNumber?: string;
  dni?: string;
  documentNumber?: string;
  email?: string;
  bloodType?: string;
  allergies?: string[];
  conditions?: string[];
  medications?: string[];
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  [key: string]: any; 
}

export interface MedicalProfile {
  bloodType?: string;
  allergies?: string | string[];
  conditions?: string | string[];
  medications?: string | string[];
  medicalConditions?: string;
  insuranceInfo?: string;
  doctorName?: string;
  doctorContact?: string;
}

export interface Contact {
  name: string;
  phone: string;
  relationship?: string;
}

export interface EmergencyComment {
  text: string;
  operator: string;
  timestamp: string;
}

export interface Emergency {
  id: string;
  status: 'active' | 'resolved' | 'cancelled' | 'attending' | 'pending_confirmation';
  triggerType: string;
  userProfile: UserProfile;
  medicalProfile?: MedicalProfile;
  location: Location;
  contacts: Contact[];
  timestamp: string;
  activatedAt: string;
  lastLocationUpdate: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  attendingAt?: string;
  assignedOperator?: string;
  comments?: EmergencyComment[];
  needsReinforcements?: boolean;
  updatedAt?: string;
  pendingAction?: 'resolve' | 'cancel';
}

export interface WebSocketMessage {
  type: string;
  emergency?: Emergency;
  total?: number;
  activeEmergencies?: Emergency[];
  // Mensajes de la app móvil
  emergencyId?: string;
  triggerType?: string;
  userProfile?: UserProfile;
  location?: Location;
  contacts?: Contact[];
  timestamp?: string;
  notes?: string;
  reason?: string;
  status?: 'active' | 'resolved' | 'cancelled' | 'attending' | 'pending_confirmation';
}

export interface AuthUser {
  id: string;
  username: string;
  role: 'admin' | 'operator' | 'supervisor';
}

export interface APIResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}
