import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { MobilePutawayApp } from '../../components/mobile/MobilePutawayApp';
import { ArrowDownRight, Smartphone, CheckCircle2, AlertTriangle, Layers } from 'lucide-react';

export const ReceivingPutawayView: React.FC = () => {
  const { currentSite, putawayTasks, skus, clients, addGrn, confirmPutawayTask } = useWms();
  const [viewMode, setViewMode] = useState<'Desktop' | 'MobileApp'>('Desktop');
  const [showDebitNoteBanner, setShowDebitNoteBanner] = useState(false);

  // New GRN Form State
  const [selectedClient, setSelectedClient] = useState('cli-01');
  const [dock, setDock] = useState('Dock 01 (Frozen)');
  const [transportComp, setTransportComp] = useState('Apex Cold Logistics');
  const [truckPlate, setTruckPlate] = useState('MH-04-AB-9988');
  const [cargoType, setCargoType] = useState<'Own Fleet' | 'Third-Party Carrier' | 'Rail Freight'>('Third-Party Carrier');

  // Line Item
  const [skuCode, setSkuCode] = useState('SKU-FZ-MEAT-01');
  const [expectedQty, setExpectedQty] = useState(100);
  const [receivedQty, setReceivedQty] = useState(90); // Shortage scenario
  const [lot, setLot] = useState('LOT-20260803-NEW');
  const [expiry, setExpiry] = useState('2026-11-30');
  const [qcDecision, setQcDecision] = useState<'Passed' | 'Pending QC' | 'Failed'>('Passed');

  const siteTasks = putawayTasks.filter((p) => p.site === currentSite);

  const handleCreateGrn = (e: React.FormEvent) => {
    e.preventDefault();
    const clientObj = clients.find((c) => c.id === selectedClient);

    const isShortage = receivedQty < expectedQty;
    if (isShortage) {
      setShowDebitNoteBanner(true);
    }

    addGrn({
      date: `2026-08-03 ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      supplierClientId: selectedClient,
      supplierName: clientObj ? clientObj.name : 'Supplier',
      transportCompany: transportComp,
      truckPlate,
      cargoType,
      skuCount: 1,
      expectedQty,
      receivedQty,
      qcStatus: qcDecision,
      docStatus: 'Complete',
      overallStatus: isShortage ? 'Mismatch' : 'Putaway Done',
      site: currentSite,
      dock,
      lineItems: [
        {
          id: `gl-${Date.now()}`,
          skuCode,
          description: skus.find((s) => s.code === skuCode)?.description || skuCode,
          expectedQty,
          receivedQty,
          lot,
          expiry,
          visionStatus: isShortage ? 'Shortage' : 'Matched',
        },
      ],
      requiredDocs: [
        { name: 'Delivery Guide / Invoice', received: true, mandatory: true },
        { name: 'Temperature Log', received: true, mandatory: true },
      ],
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Mode Switch */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Receiving & Directed Putaway</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            FEFO & Velocity allocation engine with dual camera-vision verification & mobile putaway app
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', background: '#FFFFFF', padding: '4px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
          <button
            onClick={() => setViewMode('Desktop')}
            style={{
              padding: '6px 16px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: viewMode === 'Desktop' ? 'var(--brand-red)' : 'transparent',
              color: viewMode === 'Desktop' ? '#FFFFFF' : '#64748B',
            }}
          >
            Desktop Form & Tasks
          </button>
          <button
            onClick={() => setViewMode('MobileApp')}
            style={{
              padding: '6px 16px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: viewMode === 'MobileApp' ? 'var(--brand-red)' : 'transparent',
              color: viewMode === 'MobileApp' ? '#FFFFFF' : '#64748B',
            }}
          >
            <Smartphone size={15} /> Mobile Operator View
          </button>
        </div>
      </div>

      {viewMode === 'MobileApp' ? (
        <MobilePutawayApp />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* Create GRN Form */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <ArrowDownRight size={18} color="var(--brand-red)" />
              <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Receiving Intake Form</h3>
            </div>

            {showDebitNoteBanner && (
              <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#B91C1C', fontSize: '13px', marginBottom: '16px' }}>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertTriangle size={16} /> Shortage Detected (Received &lt; Expected)
                </div>
                <div>Auto-drafting Supplier Debit Note routed to Traceability Integration Platform.</div>
              </div>
            )}

            <form onSubmit={handleCreateGrn} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Supplier / Client</label>
                  <select value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Dock Platform</label>
                  <select value={dock} onChange={(e) => setDock(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                    <option value="Dock 01 (Frozen)">Dock 01 (Frozen)</option>
                    <option value="Dock 02 (Chill)">Dock 02 (Chill)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Carrier</label>
                  <input type="text" value={transportComp} onChange={(e) => setTransportComp(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Truck Plate (ANPR)</label>
                  <input type="text" value={truckPlate} onChange={(e) => setTruckPlate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Cargo Type</label>
                  <select value={cargoType} onChange={(e) => setCargoType(e.target.value as any)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                    <option value="Third-Party Carrier">Third-Party</option>
                    <option value="Own Fleet">Own Fleet</option>
                    <option value="Rail Freight">Rail Freight</option>
                  </select>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '12px', marginTop: '4px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A', marginBottom: '8px' }}>Line Item Entry & Camera Vision Counter</div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px', marginBottom: '8px' }}>
                  <div>
                    <label style={{ fontSize: '11px', color: '#64748B' }}>Select SKU</label>
                    <select value={skuCode} onChange={(e) => setSkuCode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }}>
                      {skus.map((s) => (
                        <option key={s.id} value={s.code}>{s.code} - {s.description}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', color: '#64748B' }}>Expected</label>
                    <input type="number" value={expectedQty} onChange={(e) => setExpectedQty(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', color: '#64748B' }}>Vision Recv</label>
                    <input type="number" value={receivedQty} onChange={(e) => setReceivedQty(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '11px', color: '#64748B' }}>Lot / Batch</label>
                    <input type="text" value={lot} onChange={(e) => setLot(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', color: '#64748B' }}>Expiry Date</label>
                    <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', color: '#64748B' }}>QC Decision</label>
                    <select value={qcDecision} onChange={(e) => setQcDecision(e.target.value as any)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }}>
                      <option value="Passed">Accept (Passed)</option>
                      <option value="Pending QC">Pending QC</option>
                      <option value="Failed">Quarantine (Failed)</option>
                    </select>
                  </div>
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>
                <CheckCircle2 size={16} /> Confirm GRN & Trigger Putaway Engine
              </button>
            </form>
          </div>

          {/* Directed Putaway Tasks Panel */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={18} color="#10B981" />
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Auto-Directed Putaway Tasks</h3>
              </div>
              <Badge variant="blue">Engine Active</Badge>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {siteTasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    backgroundColor: task.status === 'Confirmed' ? '#ECFDF5' : '#F8FAFC',
                    border: task.status === 'Confirmed' ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, fontSize: '13px', color: 'var(--brand-navy)' }}>{task.fuaCode}</span>
                    <Badge variant={task.allocationRule === 'FEFO' ? 'red' : 'blue'}>
                      {task.allocationRule} Rule
                    </Badge>
                  </div>

                  <div style={{ fontSize: '12px', color: '#0F172A', fontWeight: 600 }}>
                    {task.skuCode} - {task.skuDescription} ({task.qty} {task.uom})
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
                    <div style={{ fontSize: '12px', color: '#64748B' }}>
                      Directed To: <strong style={{ color: 'var(--brand-red)' }}>{task.directedBin}</strong>
                    </div>
                    {task.status !== 'Confirmed' ? (
                      <button className="btn btn-primary btn-sm" onClick={() => confirmPutawayTask(task.id)}>
                        Confirm Putaway
                      </button>
                    ) : (
                      <Badge variant="green">Putaway Complete ✓</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
