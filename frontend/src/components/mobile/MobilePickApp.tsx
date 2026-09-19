import React, { useState, useRef, useEffect } from 'react';
import { useWms } from '../../context/WmsContext';
import { Modal } from '../../components/common/Modal';
import { QrCode, CheckCircle2, Zap, Check, Truck, Navigation } from 'lucide-react';

export const MobilePickApp: React.FC = () => {
  const { currentSite, pickTasks, locations, equipments, confirmPickTask } = useWms();
  
  const siteEquipments = equipments.filter((e) => e.site === currentSite);
  const [selectedEquipment, setSelectedEquipment] = useState<string>(siteEquipments[0]?.code || 'RT-01');

  // 3D Spatial Path Sequencing Algorithm (Euclidean Distance from origin X:0, Y:0, Z:0)
  const siteTasks = pickTasks
    .filter((pt) => pt.site === currentSite && pt.status !== 'Complete')
    .sort((a, b) => {
      const locA = locations.find((l) => a.fromLocation.includes(l.zone));
      const locB = locations.find((l) => b.fromLocation.includes(l.zone));
      const distA = Math.sqrt(Math.pow(locA?.coordX || 10, 2) + Math.pow(locA?.coordY || 10, 2) + Math.pow(locA?.coordZ || 1, 2));
      const distB = Math.sqrt(Math.pow(locB?.coordX || 10, 2) + Math.pow(locB?.coordY || 10, 2) + Math.pow(locB?.coordZ || 1, 2));
      return distA - distB;
    });

  const activeTask = siteTasks[0];
  
  const [scannedBin, setScannedBin] = useState('');
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isBarcodeModalOpen && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            videoRef.current.play().catch(() => {});
          }
          setCameraActive(true);
        })
        .catch(() => {
          setCameraActive(false);
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      setCameraActive(false);
    };
  }, [isBarcodeModalOpen]);

  if (!activeTask) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
        <CheckCircle2 size={48} color="#10B981" style={{ margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: 700 }}>All Pick Tasks Complete!</h3>
        <p style={{ fontSize: '13px', color: '#64748B' }}>No active wave picking assignments in queue.</p>
      </div>
    );
  }

  const activeLocationNode = locations.find((l) => activeTask.fromLocation.includes(l.zone));

  const handleBarcodeScanned = (binCodeToUse?: string) => {
    const code = binCodeToUse || manualInput || activeTask.fromLocation;
    setScannedBin(code);
    setIsBarcodeModalOpen(false);
    setManualInput('');
  };

  const handleConfirmPick = () => {
    confirmPickTask(activeTask.id);
    setScannedBin('');
  };

  return (
    <div
      style={{
        maxWidth: '440px',
        margin: '0 auto',
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '2px solid var(--brand-navy-dark)',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        overflow: 'hidden',
      }}
    >
      <div style={{ backgroundColor: 'var(--brand-navy-dark)', color: '#FFFFFF', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
          <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#3B82F6', fontWeight: 700, letterSpacing: '1px' }}>
            3D Optimized Pick Pathing
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'rgba(59, 130, 246, 0.2)', padding: '2px 8px', borderRadius: '12px', border: '1px solid #3B82F6', fontSize: '11px', color: '#93C5FD', fontWeight: 700 }}>
            <Truck size={12} /> {selectedEquipment}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700 }}>{activeTask.waveId} — Task #{activeTask.taskId}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: '#94A3B8' }}>Vehicle:</span>
            <select
              value={selectedEquipment}
              onChange={(e) => setSelectedEquipment(e.target.value)}
              style={{ padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, backgroundColor: '#1E293B', color: '#FFFFFF', border: '1px solid #475569' }}
            >
              {siteEquipments.map((eq) => (
                <option key={eq.id} value={eq.code}>{eq.code} ({eq.type})</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>OPTIMIZED SOURCE LOCATION</div>
            {activeLocationNode?.coordX && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#3B82F6', fontWeight: 700 }}>
                <Navigation size={12} /> (X:{activeLocationNode.coordX}, Y:{activeLocationNode.coordY}, Z:{activeLocationNode.coordZ})
              </div>
            )}
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--brand-navy)' }}>
            {activeTask.fromLocation}
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '8px', color: '#0F172A' }}>
            {activeTask.skuCode}
          </div>
          <div style={{ fontSize: '12px', color: '#64748B' }}>{activeTask.skuDescription}</div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--brand-red)', marginTop: '8px' }}>
            Pick Qty: {activeTask.qty} units
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            className="btn btn-secondary"
            style={{ width: '100%', padding: '14px', justifyContent: 'space-between', borderColor: 'var(--brand-navy)', borderWidth: '2px' }}
            onClick={() => {
              setManualInput(activeTask.fromLocation);
              setIsBarcodeModalOpen(true);
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <QrCode size={18} />
              <span>Scan Location Barcode</span>
            </div>
            {scannedBin ? <CheckCircle2 size={18} color="#10B981" /> : <Zap size={16} color="#F59E0B" />}
          </button>

          {scannedBin && (
            <div style={{ padding: '8px', borderRadius: '6px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#047857', fontSize: '12px', fontWeight: 700, textAlign: 'center' }}>
              ✓ Location Barcode Confirmed: {scannedBin}
            </div>
          )}

          <button
            className="btn btn-primary"
            style={{ width: '100%', padding: '16px', backgroundColor: scannedBin ? '#10B981' : '#CBD5E1', fontSize: '15px' }}
            onClick={handleConfirmPick}
            disabled={!scannedBin}
          >
            <CheckCircle2 size={20} />
            <span>Confirm Picked & Move to Pack</span>
          </button>
        </div>
      </div>

      {/* Barcode Scanner Modal */}
      <Modal isOpen={isBarcodeModalOpen} onClose={() => setIsBarcodeModalOpen(false)} title="Laser Barcode Scanner Viewfinder">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              position: 'relative',
              height: '240px',
              backgroundColor: '#0F172A',
              borderRadius: '12px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #334155',
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: cameraActive ? 0.9 : 0.2,
              }}
            />

            {!cameraActive && (
              <div style={{ position: 'absolute', color: '#64748B', textAlign: 'center', fontSize: '12px' }}>
                <QrCode size={40} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                <div>Camera Viewfinder Active (Simulation Mode)</div>
                <div style={{ fontSize: '11px', color: '#94A3B8' }}>Point handheld reader at source bin label</div>
              </div>
            )}

            {/* Corner Bracket Reticles */}
            <div style={{ position: 'absolute', top: 20, left: 20, width: 30, height: 30, borderTop: '3px solid #3B82F6', borderLeft: '3px solid #3B82F6' }} />
            <div style={{ position: 'absolute', top: 20, right: 20, width: 30, height: 30, borderTop: '3px solid #3B82F6', borderRight: '3px solid #3B82F6' }} />
            <div style={{ position: 'absolute', bottom: 20, left: 20, width: 30, height: 30, borderBottom: '3px solid #3B82F6', borderLeft: '3px solid #3B82F6' }} />
            <div style={{ position: 'absolute', bottom: 20, right: 20, width: 30, height: 30, borderBottom: '3px solid #3B82F6', borderRight: '3px solid #3B82F6' }} />

            {/* Scanning Laser */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: '2px',
                backgroundColor: '#3B82F6',
                boxShadow: '0 0 12px 3px #3B82F6',
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            />

            <div style={{ position: 'absolute', bottom: 12, backgroundColor: 'rgba(15, 23, 42, 0.85)', padding: '6px 12px', borderRadius: '20px', border: '1px solid #475569', color: '#FFFFFF', fontSize: '11px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Zap size={14} color="#F59E0B" /> Expected Source: <span style={{ color: '#60A5FA' }}>{activeTask.fromLocation}</span>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Scan or Enter Barcode</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. BLAST A1 - BIN 04"
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600 }}
              />
              <button
                className="btn btn-primary"
                onClick={() => handleBarcodeScanned(manualInput)}
              >
                <Check size={16} /> Confirm Code
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              className="btn btn-secondary"
              style={{ width: '100%', padding: '12px', backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', color: '#1D4ED8', fontWeight: 700 }}
              onClick={() => handleBarcodeScanned(activeTask.fromLocation)}
            >
              <Zap size={16} /> Trigger Auto-Laser Scan ({activeTask.fromLocation})
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

