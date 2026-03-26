import React, { useState, useEffect } from 'react';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { parseDate } from '../utils/dateUtils';

// Import modular components
import EmergencyHeader from './emergency/EmergencyHeader';
import EmergencyStatusCard from './emergency/EmergencyStatusCard';
import EmergencyMapSection from './emergency/EmergencyMapSection';
import EmergencyProfileSection from './emergency/EmergencyProfileSection';
import EmergencyMedicalSection from './emergency/EmergencyMedicalSection';
import EmergencyContactsSection from './emergency/EmergencyContactsSection';
import EmergencyChronologySection from './emergency/EmergencyChronologySection';

interface EmergencyDetailsModalProps {
  emergency: Emergency | null;
  isOpen: boolean;
  onClose: () => void;
  onAction?: (action: string, data?: any) => void;
  scrollTrigger?: number;
  isCollapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
  onRefocus?: () => void;
  variant?: 'live' | 'history';
}

const EmergencyDetailsModal: React.FC<EmergencyDetailsModalProps> = ({
  emergency: incomingEmergency,
  isOpen,
  onClose,
  onAction,
  scrollTrigger,
  isCollapsed = false,
  onToggleCollapse,
  onRefocus,
  variant = 'live'
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [showAnimation, setShowAnimation] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  
  // States for collapsible sections
  const [expandedSections, setExpandedSections] = useState({
    location: true,
    userProfile: true,
    medicalProfile: false,
    contacts: false,
    chronology: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Safe internal state for emergency during exit animation
  const [activeEmergency, setActiveEmergency] = useState<Emergency | null>(null);

  useEffect(() => {
    if (incomingEmergency) {
      setActiveEmergency(incomingEmergency);
    }
  }, [incomingEmergency]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (isOpen) {
      timeoutId = setTimeout(() => setShowAnimation(true), 50);
    } else {
      setShowAnimation(false);
    }
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  const calculateDuration = (start: string, end?: string) => {
    if (!start) return '--';
    const startTime = parseDate(start).getTime();
    const endTime = end ? parseDate(end).getTime() : new Date().getTime();
    const diff = Math.max(0, endTime - startTime);

    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  const [currentDuration, setCurrentDuration] = useState('--');

  useEffect(() => {
    if (activeEmergency && (activeEmergency.status === 'active' || activeEmergency.status === 'attending')) {
      const interval = setInterval(() => {
        setCurrentDuration(calculateDuration(activeEmergency.activatedAt));
      }, 1000);
      return () => clearInterval(interval);
    } else if (activeEmergency) {
      setCurrentDuration(calculateDuration(activeEmergency.activatedAt, activeEmergency.resolvedAt || activeEmergency.cancelledAt));
    }
  }, [activeEmergency]);

  if (!activeEmergency) {
    return null;
  }

  const emergency = activeEmergency;

  return (
    <div
      className={`!m-0 !p-0 fixed top-20 sm:top-16 bottom-0 right-0 left-0 z-[2000] overflow-hidden flex justify-end transition-opacity ease-in-out pointer-events-none ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0'}`}
      style={{ transitionDuration: '1200ms' }}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity cursor-pointer
          ${variant === 'history' ? 'backdrop-blur-[6px] pointer-events-auto' : 'backdrop-blur-none !bg-transparent pointer-events-none'}
          ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0 !pointer-events-none'}`}
        style={{ transitionDuration: '1000ms' }}
        onClick={() => variant === 'history' && onClose()}
      />

      {/* Main Panel */}
      <div
        className={`relative h-full shadow-2xl flex flex-col transform transition-all ease-[cubic-bezier(0.22,1,0.36,1)] border-l pointer-events-auto backdrop-blur-[40px]
          ${isDarkMode ? 'bg-slate-950/25 border-white/10' : 'bg-white/90 border-slate-200'}
          ${showAnimation && isOpen ? (isCollapsed ? 'translate-x-[calc(100%-48px)]' : 'translate-x-0') : 'translate-x-full'}
          ${isCollapsed ? 'w-[48px] !bg-transparent !border-none !shadow-none !backdrop-blur-0' : 'w-full md:w-[38vw] lg:w-[32vw]'}`}
        style={{
          transitionDuration: '1200ms'
        }}
      >
        <EmergencyHeader 
          emergency={emergency}
          currentDuration={currentDuration}
          isCollapsed={isCollapsed}
          onClose={onClose}
          onToggleCollapse={(collapsed) => onToggleCollapse?.(collapsed)}
          onRefocus={onRefocus}
        />

        {!isCollapsed && (
          <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col bg-transparent">
            <div className="p-4 md:p-8 flex flex-col gap-6 md:gap-10 flex-1">
              
              <EmergencyStatusCard 
                emergency={emergency}
                currentDuration={currentDuration}
              />

              <EmergencyMapSection 
                emergency={emergency}
                isExpanded={isMapExpanded}
                onToggleExpand={setIsMapExpanded}
                isSectionVisible={expandedSections.location}
                onToggleSection={() => toggleSection('location')}
              />

              <EmergencyProfileSection 
                emergency={emergency}
                isExpanded={expandedSections.userProfile}
                onToggleExpand={() => toggleSection('userProfile')}
              />

              <EmergencyMedicalSection 
                emergency={emergency}
                isExpanded={expandedSections.medicalProfile}
                onToggleExpand={() => toggleSection('medicalProfile')}
              />

              <EmergencyContactsSection 
                emergency={emergency}
                isExpanded={expandedSections.contacts}
                onToggleExpand={() => toggleSection('contacts')}
              />

              {/* Closure Notes / Cancellation Reason */}
              {(emergency.resolutionNotes || emergency.cancellationReason) && (
                <div className="flex flex-col gap-4">
                  <h3 className={`text-xs font-black uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'} mb-4`}>
                    <svg className="w-4 h-4 mr-3 opacity-60 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Información de Cierre
                  </h3>
                  <div className={`p-5 rounded-2xl border shadow-sm ${
                    emergency.status === 'resolved' 
                      ? (isDarkMode ? 'bg-green-900/10 border-green-900/40' : 'bg-green-50 border-green-200') 
                      : (isDarkMode ? 'bg-red-950/10 border-red-900/30' : 'bg-red-50 border-red-100')
                  }`}>
                    <p className={`text-sm leading-relaxed ${
                      emergency.status === 'resolved' 
                        ? (isDarkMode ? 'text-green-400' : 'text-green-900') 
                        : (isDarkMode ? 'text-red-400' : 'text-red-900')
                    }`}>
                      {emergency.resolutionNotes || emergency.cancellationReason}
                    </p>
                  </div>
                </div>
              )}

              <EmergencyChronologySection 
                emergency={emergency}
                isExpanded={expandedSections.chronology}
                onToggleExpand={() => toggleSection('chronology')}
                scrollTrigger={scrollTrigger}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyDetailsModal;
