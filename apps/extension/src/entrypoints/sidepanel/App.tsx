import { buildBookingSheet, sheetToText } from '@vault/shared';
import { sampleTrip, sampleTravellers } from '../../demo/sample-trip';

export default function App() {
  // Demo data only. Sign-in, capture and search arrive in the next phases.
  const preview = sheetToText(buildBookingSheet(sampleTrip, sampleTravellers));

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 16, lineHeight: 1.4 }}>
      <h1 style={{ fontSize: 18, margin: '0 0 4px' }}>Travellers Vault</h1>
      <p style={{ margin: '0 0 16px', color: '#555' }}>
        Early build. Sign-in, capture and search are not connected yet.
      </p>
      <h2 style={{ fontSize: 14, margin: '0 0 4px' }}>Booking sheet preview (demo data)</h2>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, margin: 0 }}>{preview}</pre>
    </main>
  );
}
