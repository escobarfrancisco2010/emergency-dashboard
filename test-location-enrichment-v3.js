const EmergencyService = require('./backend/services/EmergencyService');
const fs = require('fs');

async function testEnrichment() {
  const output = [];
  output.push('🧪 Testing ASYNC location enrichment with Reverse Geocoding...');

  const mockLocations = [
    {
      description: 'Coordinates only (testing Nominatim)',
      location: {
        latitude: -25.281897, // Example coord in Asunción
        longitude: -57.635039
      }
    },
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
    }
  ];

  for (const mock of mockLocations) {
    output.push(`\nCase: ${mock.description}`);
    try {
        const enriched = await EmergencyService.enrichLocationData(mock.location);
        output.push('Result Address Object:', JSON.stringify(enriched.address, null, 2));
        
        // Validations
        if (enriched.address.city && enriched.address.neighborhood && enriched.address.referencePoint) {
            output.push('✅ Success: Extracted fields and reference point');
        } else {
            output.push('❌ Failure: Missing expected fields');
        }
    } catch (error) {
        output.push(`❌ Error: ${error.message}`);
    }
  }
  
  fs.writeFileSync('enrichment-test-results-v3.txt', output.join('\n'));
  console.log('Results written to enrichment-test-results-v3.txt');
}

testEnrichment().catch(console.error);
