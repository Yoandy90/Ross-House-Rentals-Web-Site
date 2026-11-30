import FeatureGate from '../components/FeatureGate'

// Third-party owner sign-up stays closed until property management is switched
// on in Admin → Configuración → Módulos (requires a TREC license).
export default function LandlordLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate feature="property_management">{children}</FeatureGate>
}
