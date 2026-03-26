const FirebaseModel = require('../models/FirebaseModel');
const EmergencyModel = require('../models/EmergencyModel');
const SettingsModel = require('../models/SettingsModel');
const logger = require('./LoggerService');
const config = require('../config/app-config');

class EmergencyService {
  constructor() {
    this.activeEmergencies = new Map();
    this.emergencyCounter = 0;
  }

  async init() {
    await this.loadActiveEmergenciesFromDB();
  }

  async loadActiveEmergenciesFromDB() {
    try {
      const bypassFirebase = await SettingsModel.get('bypass_firebase');
      let emergencies;
      if (bypassFirebase) {
        emergencies = await EmergencyModel.getActiveEmergencies();
        logger.info(`✅ Loaded ${emergencies.length} active emergencies from SQLite (Bypass mode)`);
      } else {
        emergencies = await FirebaseModel.getActiveEmergencies();
        logger.info(`✅ Loaded ${emergencies.length} active emergencies from Firebase`);
      }
      
      this.activeEmergencies.clear();
      emergencies.forEach(emergency => {
        this.activeEmergencies.set(emergency.id, emergency);
      });
    } catch (error) {
      logger.error('❌ Error loading active emergencies from DB:', error);
    }
  }

  async createEmergency(data) {
    const emergencyId = data.emergencyId || `${config.emergency.idPrefix}${++this.emergencyCounter}`;
    
    // Enrich location before saving
    if (data.location) {
      data.location = await this.enrichLocationData(data.location);
    }

    const emergency = {
      id: emergencyId,
      status: 'active',
      triggerType: data.triggerType || config.emergency.defaultTriggerType,
      userProfile: data.userProfile || {},
      medicalProfile: data.medicalProfile || {},
      location: data.location || {},
      contacts: data.contacts || [],
      timestamp: new Date().toISOString(),
      activatedAt: new Date().toISOString(),
      lastLocationUpdate: new Date().toISOString(),
      trackingId: data.trackingId,
      sessionId: data.sessionId,
      originalTimestamp: data.originalTimestamp
    };

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.saveEmergency(emergency);
      logger.info(`✅ Emergency saved to SQLite (Bypass mode): ${emergencyId}`);
    } else {
      await FirebaseModel.saveEmergency(emergency);
      await EmergencyModel.saveEmergency(emergency);
      
      // Actualizar estadísticas globales
      await FirebaseModel.updateGlobalStats({ total: 1, active: 1 });
    }
    
