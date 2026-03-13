import React, { useState, useEffect } from 'react';

const APITest: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testAPI = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🧪 Probando API...');
      const response = await fetch('/api/emergencies');
      console.log('📡 Response:', response.status, response.statusText);
      
      if (response.ok) {
        const result = await response.json();
        console.log('📊 Data:', result);
        setData(result);
      } else {
        setError(`Error ${response.status}: ${response.statusText}`);
      }
    } catch (err) {
      console.error('❌ Error:', err);
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testAPI();
  }, []);

  return (
    <div className="p-4 bg-white/5 rounded-lg border border-white/10">
      <h3 className="text-white font-bold mb-4">🧪 Prueba de API</h3>
      
      {loading && <p className="text-blue-400">🔄 Cargando...</p>}
      {error && <p className="text-red-400">❌ Error: {error}</p>}
      
      {data && (
        <div className="text-white">
          <p>✅ API funcionando correctamente</p>
          <p>📊 Total emergencias: {data.emergencies?.length || 0}</p>
          <p>📈 Estadísticas: {JSON.stringify(data.total)}</p>
          {data.emergencies && data.emergencies.length > 0 && (
            <div className="mt-2">
              <p>🔍 Primera emergencia:</p>
              <pre className="text-xs bg-black/20 p-2 rounded">
                {JSON.stringify(data.emergencies[0], null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
      
      <button 
        onClick={testAPI}
        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        🔄 Probar API
      </button>
    </div>
  );
};

export default APITest;
