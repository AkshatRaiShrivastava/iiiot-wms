import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Boxes, Search, History, Thermometer, GitFork, Merge } from 'lucide-react';

export const StorageFuaView: React.FC = () => {
  const { currentSite, fuas, toggleFuaQcHold, splitLot, mergeLots } = useWms();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedFuaCode, setSelectedFuaCode] = useState<string | null>(null);

  // Lot Split / Merge Modal State
  const [isSplitLotModalOpen, setIsSplitLotModalOpen] = useState(false);
  const [isMergeLotModalOpen, setIsMergeLotModalOpen] = useState(false);
  const [splitTargetFuaId, setSplitTargetFuaId] = useState<string | null>(null);
  const [newLotCode, setNewLotCode] = useState('');
  const [splitQty, setSplitQty] = useState(5);

  const [selectedMergeFuaIds, setSelectedMergeFuaIds] = useState<string[]>([]);
  const [mergedLotCode, setMergedLotCode] = useState('');

  const siteFuas = fuas.filter((f) => {
    if (f.site !== currentSite) return false;
    if (statusFilter !== 'All' && f.status !== statusFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        f.code.toLowerCase().includes(term) ||
        f.skuCode.toLowerCase().includes(term) ||
        f.skuDescription.toLowerCase().includes(term) ||
        f.lot.toLowerCase().includes(term) ||
        f.clientName.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const selectedFua = fuas.find((f) => f.code === selectedFuaCode);
  const splitTargetFua = fuas.find((f) => f.id === splitTargetFuaId);

  const openSplitLotModal = (fuaId: string) => {
    setSplitTargetFuaId(fuaId);
    const target = fuas.find((f) => f.id === fuaId);
    setNewLotCode(target ? `${target.lot}-CHILD` : 'LOT-CHILD');
    setSplitQty(target ? Math.floor(target.qty / 2) : 5);
    setIsSplitLotModalOpen(true);
  };

  const handleConfirmSplitLot = () => {
    if (!splitTargetFuaId || !newLotCode || splitQty <= 0) return;
    splitLot(splitTargetFuaId, newLotCode, splitQty);
    setIsSplitLotModalOpen(false);
  };

  const openMergeLotModal = () => {
    setSelectedMergeFuaIds([]);
    setMergedLotCode(`LOT-VAT-MERGE-${Math.floor(1000 + Math.random() * 9000)}`);
    setIsMergeLotModalOpen(true);
  };

  const toggleMergeSelect = (id: string) => {
    setSelectedMergeFuaIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleConfirmMergeLots = () => {
    if (selectedMergeFuaIds.length < 2 || !mergedLotCode) return;
    mergeLots(selectedMergeFuaIds, mergedLotCode);
    setIsMergeLotModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Storage Units Master Registry (FUA) & Lot Genealogy</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Atomic Formed/Fixed Unit of Article tracking with live chamber temperature, lot lineage, QC Holds & Lot Split/Merge
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openMergeLotModal} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Merge size={16} /> Merge Lots in Silo/Vat
          </button>
          <div className="card" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Boxes size={16} color="var(--brand-red)" />
            <span style={{ fontSize: '13px', fontWeight: 700 }}>Total FUAs: {siteFuas.length}</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '6px', background: '#FFFFFF', padding: '4px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
          {(['All', 'Available', 'Reserved', 'QC Hold'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: statusFilter === st ? 'var(--brand-red)' : 'transparent',
                color: statusFilter === st ? '#FFFFFF' : '#64748B',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: '320px' }}>
          <input
            type="text"
            placeholder="Search FUA Code, SKU, Lot, Client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 36px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
          />
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
        </div>
      </div>

      {/* FUA Registry Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>FUA Code</th>
              <th>Client Company</th>
              <th>SKU Details</th>
              <th>Lot / Batch</th>
              <th>Expiry Date</th>
              <th>Qty / UoM</th>
              <th>Location Bin</th>
              <th>Live Temp</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteFuas.map((f) => {
              const isQcHold = f.status === 'QC Hold';
              return (
                <tr key={f.id} style={{ backgroundColor: isQcHold ? '#FEF2F2' : 'transparent' }}>
                  <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>
                    {f.code}
                    {f.parentLpn && <div style={{ fontSize: '10px', color: '#64748B' }}>Parent: {f.parentLpn}</div>}
                  </td>
                  <td>{f.clientName}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{f.skuCode}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{f.skuDescription}</div>
                  </td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                    {f.lot}
                    {f.parentLot && <div style={{ fontSize: '10px', color: '#3B82F6' }}>Parent Lot: {f.parentLot}</div>}
                  </td>
                  <td style={{ color: '#0F172A', fontWeight: 600 }}>{f.expiry}</td>
                  <td style={{ fontWeight: 700 }}>{f.qty} {f.uom}</td>
                  <td>
                    <div style={{ fontWeight: 700, color: isQcHold ? '#B91C1C' : '#0F172A' }}>
                      {f.binLocation}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: f.tempReading < 0 ? '#3B82F6' : '#047857' }}>
                      <Thermometer size={14} /> {f.tempReading}°C
                    </div>
                  </td>
                  <td>
                    <Badge variant={f.status === 'Available' ? 'green' : f.status === 'QC Hold' ? 'red' : 'amber'}>
                      {f.status}
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setSelectedFuaCode(f.code)}>
                        Lineage
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => openSplitLotModal(f.id)} style={{ color: '#D97706' }}>
                        <GitFork size={13} /> Split Lot
                      </button>
                      <button
                        className={`btn btn-sm ${isQcHold ? 'btn-primary' : 'btn-danger'}`}
                        onClick={() => toggleFuaQcHold(f.id)}
                      >
                        {isQcHold ? 'Release QC' : 'Hold QC'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* FUA Lineage & Lot Genealogy Tree Modal */}
      {selectedFua && (
        <Modal isOpen={!!selectedFuaCode} onClose={() => setSelectedFuaCode(null)} title={`Lot Genealogy & Lineage Audit: ${selectedFua.code}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ backgroundColor: '#F8FAFC', padding: '12px', borderRadius: '8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
              <div><strong>Client:</strong> {selectedFua.clientName}</div>
              <div><strong>SKU:</strong> {selectedFua.skuCode}</div>
              <div><strong>Active Lot:</strong> {selectedFua.lot}</div>
              <div><strong>Parent Lot:</strong> {selectedFua.parentLot || 'N/A (Original Root)'}</div>
              <div><strong>Location:</strong> {selectedFua.binLocation}</div>
              <div><strong>Status:</strong> {selectedFua.status}</div>
            </div>

            {/* Visual Lot Genealogy Tree */}
            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <GitFork size={16} color="#3B82F6" /> Lot Genealogy Tree Hierarchy
              </h4>
              <div style={{ backgroundColor: '#0F172A', padding: '14px', borderRadius: '8px', color: '#F8FAFC', fontFamily: 'monospace', fontSize: '12px' }}>
                <div style={{ color: '#38BDF8', fontWeight: 700 }}>ROOT LOT: {selectedFua.parentLot || selectedFua.lot} (Original Inbound Batch)</div>
                <div style={{ paddingLeft: '16px', borderLeft: '2px dashed #475569', marginTop: '6px', marginLeft: '6px' }}>
                  <div style={{ color: '#4ADE80', fontWeight: 700 }}>└── CURRENT LOT: {selectedFua.lot} (Qty: {selectedFua.qty} {selectedFua.uom})</div>
                  {selectedFua.genealogy && selectedFua.genealogy.map((g) => (
                    <div key={g.id} style={{ paddingLeft: '16px', color: '#FCD34D', fontSize: '11px', marginTop: '4px' }}>
                      ├── [{g.action.toUpperCase()}] {g.notes} ({g.timestamp})
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <h4 style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <History size={16} /> Immutable Chain-of-Custody Log
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ padding: '10px', background: '#ECFDF5', borderRadius: '6px', fontSize: '12px' }}>
                <div style={{ fontWeight: 700, color: '#047857' }}>✓ Putaway Confirmed</div>
                <div>Moved to {selectedFua.binLocation} by Operator Ramesh K. at {selectedFua.createdAt}</div>
              </div>
              <div style={{ padding: '10px', background: '#F1F5F9', borderRadius: '6px', fontSize: '12px' }}>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>✓ GRN Inbound Intake</div>
                <div>Received at Dock 01 (Frozen) via Gate ANPR check</div>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Split Lot Modal */}
      {splitTargetFua && (
        <Modal isOpen={isSplitLotModalOpen} onClose={() => setIsSplitLotModalOpen(false)} title={`Split Lot — ${splitTargetFua.lot}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: '#FEF3C7', border: '1px solid #FCD34D', color: '#92400E', fontSize: '12px', fontWeight: 600 }}>
              Splitting inherits all parent lot attributes (expiry, client, temp requirement) and generates a child lot record.
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Parent Lot Code</label>
              <input type="text" value={splitTargetFua.lot} disabled style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', fontWeight: 700 }} />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>New Child Lot Code *</label>
              <input type="text" value={newLotCode} onChange={(e) => setNewLotCode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700 }} required />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Split Quantity (Total Available: {splitTargetFua.qty}) *</label>
              <input type="number" value={splitQty} onChange={(e) => setSplitQty(Number(e.target.value))} max={splitTargetFua.qty - 1} min={1} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700 }} required />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
              <button className="btn btn-secondary" onClick={() => setIsSplitLotModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ backgroundColor: '#D97706' }} onClick={handleConfirmSplitLot}>
                Confirm Lot Split
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Merge Lots Modal */}
      <Modal isOpen={isMergeLotModalOpen} onClose={() => setIsMergeLotModalOpen(false)} title="Merge Lots in Storage Silo / Vat">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1D4ED8', fontSize: '12px', fontWeight: 600 }}>
            Select 2 or more lots of the same SKU to consolidate into a single parent merged lot.
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>New Consolidated Lot Code *</label>
            <input type="text" value={mergedLotCode} onChange={(e) => setMergedLotCode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 700 }} required />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>Select Lots to Merge</label>
            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #CBD5E1', borderRadius: '6px', padding: '8px' }}>
              {siteFuas.map((f) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px', borderBottom: '1px solid #F1F5F9' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={selectedMergeFuaIds.includes(f.id)} onChange={() => toggleMergeSelect(f.id)} />
                    <span style={{ fontWeight: 700 }}>{f.code}</span> ({f.skuCode} — Lot {f.lot})
                  </label>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#047857' }}>{f.qty} {f.uom}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-secondary" onClick={() => setIsMergeLotModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleConfirmMergeLots} disabled={selectedMergeFuaIds.length < 2}>
              Confirm Lot Merge
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

