import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Plus, Thermometer, Edit, Trash2 } from 'lucide-react';
import type { SkuItem } from '../../types';

export const SkuMasterView: React.FC = () => {
  const { skus, clients, addSku, updateSku, deleteSku } = useWms();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSku, setEditingSku] = useState<SkuItem | null>(null);

  // Form State
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [clientId, setClientId] = useState('cli-01');
  const [presentation, setPresentation] = useState('Box of 12');
  const [uom, setUom] = useState('Boxes');
  const [fefoEnabled, setFefoEnabled] = useState(true);

  const openAddModal = () => {
    setEditingSku(null);
    setCode('');
    setDescription('');
    setClientId(clients[0]?.id || 'cli-01');
    setPresentation('Box of 12');
    setUom('Boxes');
    setFefoEnabled(true);
    setIsModalOpen(true);
  };

  const openEditModal = (sku: SkuItem) => {
    setEditingSku(sku);
    setCode(sku.code);
    setDescription(sku.description);
    setClientId(sku.clientId);
    setPresentation(sku.presentation);
    setUom(sku.uom);
    setFefoEnabled(sku.fefoEnabled);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const clientObj = clients.find((c) => c.id === clientId);
    const skuData = {
      code,
      description,
      clientId,
      clientName: clientObj ? clientObj.name : 'Unknown',
      presentation,
      uom,
      fefoEnabled,
      tempRequirement: (fefoEnabled ? 'Freezer (-18°C)' : 'Ambient (15-25°C)') as SkuItem['tempRequirement'],
      status: 'Active' as const,
    };

    if (editingSku) {
      updateSku({ ...skuData, id: editingSku.id });
    } else {
      addSku(skuData);
    }
    setIsModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Products & SKU Master Registry</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Single source of truth for FEFO expiry rules, temperature requirements & packaging presentation
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Add New SKU
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>SKU Code</th>
              <th>Description</th>
              <th>Client Company</th>
              <th>Presentation</th>
              <th>UoM</th>
              <th>FEFO Enabled</th>
              <th>Temp Requirement</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {skus.map((s) => (
              <tr key={s.id}>
                <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{s.code}</td>
                <td>{s.description}</td>
                <td>{s.clientName}</td>
                <td>{s.presentation}</td>
                <td>{s.uom}</td>
                <td>
                  <Badge variant={s.fefoEnabled ? 'red' : 'blue'}>
                    {s.fefoEnabled ? 'FEFO Active ✓' : 'Velocity Standard'}
                  </Badge>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                    <Thermometer size={14} color="var(--brand-red)" />
                    {s.tempRequirement}
                  </div>
                </td>
                <td>
                  <Badge variant="green">{s.status}</Badge>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(s)}>
                      <Edit size={14} /> Edit
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => deleteSku(s.id)} style={{ color: '#EF4444' }}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingSku ? `Edit SKU: ${editingSku.code}` : "Create New SKU"}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>SKU Code *</label>
            <input type="text" value={code} onChange={(e) => setCode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Description *</label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Client Company *</label>
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Presentation</label>
              <input type="text" value={presentation} onChange={(e) => setPresentation(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Unit of Measure (UoM)</label>
              <input type="text" value={uom} onChange={(e) => setUom(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input type="checkbox" checked={fefoEnabled} onChange={(e) => setFefoEnabled(e.target.checked)} />
            <label style={{ fontSize: '13px', fontWeight: 600 }}>Enable FEFO (First-Expiry-First-Out) Allocation Engine</label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingSku ? 'Update SKU' : 'Save SKU'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
