const EmergencyService = require('./backend/services/EmergencyService');

async function testEnrichment() {
  console.log('🧪 Testing location enrichment logic...');

  const mockLocations = [
    {
      description: 'Structured address with missing city/neighborhood',
      location: {
        latitude: -25.2637,
        longitude: -57.5759,
        address: {
          fullAddress: 'Av. Mcal. López 1234, Recoleta, Asunción, Paraguay'
        }
      }
    },
    {
      description: 'String address',
      location: {
        latitude: -25.2637,
        longitude: -57.5759,
        address: 'Calle Palma 456, Centro, Asunción, Paraguay'
      }
    },
    {
      description: 'No address (only coordinates)',
      location: {
        latitude: -25.2637,
        longitude: -57.5759
      }
    }
  ];

  for (const mock of mockLocations) {
    console.log(`\nCase: ${mock.description}`);
    const enriched = EmergencyService.enrichLocationData(mock.location);
    console.log('Result:', JSON.stringify(enriched.address, null, 2));
    
    // Validations
    if (mock.description.includes('Structured') || mock.description.includes('String')) {
        if (enriched.address.city && enriched.address.neighborhood && enriched.address.referencePoint) {
            console.log('✅ Success: Extracted fields and reference point');
        } else {
            console.log('❌ Failure: Missing expected fields');
        }
    } else {
        if (enriched.address.referencePoint) {
            console.log('✅ Success: Created fallback reference point');
        }
    }
  }
}

testEnrichment().catch(console.error);
