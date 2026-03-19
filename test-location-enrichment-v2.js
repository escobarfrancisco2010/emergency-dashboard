const EmergencyService = require('./backend/services/EmergencyService');
const fs = require('fs');

async function testEnrichment() {
  const output = [];
  output.push('🧪 Testing location enrichment logic...');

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
    output.push(`\nCase: ${mock.description}`);
    const enriched = EmergencyService.enrichLocationData(mock.location);
    output.push('Result Address Object:', JSON.stringify(enriched.address, null, 2));
    
    // Validations
    if (mock.description.includes('Structured') || mock.description.includes('String')) {
        if (enriched.address.city && enriched.address.neighborhood && enriched.address.referencePoint) {
            output.push('✅ Success: Extracted fields and reference point');
        } else {
            output.push('❌ Failure: Missing expected fields');
        }
    } else {
        if (enriched.address.referencePoint) {
            output.push('✅ Success: Created fallback reference point');
        }
    }
  }
  
  fs.writeFileSync('enrichment-test-results.txt', output.join('\n'));
}

testEnrichment().catch(console.error);
