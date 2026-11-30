import React, { useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import SignatureScreen, { SignatureViewRef } from 'react-native-signature-canvas';

interface SignaturePadProps {
  /** Receives a PNG data URL (data:image/png;base64,...) — the only format the API accepts. */
  onSave: (signatureDataUrl: string) => void;
  onCancel: () => void;
  signerName: string;
  signerRole: 'admin' | 'tenant';
  /** What is being signed. Defaults to an inspection (the original use). */
  context?: 'inspection' | 'contract';
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PAD_WIDTH = SCREEN_WIDTH - 48;
const PAD_HEIGHT = 200;

const CANVAS_STYLE = `.m-signature-pad { box-shadow: none; border: none; margin: 0; padding: 0; }
  .m-signature-pad--body { border: none; margin: 0; }
  .m-signature-pad--footer { display: none; }
  body, html { width: 100%; height: 100%; background: #ffffff; }`;

const SIGNER_LABELS = {
  inspection: { admin: 'Inspector', tenant: 'Inquilino' },
  contract: { admin: 'Arrendador', tenant: 'Inquilino' },
} as const;

const LEGAL_TEXT = {
  inspection: 'Al firmar, confirmo que he revisado esta inspección y estoy de acuerdo con los hallazgos documentados.',
  contract: 'Al firmar, confirmo que he leído este contrato de arrendamiento y acepto sus términos.',
} as const;

export default function SignaturePad({ onSave, onCancel, signerName, signerRole, context = 'inspection' }: SignaturePadProps) {
  const signerLabel = SIGNER_LABELS[context][signerRole];
  const sigRef = useRef<SignatureViewRef>(null);
  const [hasStrokes, setHasStrokes] = useState(false);

  const clearSignature = () => {
    sigRef.current?.clearSignature();
    setHasStrokes(false);
  };

  // Asks the canvas for the image; it answers through onOK (or onEmpty).
  const saveSignature = () => {
    if (!hasStrokes) return;
    sigRef.current?.readSignature();
  };

  const handleOK = (dataUrl: string) => {
    if (dataUrl && dataUrl !== 'data:image/png;base64,') onSave(dataUrl);
  };

  const roleColors = {
    admin: { primary: '#C8102E', secondary: '#9B1B30' },
    tenant: { primary: '#0ea5e9', secondary: '#0284c7' },
  };

  const colors = roleColors[signerRole];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="create-outline" size={24} color={colors.primary} />
        </View>
        <View>
          <Text style={styles.headerTitle}>Firma Digital</Text>
          <Text style={styles.headerSubtitle}>
            {signerRole === 'admin' ? '👨‍💼' : '🏠'} {signerLabel}: {signerName}
          </Text>
        </View>
      </View>

      {/* Signature Pad */}
      <View style={styles.padContainer}>
        <View style={styles.signaturePad}>
          <SignatureScreen
            ref={sigRef}
            onOK={handleOK}
            onBegin={() => setHasStrokes(true)}
            onClear={() => setHasStrokes(false)}
            webStyle={CANVAS_STYLE}
            imageType="image/png"
            backgroundColor="#ffffff"
            penColor="#1a1a2e"
            autoClear={false}
            style={{ width: PAD_WIDTH, height: PAD_HEIGHT }}
          />
          {!hasStrokes && (
            <View style={styles.placeholder} pointerEvents="none">
              <Ionicons name="finger-print-outline" size={40} color="rgba(0,0,0,0.1)" />
              <Text style={styles.placeholderText}>Firme aquí con su dedo</Text>
            </View>
          )}
        </View>
        
        {/* Signature Line */}
        <View style={styles.signatureLine}>
          <View style={styles.line} />
          <Text style={styles.signatureLabel}>Firma del {signerLabel}</Text>
        </View>
      </View>

      {/* Legal Text */}
      <Text style={styles.legalText}>
        {LEGAL_TEXT[context]}
      </Text>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.clearButton} onPress={clearSignature}>
          <Ionicons name="refresh-outline" size={18} color="#888" />
          <Text style={styles.clearButtonText}>Limpiar</Text>
        </TouchableOpacity>

        <View style={styles.mainActions}>
          <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.saveButton, !hasStrokes && styles.saveButtonDisabled]} 
            onPress={saveSignature}
            disabled={!hasStrokes}
          >
            <LinearGradient
              colors={hasStrokes ? [colors.primary, colors.secondary] : ['#444', '#333']}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.saveButtonText}>Confirmar Firma</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(200,16,46,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  padContainer: {
    marginBottom: 16,
  },
  signaturePad: {
    width: PAD_WIDTH,
    height: PAD_HEIGHT,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 8,
    fontSize: 14,
    color: 'rgba(0,0,0,0.3)',
  },
  signatureLine: {
    marginTop: 12,
    alignItems: 'center',
  },
  line: {
    width: '80%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  signatureLabel: {
    marginTop: 6,
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
  legalText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 16,
  },
  actions: {
    gap: 12,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  clearButtonText: {
    fontSize: 14,
    color: '#888',
  },
  mainActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
  },
  saveButton: {
    flex: 2,
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
