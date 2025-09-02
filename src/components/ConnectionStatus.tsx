import React, { useState, useEffect } from 'react';
import { webSocketService } from '../services/WebSocketService';

const ConnectionStatus: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  useEffect(() => {
    // Verificar estado inicial
    setIsConnected(webSocketService.isConnected());

    // Escuchar eventos de conexión
    const handleConnected = () => {
      setIsConnected(true);
      setIsReconnecting(false);
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      setIsReconnecting(true);
    };

    const handleReconnectFailed = () => {
      setIsReconnecting(false);
    };

    // Registrar listeners
    webSocketService.on('connected', handleConnected);
    webSocketService.on('disconnected', handleDisconnected);
    webSocketService.on('reconnect_failed', handleReconnectFailed);

    // Cleanup
    return () => {
      webSocketService.off('connected', handleConnected);
      webSocketService.off('disconnected', handleDisconnected);
      webSocketService.off('reconnect_failed', handleReconnectFailed);
    };
  }, []);

  // Si está reconectando
  if (isReconnecting) {
    return (
      <div className="flex items-center justify-center space-x-3 bg-yellow-500/20 px-4 py-2 rounded-xl border border-yellow-500/30">
        <div className="w-2 h-2 bg-yellow-400 rounded-full animate-spin"></div>
        <span className="text-yellow-300 text-sm font-medium">Reconectando...</span>
      </div>
    );
  }

  // Si está conectado
  if (isConnected) {
    return (
      <div className="flex items-center justify-center space-x-3 bg-green-500/20 px-4 py-2 rounded-xl border border-green-500/30">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        <span className="text-green-300 text-sm font-medium">Conectado</span>
      </div>
    );
  }

  // Si está desconectado
  return (
    <div 
      className="flex items-center justify-center space-x-3 bg-red-500/20 px-4 py-2 rounded-xl border border-red-500/30 cursor-pointer hover:bg-red-500/30 transition-colors"
      onClick={() => webSocketService.reconnect()}
      title="Click para reconectar"
    >
      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
      <span className="text-red-300 text-sm font-medium">Desconectado</span>
    </div>
  );
};

export default ConnectionStatus;
