import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { ProcessFlow } from '../../components/common/ProcessFlow';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ShieldCheck } from 'lucide-react';

export const DispatchYardView: React.FC = () => {
  const { currentSite, dispatches, clients, transports, drivers, addDispatch, generateEwayBill, gateOutDispatch } = useWms();
  const [selectedDispatchId, setSelectedDispatchId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Dispatch Form State
  const [selectedClient, setSelectedClient] = useState(clients[0]?.id || 'cli-01');
  const [selectedTransport, setSelectedTransport] = useState(transports[0]?.name || 'Apex Cold Logistics');
  const [selectedDriver, setSelectedDriver] = useState(drivers[0]?.name || 'Ramesh Kumar');
  const [truckPlate, setTruckPlate] = useState('MH-04-AB-1234');
  const [dock, setDock] = useState('Dock 03 (Outbound)');
  const [orderCount, setOrderCount] = useState(2);
  const [totalQty, setTotalQty] = useState(120);

  const siteDispatches = dispatches.filter((d) => d.site === currentSite);
  const activeDispatch = dispatches.find((d) => d.id === selectedDispatchId);

  const handleCreateDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    const clientObj = clients.find((c) => c.id === selectedClient);
    const driverObj = drivers.find((d) => d.name === selectedDriver);

    addDispatch({
      date: `2026-08-03 ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      clientId: selectedClient,
      clientName: clientObj ? clientObj.name : 'Client Company',
      transportCompany: selectedTransport,
      truckPlate,
      driverName: selectedDriver,
      driverLicense: driverObj ? driverObj.license : 'DL-MH04-2022-9988',
      dock,
      orderCount,
      totalQty,
      site: currentSite,
    });
    setIsCreateModalOpen(false);
  };

  const stages = [
    { label: 'Order Release', status: 'complete' as const },
    { label: 'Wave Planning', status: 'complete' as const },
    { label: 'Pick & Pack', status: 'complete' as const },
    { label: 'Load (Video Verify)', status: activeDispatch?.videoVerified ? ('complete' as const) : ('active' as const) },
    { label: 'E-Way Bill', status: activeDispatch?.ewayBillNumber ? ('complete' as const) : ('pending' as const) },
    { label: 'Gate-Out (ANPR)', status: activeDispatch?.status === 'Finalized' ? ('complete' as const) : ('pending' as const) },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Dispatch & Yard Management</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            6-stage dispatch pipeline with camera video load verification, GST E-Way Bill portal auto-gen & ANPR seal gate-out
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          + Create Outbound Dispatch Manifest
        </button>
      </div>

      {/* Process Flow */}
      <div className="card" style={{ padding: '16px 24px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>
          Outbound Dispatch Pipeline
        </div>
        <ProcessFlow stages={stages} />
      </div>

      {/* Dispatches Register Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Dispatch Code</th>
              <th>Date & Time</th>
              <th>Client Company</th>
              <th>Transport & Truck</th>
              <th>Driver Info</th>
              <th>Orders & Qty</th>
              <th>E-Way Bill #</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteDispatches.map((d) => (
              <tr key={d.id}>
                <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{d.dispatchCode}</td>
                <td>{d.date}</td>
                <td>{d.clientName}</td>
                <td>
                  <div style={{ fontWeight: 700 }}>{d.truckPlate}</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>{d.transportCompany}</div>
                </td>
                <td>
                  <div>{d.driverName}</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>{d.driverLicense}</div>
                </td>
                <td style={{ fontWeight: 700 }}>{d.orderCount} Orders ({d.totalQty} units)</td>
                <td>
                  {d.ewayBillNumber ? (
                    <Badge variant="green">{d.ewayBillNumber}</Badge>
                  ) : (
                    <Badge variant="amber">Pending E-Way</Badge>
                  )}
                </td>
                <td>
                  <Badge variant={d.status === 'Finalized' ? 'green' : 'blue'}>
                    {d.status}
                  </Badge>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {!d.ewayBillNumber && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => generateEwayBill(d.id)}
                      >
                        Gen E-Way
                      </button>
                    )}
                    {d.status !== 'Finalized' && (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => gateOutDispatch(d.id)}
                      >
                        Gate Out
                      </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => setSelectedDispatchId(d.id)}>
                      Inspect
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Inspect Dispatch Modal */}
      {activeDispatch && (
        <Modal isOpen={!!selectedDispatchId} onClose={() => setSelectedDispatchId(null)} title={`Dispatch Details: ${activeDispatch.dispatchCode}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '12px', borderRadius: '8px', fontSize: '13px' }}>
              <div><strong>Client:</strong> {activeDispatch.clientName}</div>
              <div><strong>Truck Plate:</strong> {activeDispatch.truckPlate}</div>
              <div><strong>Driver:</strong> {activeDispatch.driverName}</div>
              <div><strong>License:</strong> {activeDispatch.driverLicense}</div>
              <div><strong>Video Load Status:</strong> {activeDispatch.videoVerified ? 'Verified ✓' : 'Pending'}</div>
              <div><strong>Seal Match:</strong> {activeDispatch.sealConfirmed ? 'Confirmed ✓' : 'Pending'}</div>
            </div>

            <div style={{ padding: '12px', background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '8px', fontSize: '12px', color: '#047857' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={16} /> GST E-Way Bill Auto-Generation Readiness
              </div>
              <div>Total Consignment Value &gt; ₹50,000 threshold requirement satisfied.</div>
            </div>
          </div>
        </Modal>
      )}

      {/* Create Outbound Dispatch Manifest Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Create Outbound Dispatch Manifest">
        <form onSubmit={handleCreateDispatch} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Client Company</label>
              <select value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Dock Door</label>
              <select value={dock} onChange={(e) => setDock(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                <option value="Dock 03 (Outbound)">Dock 03 (Outbound)</option>
                <option value="Dock 04 (Outbound)">Dock 04 (Outbound)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Transport Partner</label>
              <select value={selectedTransport} onChange={(e) => setSelectedTransport(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                {transports.map((t) => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Truck License Plate</label>
              <input type="text" value={truckPlate} onChange={(e) => setTruckPlate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Driver Name</label>
              <select value={selectedDriver} onChange={(e) => setSelectedDriver(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                {drivers.map((d) => (
                  <option key={d.id} value={d.name}>{d.name} ({d.license})</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Order Count</label>
              <input type="number" value={orderCount} onChange={(e) => setOrderCount(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Total Consignment Qty (Units)</label>
              <input type="number" value={totalQty} onChange={(e) => setTotalQty(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create Dispatch Manifest</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
