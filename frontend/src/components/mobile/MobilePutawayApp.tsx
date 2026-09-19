import React, { useState, useRef, useEffect } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { QrCode, Camera, CheckCircle2, ShieldAlert, Zap, RefreshCw, Sparkles, Check, AlertTriangle, Truck, Split } from 'lucide-react';

export const MobilePutawayApp: React.FC = () => {
  const { currentSite, putawayTasks, equipments, confirmPutawayTask, confirmPutawayTaskWithOverride, splitLpn } = useWms();
  const pendingTask = putawayTasks.find((p) => p.site === currentSite && p.status !== 'Confirmed');
  
  const siteEquipments = equipments.filter((e) => e.site === currentSite);
  const [selectedEquipment, setSelectedEquipment] = useState<string>(siteEquipments[0]?.code || 'RT-01');

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [scannedBin, setScannedBin] = useState('');
  const [visionVerified, setVisionVerified] = useState(false);

  // Scanner & Override Modals State
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [isCameraVisionModalOpen, setIsCameraVisionModalOpen] = useState(false);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [isSplitLpnModalOpen, setIsSplitLpnModalOpen] = useState(false);

  // Form Inputs
  const [manualInput, setManualInput] = useState('');
  const [overrideBin, setOverrideBin] = useState('');
  const [overrideReason, setOverrideReason] = useState('Location Full');
  const [passQty, setPassQty] = useState(pendingTask?.qty ? Math.ceil(pendingTask.qty * 0.8) : 10);
  const [rejectQty, setRejectQty] = useState(pendingTask?.qty ? Math.floor(pendingTask.qty * 0.2) : 2);
  const [qcRejectReason, setQcRejectReason] = useState('Temperature Excursion Damage');

  const [isAnalyzingVision, setIsAnalyzingVision] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if ((isBarcodeModalOpen || isCameraVisionModalOpen) && navigator.mediaDevices?.getUserMedia) {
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
  }, [isBarcodeModalOpen, isCameraVisionModalOpen]);

  if (!pendingTask) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
        <CheckCircle2 size={48} color="#10B981" style={{ margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '18px', fontWeight: 700 }}>All Putaway Tasks Completed!</h3>
        <p style={{ fontSize: '13px', color: '#64748B' }}>No pending directed putaway tasks assigned to your scanner.</p>
      </div>
    );
  }

  // Handle Barcode Scan Confirm
  const handleBarcodeScanned = (binCodeToUse?: string) => {
    const code = binCodeToUse || manualInput || pendingTask.directedBin;
    setScannedBin(code);
    setStep(2);
    setIsBarcodeModalOpen(false);
    setManualInput('');
  };

  // Handle AI Camera Vision Analysis
  const triggerVisionAnalysis = () => {
    setIsAnalyzingVision(true);
    setTimeout(() => {
      setIsAnalyzingVision(false);
      setVisionVerified(true);
      setStep(3);
      setIsCameraVisionModalOpen(false);
    }, 1500);
  };

  const handleFinalConfirm = () => {
    confirmPutawayTask(pendingTask.id);
    setStep(1);
    setScannedBin('');
    setVisionVerified(false);
  };

  const handleConfirmOverrideDrop = () => {
    if (!overrideBin) return;
    confirmPutawayTaskWithOverride(pendingTask.id, overrideBin, overrideReason, selectedEquipment);
    setIsOverrideModalOpen(false);
    setStep(1);
    setScannedBin('');
    setVisionVerified(false);
  };

  const handleConfirmLpnSplit = () => {
    splitLpn(pendingTask.fuaCode, passQty, rejectQty, qcRejectReason);
    setIsSplitLpnModalOpen(false);
    setStep(3);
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
      {/* Handheld Device Header with Equipment Sign-On */}
      <div style={{ backgroundColor: 'var(--brand-navy-dark)', color: '#FFFFFF', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
          <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#3B82F6', fontWeight: 700, letterSpacing: '1px' }}>
            Mobile Operator Terminal
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'rgba(59, 130, 246, 0.2)', padding: '2px 8px', borderRadius: '12px', border: '1px solid #3B82F6', fontSize: '11px', color: '#93C5FD', fontWeight: 700 }}>
            <Truck size={12} /> {selectedEquipment}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Task #{pendingTask.id}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: '#94A3B8' }}>Equipment:</span>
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
      <div style={{ backgroundColor: 'var(--brand-navy-dark)', color: '#FFFFFF', padding: '16px', textAlign: 'center' }}>
        <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--brand-red)', fontWeight: 700, letterSpacing: '1px' }}>
          Mobile Industrial Operator Terminal
        </div>
        <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Putaway Task #{pendingTask.id.slice(-4)}</h3>
      </div>

      {/* PPE & Cold Room Safety Alert Banner */}
      <div style={{ backgroundColor: '#FEF2F2', padding: '10px 16px', borderBottom: '1px solid #FCA5A5', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#B91C1C', fontWeight: 600 }}>
        <ShieldAlert size={16} /> PPE Alert: Wear Thermal Suits before entering {pendingTask.zone}!
      </div>

      {/* Task Details Card */}
      <div style={{ padding: '20px' }}>
        <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>TARGET DIRECTED BIN</span>
            <Badge variant={pendingTask.allocationRule === 'FEFO' ? 'red' : 'blue'}>{pendingTask.allocationRule} Strategy</Badge>
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--brand-red)' }}>
            {pendingTask.directedBin}
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '8px', color: '#0F172A' }}>
            {pendingTask.skuCode}
          </div>
          <div style={{ fontSize: '12px', color: '#64748B' }}>{pendingTask.skuDescription}</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A', marginTop: '6px' }}>
            Qty to Deposit: <strong>{pendingTask.qty} {pendingTask.uom}</strong>
          </div>
        </div>

        {/* 3-Step Action Sequence */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Step 1: Scan Bin Barcode */}
          <div style={{ opacity: step >= 1 ? 1 : 0.5 }}>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', justifyContent: 'space-between' }}
              onClick={() => {
                setManualInput(pendingTask.directedBin);
                setIsBarcodeModalOpen(true);
              }}
              disabled={step !== 1}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <QrCode size={18} />
                <span>1. Scan Bin Barcode</span>
              </div>
              {step > 1 ? <CheckCircle2 size={18} /> : <Zap size={16} color="#F59E0B" />}
            </button>
            {scannedBin && (
              <div style={{ fontSize: '12px', color: '#047857', fontWeight: 700, marginTop: '6px', textAlign: 'center', background: '#ECFDF5', padding: '6px', borderRadius: '6px', border: '1px solid #A7F3D0' }}>
                ✓ Scanned Bin Barcode: {scannedBin}
              </div>
            )}
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: '6px', color: '#EF4444', borderColor: '#FCA5A5', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
              onClick={() => {
                setOverrideBin(pendingTask.directedBin);
                setIsOverrideModalOpen(true);
              }}
            >
              <AlertTriangle size={12} /> Override Bin Location (Full / Damaged)
            </button>
          </div>

          {/* Step 2: Camera Vision Check */}
          <div style={{ opacity: step >= 2 ? 1 : 0.5 }}>
            <button
              className="btn btn-secondary"
              style={{ width: '100%', padding: '14px', justifyContent: 'space-between', borderColor: step === 2 ? 'var(--brand-red)' : '#E2E8F0', borderWidth: step === 2 ? '2px' : '1px' }}
              onClick={() => setIsCameraVisionModalOpen(true)}
              disabled={step !== 2}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={18} />
                <span>2. AI Camera Vision Check</span>
              </div>
              {step > 2 ? <CheckCircle2 size={18} color="#10B981" /> : <Sparkles size={16} color="#3B82F6" />}
            </button>
            {visionVerified && (
              <div style={{ fontSize: '12px', color: '#047857', fontWeight: 700, marginTop: '6px', textAlign: 'center', background: '#ECFDF5', padding: '6px', borderRadius: '6px', border: '1px solid #A7F3D0' }}>
                ✓ AI Camera Vision Matched & Verified
              </div>
            )}
          </div>

          {/* Step 3: Confirm Putaway */}
          <div style={{ opacity: step >= 3 ? 1 : 0.5 }}>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '16px', backgroundColor: step === 3 ? '#10B981' : '#CBD5E1', fontSize: '15px' }}
              onClick={handleFinalConfirm}
              disabled={step !== 3}
            >
              <CheckCircle2 size={20} />
              <span>3. Confirm Putaway Complete</span>
            </button>
          </div>
        </div>
      </div>

      {/* Barcode Scanner Camera Modal */}
      <Modal isOpen={isBarcodeModalOpen} onClose={() => setIsBarcodeModalOpen(false)} title="Laser Barcode & RFID Scanner Viewfinder">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Scanner Viewfinder Box */}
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
            {/* Live Video Stream or Fallback Background */}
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
                <div style={{ fontSize: '11px', color: '#94A3B8' }}>Point handheld reader at bin label</div>
              </div>
            )}

            {/* Corner Bracket Reticles */}
            <div style={{ position: 'absolute', top: 20, left: 20, width: 30, height: 30, borderTop: '3px solid #EF4444', borderLeft: '3px solid #EF4444' }} />
            <div style={{ position: 'absolute', top: 20, right: 20, width: 30, height: 30, borderTop: '3px solid #EF4444', borderRight: '3px solid #EF4444' }} />
            <div style={{ position: 'absolute', bottom: 20, left: 20, width: 30, height: 30, borderBottom: '3px solid #EF4444', borderLeft: '3px solid #EF4444' }} />
            <div style={{ position: 'absolute', bottom: 20, right: 20, width: 30, height: 30, borderBottom: '3px solid #EF4444', borderRight: '3px solid #EF4444' }} />

            {/* Scanning Red Laser Line */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: '2px',
                backgroundColor: '#EF4444',
                boxShadow: '0 0 12px 3px #EF4444',
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            />

            {/* Target Bin Label Badge */}
            <div style={{ position: 'absolute', bottom: 12, backgroundColor: 'rgba(15, 23, 42, 0.85)', padding: '6px 12px', borderRadius: '20px', border: '1px solid #475569', color: '#FFFFFF', fontSize: '11px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Zap size={14} color="#F59E0B" /> Expected Target: <span style={{ color: '#F87171' }}>{pendingTask.directedBin}</span>
            </div>
          </div>

          {/* Barcode Input & Instant Simulation Controls */}
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '6px' }}>Scan or Enter Barcode / RFID Tag</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. BLAST A1 - BIN 12"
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
              style={{ width: '100%', padding: '12px', backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', color: '#B91C1C', fontWeight: 700 }}
              onClick={() => handleBarcodeScanned(pendingTask.directedBin)}
            >
              <Zap size={16} /> Trigger Auto-Laser Scan ({pendingTask.directedBin})
            </button>
          </div>
        </div>
      </Modal>

      {/* AI Camera Vision Inspection Modal */}
      <Modal isOpen={isCameraVisionModalOpen} onClose={() => setIsCameraVisionModalOpen(false)} title="AI Camera Vision Inspection & QC Match">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* AI Camera Viewfinder Box */}
          <div
            style={{
              position: 'relative',
              height: '240px',
              backgroundColor: '#090D16',
              borderRadius: '12px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #1E293B',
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
                opacity: cameraActive ? 0.9 : 0.3,
              }}
            />

            {/* AI Bounding Box Overlays */}
            <div style={{ position: 'absolute', top: 30, left: 40, right: 40, bottom: 30, border: '2px dashed #10B981', borderRadius: '8px', padding: '8px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ backgroundColor: '#10B981', color: '#FFFFFF', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 700 }}>
                  SKU MATCH 100%
                </span>
                <span style={{ backgroundColor: '#3B82F6', color: '#FFFFFF', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 700 }}>
                  LOT: LOT-20260715
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ backgroundColor: 'rgba(15, 23, 42, 0.8)', color: '#A7F3D0', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 700 }}>
                  TEMP: -21.4°C PASS
                </span>
                <span style={{ backgroundColor: 'rgba(239, 68, 68, 0.9)', color: '#FFFFFF', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 700 }}>
                  QTY: {pendingTask.qty} {pendingTask.uom}
                </span>
              </div>
            </div>

            {isAnalyzingVision && (
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.85)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', color: '#FFFFFF' }}>
                <RefreshCw size={32} className="spin" color="#10B981" />
                <div style={{ fontSize: '13px', fontWeight: 700 }}>AI Vision Engine Analyzing Frame...</div>
                <div style={{ fontSize: '11px', color: '#94A3B8' }}>Verifying box dimensions & RFID tag alignment</div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', backgroundColor: '#3B82F6', fontSize: '14px' }}
              onClick={triggerVisionAnalysis}
              disabled={isAnalyzingVision}
            >
              <Camera size={18} />
              <span>{isAnalyzingVision ? 'Analyzing Frame...' : 'Capture & Verify AI Vision Frame'}</span>
            </button>

            <button
              className="btn btn-secondary"
              style={{ width: '100%', padding: '10px', borderColor: '#F59E0B', color: '#B45309', fontWeight: 700 }}
              onClick={() => {
                setPassQty(Math.ceil(pendingTask.qty * 0.8));
                setRejectQty(Math.floor(pendingTask.qty * 0.2));
                setIsSplitLpnModalOpen(true);
              }}
            >
              <Split size={16} /> Split LPN (Pass vs QC Reject)
            </button>

            <div style={{ fontSize: '11px', color: '#64748B', textAlign: 'center' }}>
              Dual camera vision confirms bin location, physical box count, and lot serial match.
            </div>
          </div>
        </div>
      </Modal>

      {/* Bin Override Modal */}
      <Modal isOpen={isOverrideModalOpen} onClose={() => setIsOverrideModalOpen(false)} title="Putaway Bin Location Override">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#B91C1C', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <AlertTriangle size={18} />
            Overriding directed bin triggers an automatic Cycle Count task for supervisor investigation.
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Directed Target Bin</label>
            <input type="text" value={pendingTask.directedBin} disabled style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontWeight: 700, color: '#64748B' }} />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Actual Drop Bin Barcode *</label>
            <input
              type="text"
              value={overrideBin}
              onChange={(e) => setOverrideBin(e.target.value)}
              placeholder="e.g. Blast A1 - Bin 18"
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700 }}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Override Reason Code *</label>
            <select
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600 }}
            >
              <option value="Location Full">Location Full / Max Pallet Limit</option>
              <option value="Temperature Deviation">Temperature Setpoint Mismatch</option>
              <option value="Damaged Bin / Rack">Damaged Bin / Physical Barrier</option>
              <option value="Supervisor Directed">Supervisor Verbal Instruction</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-secondary" onClick={() => setIsOverrideModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" style={{ backgroundColor: '#EF4444' }} onClick={handleConfirmOverrideDrop} disabled={!overrideBin}>
              Confirm Override & Drop
            </button>
          </div>
        </div>
      </Modal>

      {/* QC LPN Split Modal */}
      <Modal isOpen={isSplitLpnModalOpen} onClose={() => setIsSplitLpnModalOpen(false)} title={`QC Inspection LPN Split — ${pendingTask.fuaCode}`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1D4ED8', fontSize: '12px', fontWeight: 600 }}>
            Splitting generates a separate rejected sub-LPN (`{pendingTask.fuaCode}-REJECT`) quarantined on QC Hold.
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: '#047857', display: 'block', marginBottom: '4px' }}>Passed Qty (Available)</label>
              <input
                type="number"
                value={passQty}
                onChange={(e) => setPassQty(Number(e.target.value))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', fontSize: '14px', fontWeight: 800, color: '#047857' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: '#B91C1C', display: 'block', marginBottom: '4px' }}>Rejected Qty (QC Hold)</label>
              <input
                type="number"
                value={rejectQty}
                onChange={(e) => setRejectQty(Number(e.target.value))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', fontSize: '14px', fontWeight: 800, color: '#B91C1C' }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>Quality Rejection Reason Code</label>
            <select
              value={qcRejectReason}
              onChange={(e) => setQcRejectReason(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
            >
              <option value="Temperature Excursion Damage">Temperature Excursion Damage</option>
              <option value="Torn Packaging / Spill">Torn Packaging / Spill</option>
              <option value="Short Expiry Date">Short Expiry Date</option>
              <option value="Seal Intact Violation">Seal Intact Violation</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-secondary" onClick={() => setIsSplitLpnModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" style={{ backgroundColor: '#F59E0B' }} onClick={handleConfirmLpnSplit}>
              Confirm LPN Split
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

