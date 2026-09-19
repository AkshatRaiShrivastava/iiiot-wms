import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { ProcessFlow } from '../../components/common/ProcessFlow';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Search } from 'lucide-react';

export const InboundGrnView: React.FC = () => {
  const { currentSite, grns, confirmGrn, setActiveModuleId } = useWms();
  const [filter, setFilter] = useState<'All' | 'Pending QC' | 'Quarantined'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrnId, setSelectedGrnId] = useState<string | null>(null);

  const siteGrns = grns.filter((g) => {
    if (g.site !== currentSite) return false;
    if (filter === 'Pending QC' && g.qcStatus !== 'Pending QC') return false;
    if (filter === 'Quarantined' && g.overallStatus !== 'Quarantined') return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        g.grnNumber.toLowerCase().includes(term) ||
        g.supplierName.toLowerCase().includes(term) ||
        g.truckPlate.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const activeGrn = grns.find((g) => g.id === selectedGrnId);

  const stages = [
    { label: 'ASN Intake', status: 'complete' as const },
    { label: 'Gate Check (ANPR)', status: 'complete' as const },
    { label: 'Unloading (Vision)', status: 'complete' as const },
    { label: 'QC Gate', status: activeGrn?.qcStatus === 'Passed' ? ('complete' as const) : ('active' as const) },
    { label: 'GRN Confirm', status: activeGrn?.overallStatus === 'Putaway Done' ? ('complete' as const) : ('pending' as const) },
    { label: 'Directed Putaway', status: activeGrn?.overallStatus === 'Putaway Done' ? ('complete' as const) : ('pending' as const) },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Inbound Receiving & GRN Register</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            6-stage vision-verified receiving pipeline with mandatory document gating & automatic QC quarantine routing
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveModuleId(4)}>
          + Create New GRN
        </button>
      </div>

      {/* 6-Stage Process Flow Diagram */}
      <div className="card" style={{ padding: '16px 24px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>
          Standard Inbound Execution Pipeline
        </div>
        <ProcessFlow stages={stages} />
      </div>

      {/* Filter Tabs & Search */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', background: '#FFFFFF', padding: '4px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
          {(['All', 'Pending QC', 'Quarantined'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              style={{
                padding: '6px 16px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: filter === tab ? 'var(--brand-red)' : 'transparent',
                color: filter === tab ? '#FFFFFF' : '#64748B',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: '300px' }}>
          <input
            type="text"
            placeholder="Search GRN #, Truck Plate, Supplier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 36px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
          />
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
        </div>
      </div>

      {/* GRN Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>GRN #</th>
              <th>Date & Time</th>
              <th>Supplier / Client</th>
              <th>Transport & Truck</th>
              <th>Expected vs Recv Qty</th>
              <th>QC Status</th>
              <th>Docs Checklist</th>
              <th>Overall Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteGrns.map((g) => {
              const isMismatch = g.expectedQty !== g.receivedQty;
              return (
                <tr key={g.id}>
                  <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{g.grnNumber}</td>
                  <td>{g.date}</td>
                  <td>{g.supplierName}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{g.truckPlate}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{g.transportCompany}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: isMismatch ? '#B91C1C' : '#0F172A' }}>
                      {g.receivedQty} / {g.expectedQty} units
                    </div>
                    {isMismatch && <div style={{ fontSize: '11px', color: '#EF4444', fontWeight: 600 }}>⚠ Mismatch ({g.receivedQty - g.expectedQty})</div>}
                  </td>
                  <td>
                    <Badge variant={g.qcStatus === 'Passed' ? 'green' : g.qcStatus === 'Failed' ? 'red' : 'amber'}>
                      {g.qcStatus}
                    </Badge>
                  </td>
                  <td>
                    <Badge variant={g.docStatus === 'Complete' ? 'green' : 'amber'}>
                      {g.docStatus}
                    </Badge>
                  </td>
                  <td>
                    <Badge variant={g.overallStatus === 'Putaway Done' ? 'green' : g.overallStatus === 'Quarantined' ? 'red' : 'amber'}>
                      {g.overallStatus}
                    </Badge>
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => setSelectedGrnId(g.id)}>
                      Inspect
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Inspect GRN Drawer / Modal */}
      {activeGrn && (
        <Modal isOpen={!!selectedGrnId} onClose={() => setSelectedGrnId(null)} title={`Inspect GRN Details: ${activeGrn.grnNumber}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
              <div><strong>Supplier:</strong> {activeGrn.supplierName}</div>
              <div><strong>Truck Plate:</strong> {activeGrn.truckPlate}</div>
              <div><strong>Dock:</strong> {activeGrn.dock}</div>
              <div><strong>Cargo Type:</strong> {activeGrn.cargoType}</div>
            </div>

            {/* Line Items */}
            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px' }}>Received SKUs (Camera Verified)</h4>
              <table className="wms-table" style={{ fontSize: '12px' }}>
                <thead>
                  <tr>
                    <th>SKU Code</th>
                    <th>Expected</th>
                    <th>Received</th>
                    <th>Lot / Expiry</th>
                    <th>Vision Match</th>
                  </tr>
                </thead>
                <tbody>
                  {activeGrn.lineItems.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 700 }}>{item.skuCode}</td>
                      <td>{item.expectedQty}</td>
                      <td style={{ fontWeight: 700, color: item.receivedQty !== item.expectedQty ? '#B91C1C' : 'inherit' }}>{item.receivedQty}</td>
                      <td>{item.lot} (Exp: {item.expiry})</td>
                      <td>
                        <Badge variant={item.visionStatus === 'Matched' ? 'green' : 'amber'}>
                          {item.visionStatus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mandatory Documents Checklist */}
            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px' }}>Required Reception Documents</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {activeGrn.requiredDocs.map((doc, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#F1F5F9', borderRadius: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 500 }}>{doc.name}</span>
                    <Badge variant={doc.received ? 'green' : 'red'}>
                      {doc.received ? 'Received ✓' : 'Missing ⚠'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedGrnId(null)}>Close</button>
              {activeGrn.overallStatus !== 'Putaway Done' && activeGrn.overallStatus !== 'Quarantined' && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    confirmGrn(activeGrn.id);
                    setSelectedGrnId(null);
                  }}
                >
                  Confirm GRN & Trigger Putaway
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