    this.activeEmergencies.set(emergencyId, emergency);
    return emergency;
  }

  async updateLocation(emergencyId, location) {
    const emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) return null;

    emergency.location = await this.enrichLocationData(location);
    emergency.lastLocationUpdate = new Date().toISOString();

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.saveEmergency(emergency);
      await EmergencyModel.update(emergency);
    }
    
    return emergency;
  }

  async enrichLocationData(location) {
    if (!location) return {};
    
    const enrichedLocation = { ...location };
    if (!enrichedLocation.address) enrichedLocation.address = {};

    if (typeof enrichedLocation.address === 'string') {
      const fullAddress = enrichedLocation.address;
      enrichedLocation.address = { fullAddress };
    }

    const addr = enrichedLocation.address;

    if (location.latitude && location.longitude && (!addr.city || !addr.neighborhood)) {
      try {
        const geoData = await this.reverseGeocode(location.latitude, location.longitude);
        if (geoData && geoData.address) {
          const gAddr = geoData.address;
          if (!addr.city) addr.city = gAddr.city || gAddr.town || gAddr.village || gAddr.municipality || 'Desconocida';
          if (!addr.neighborhood) addr.neighborhood = gAddr.suburb || gAddr.neighbourhood || gAddr.quarter || 'N/A';
          if (!addr.street) addr.street = gAddr.road || gAddr.pedestrian || gAddr.highway || '';
          if (!addr.fullAddress) addr.fullAddress = geoData.display_name;
        }
      } catch (error) {
        logger.error('❌ Reverse geocoding failed:', error);
      }
    }

    if (!addr.referencePoint) {
      if (addr.street) {
        addr.referencePoint = addr.street;
        if (addr.neighborhood && addr.neighborhood !== 'N/A') {
          addr.referencePoint += ` (${addr.neighborhood})`;
        }
      } else if (addr.fullAddress) {
        addr.referencePoint = addr.fullAddress.split(',')[0];
      }
    }

    return enrichedLocation;
  }

  async reverseGeocode(lat, lon) {
    try {
      const url = `${config.geo.nominatimUrl}?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
      const response = await fetch(url, {
        headers: { 'User-Agent': config.geo.userAgent }
      });
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      return null;
    }
  }
 
  async _ensureEmergency(emergencyId) {
    let emergency = this.activeEmergencies.get(emergencyId);
    if (!emergency) {
      emergency = await FirebaseModel.getById(emergencyId);
      if (emergency && config.emergency.validStatuses.slice(0, 3).includes(emergency.status)) {
        this.activeEmergencies.set(emergencyId, emergency);
      }
    }
    return emergency;
  }
 
  async resolveEmergency(emergencyId, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.status = 'resolved';
    emergency.resolvedAt = new Date().toISOString();
    emergency.resolutionNotes = notes || '';

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      // 1. Compactar historial de ubicación antes del cierre
      await this.compactLocationHistory(emergencyId);
      
      // 2. Actualizar estado y estadísticas
      const prevStatus = emergency.status === 'pending_confirmation' ? 'pending_confirmation' : 'attending';
      await FirebaseModel.updateStatus(emergencyId, 'resolved', {
        resolvedAt: emergency.resolvedAt,
        resolutionNotes: emergency.resolutionNotes
      });
      await EmergencyModel.update(emergency);
      
      await FirebaseModel.updateGlobalStats({ [prevStatus]: -1, resolved: 1 });
    }
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async autoResolve(emergencyId) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    const isCancelAction = emergency.pendingAction === 'cancel';
    const finalStatus = isCancelAction ? 'cancelled' : 'resolved';
    
    emergency.status = finalStatus;
    const now = new Date().toISOString();
    
    const updateData = {
      status: finalStatus,
      updatedAt: now,
      comments: emergency.comments || []
    };

    if (isCancelAction) {
      emergency.cancelledAt = now;
      emergency.cancellationReason = 'CIERRE AUTOMÁTICO: Sin respuesta del usuario.';
      updateData.cancelledAt = now;
      updateData.cancellationReason = emergency.cancellationReason;
    } else {
      emergency.resolvedAt = now;
      emergency.resolutionNotes = 'CIERRE AUTOMÁTICO: Sin respuesta del usuario.';
      updateData.resolvedAt = now;
      updateData.resolutionNotes = emergency.resolutionNotes;
    }

    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: `🏁 CIERRE AUTOMÁTICO POR TIEMPO DE ESPERA AGOTADO.`,
      operator: 'Sistema',
      timestamp: now
    });
    updateData.comments = emergency.comments;

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, finalStatus, updateData);
      await EmergencyModel.update(emergency);
    }
    
    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async cancelEmergency(emergencyId, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    const now = new Date().toISOString();
    emergency.status = 'cancelled';
    emergency.cancelledAt = now;
    emergency.cancellationReason = notes || '';

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      // 1. Compactar historial
      await this.compactLocationHistory(emergencyId);

      // 2. Actualizar estado y estadísticas
      const prevStatus = emergency.status;
      await FirebaseModel.updateStatus(emergencyId, 'cancelled', {
        cancelledAt: emergency.cancelledAt,
        cancellationReason: emergency.cancellationReason
      });
      await EmergencyModel.update(emergency);

      await FirebaseModel.updateGlobalStats({ [prevStatus]: -1, cancelled: 1 });
    }

    this.activeEmergencies.delete(emergencyId);
    return emergency;
  }

  async setPendingConfirmation(emergencyId, action, notes, operator) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;
    
    emergency.status = 'pending_confirmation';
    emergency.pendingAction = action;
    emergency.updatedAt = new Date().toISOString();
    
    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: `⏳ SOLICITUD DE CIERRE ENVIADA (${action === 'resolve' ? 'RESOLVER' : 'ANULAR'}).`,
      operator: operator || 'Sistema',
      timestamp: new Date().toISOString()
    });

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      const prevStatus = (emergency.status === 'attending') ? 'attending' : 'active';
      await FirebaseModel.updateStatus(emergencyId, 'pending_confirmation', {
        pendingAction: action,
        updatedAt: emergency.updatedAt,
        comments: emergency.comments
      });
      await EmergencyModel.update(emergency);

      await FirebaseModel.updateGlobalStats({ [prevStatus]: -1, pending_confirmation: 1 });
    }
    
    return emergency;
  }

  async rejectFinalization(emergencyId, reason) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.status = 'attending';
    delete emergency.pendingAction;

    if (!emergency.comments) emergency.comments = [];
    emergency.comments.push({
      text: `🛑 EL USUARIO RECHAZÓ LA FINALIZACIÓN.`,
      operator: 'Usuario',
      timestamp: new Date().toISOString()
    });

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.updateStatus(emergencyId, 'attending', {
        comments: emergency.comments
      });
      await EmergencyModel.update(emergency);
      
      await FirebaseModel.updateGlobalStats({ pending_confirmation: -1, attending: 1 });
    }

    return emergency;
  }

  async attendEmergency(emergencyId, operator, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.status = 'attending';
    emergency.attendingAt = new Date().toISOString();
    emergency.attendanceNotes = notes || '';
    emergency.assignedOperator = operator || '';

    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      const prevStatus = (emergency.status === 'pending_confirmation') ? 'pending_confirmation' : 
                         (emergency.status === 'active') ? 'active' : 'attending';
                         
      await FirebaseModel.updateStatus(emergencyId, 'attending', {
        attendingAt: emergency.attendingAt,
        attendanceNotes: emergency.attendanceNotes,
        assignedOperator: emergency.assignedOperator
      });
      await EmergencyModel.update(emergency);

      if (prevStatus !== 'attending') {
        await FirebaseModel.updateGlobalStats({ [prevStatus]: -1, attending: 1 });
      }
    }
    
    return emergency;
  }

  async assignOperator(emergencyId, operator, notes) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.assignedOperator = operator || '';
    emergency.assignmentNotes = notes || '';
    emergency.assignedAt = new Date().toISOString();

    return this._saveToDB(emergency);
  }

  async addComment(emergencyId, operator, text) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    if (!emergency.comments) emergency.comments = [];
    const newComment = {
      text,
      operator: operator || 'Sistema',
      timestamp: new Date().toISOString()
    };
    emergency.comments.push(newComment);

    await this._saveToDB(emergency);
    return { emergency, newComment };
  }

  async requestReinforcements(emergencyId, source, message) {
    const emergency = await this._ensureEmergency(emergencyId);
    if (!emergency) return null;

    emergency.needsReinforcements = true;
    if (!emergency.comments) emergency.comments = [];
    const newComment = {
      text: `🚨 REFUERZOS: ${message || 'Solicitud de refuerzos.'}`,
      operator: source || 'Sistema',
      timestamp: new Date().toISOString()
    };
    emergency.comments.push(newComment);

    await this._saveToDB(emergency);
    return { emergency, newComment };
  }

  async _saveToDB(emergency) {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      await EmergencyModel.update(emergency);
    } else {
      await FirebaseModel.saveEmergency(emergency);
      await EmergencyModel.update(emergency);
    }
    return emergency;
  }

  getActiveEmergencies() {
    return Array.from(this.activeEmergencies.values());
  }

  async getAllEmergencies(page = 1, limit = 10, filters = {}) {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      return await EmergencyModel.getAll(page, limit, filters);
    }
    return await FirebaseModel.getAll(page, limit, filters);
  }

  async getStats() {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      return await EmergencyModel.getStats();
    }
    
    // Intentar obtener desde los contadores globales agregados
    const globalStats = await FirebaseModel.getGlobalStats();
    if (globalStats) {
      return globalStats;
    }
    
    return await FirebaseModel.getStats();
  }

  /**
   * Compacta la sub-colección locationHistory en un array dentro del doc principal
   */
  async compactLocationHistory(emergencyId) {
    try {
      const { db } = require('../config/firebase-config');
      const historyRef = db.collection(config.collections.emergencies).doc(emergencyId).collection(config.collections.locationHistory);
      const snapshot = await historyRef.orderBy('timestamp', 'asc').get();
      
      if (snapshot.empty) return;

      const compactPath = snapshot.docs.map(doc => {
        const d = doc.data();
        return {
          lat: d.latitude,
          lng: d.longitude,
          ts: d.timestamp
        };
      });

      // Guardar en el doc principal
      await db.collection(config.collections.emergencies).doc(emergencyId).update({
        pathHistory: compactPath
      });

      // Eliminar sub-colección (por lotes)
      const batch = db.batch();
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
      
      logger.info(`✅ Historial compactado para emergencia ${emergencyId} (${compactPath.length} puntos)`);
    } catch (error) {
      logger.error(`❌ Error compactando historial para ${emergencyId}:`, error);
    }
  }

  async getAnalytics(days = 30) {
    const bypassFirebase = await SettingsModel.get('bypass_firebase');
    if (bypassFirebase) {
      const [trends, responseTimes, locations, triggerTypes, generalStats] = await Promise.all([
        EmergencyModel.getTrends(days),
        EmergencyModel.getResponseTimes(7),
        EmergencyModel.getLocationStats(days),
        EmergencyModel.getTriggerTypeStats(days),
        EmergencyModel.getGeneralStats(days)
      ]);
      return { trends, responseTimes, locations, triggerTypes, generalStats };
    }

    const [trends, responseTimes, locations, triggerTypes, generalStats] = await Promise.all([
      FirebaseModel.getTrends(days),
      FirebaseModel.getResponseTimes(7),
      FirebaseModel.getLocationStats(days),
      FirebaseModel.getTriggerTypeStats(days),
      FirebaseModel.getGeneralStats(days)
    ]);
    return { trends, responseTimes, locations, triggerTypes, generalStats };
  }

  /**
   * Cuenta emergencias de un usuario en ambos sistemas (SQLite y Firebase)
   */
  async countUserEmergencies(userId) {
    try {
      const UserModel = require('../models/UserModel');
      const user = await UserModel.findById(userId);
      const dni = user?.dni || user?.profile?.dni || user?.userProfile?.dni || null;

      // Consultar ambos en paralelo para mayor velocidad
      const [sqliteCount, firebaseCount] = await Promise.all([
        EmergencyModel.countByUserId(userId, dni).catch(() => 0),
        FirebaseModel.countByUserId(userId, dni).catch(() => 0)
      ]);
      
      const total = sqliteCount + firebaseCount;
      // Sumar ambos para seguridad total
      return total;
    } catch (error) {
      logger.error(`❌ Error in countUserEmergencies for ${userId}:`, error);
      return 0;
    }
  }
}

module.exports = new EmergencyService();
