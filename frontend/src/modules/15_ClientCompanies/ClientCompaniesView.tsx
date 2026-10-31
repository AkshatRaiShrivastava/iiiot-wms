import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import type { ClientCompany } from '../../types';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export const ClientCompaniesView: React.FC = () => {
  const { clients, addClient, updateClient, deleteClient } = useWms();

  // Create Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [gstin, setGstin] = useState('');
  const [isClient, setIsClient] = useState(true);
  const [isProvider, setIsProvider] = useState(false);

  // Edit Modal State
  const [editingClient, setEditingClient] = useState<ClientCompany | null>(null);
  const [editName, setEditName] = useState('');
  const [editGstin, setEditGstin] = useState('');
  const [editIsClient, setEditIsClient] = useState(true);
  const [editIsProvider, setEditIsProvider] = useState(false);
  const [editStatus, setEditStatus] = useState<'Active' | 'Inactive'>('Active');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addClient({
      name,
      gstin,
      isClient,
      isProvider,
      status: 'Active',
    });
    setIsAddModalOpen(false);
    setName('');
    setGstin('');
  };

  const handleOpenEdit = (client: ClientCompany) => {
    setEditingClient(client);
    setEditName(client.name);
    setEditGstin(client.gstin);
    setEditIsClient(client.isClient);
    setEditIsProvider(client.isProvider);
    setEditStatus(client.status);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;

    updateClient({
      ...editingClient,
      name: editName,
      gstin: editGstin,
      isClient: editIsClient,
      isProvider: editIsProvider,
      status: editStatus,
    });
    setEditingClient(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this company?')) {
      deleteClient(id);
      setEditingClient(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Client Companies Master Data</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Multi-tenant client company accounts & logistics providers with GSTIN verification
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
          <Plus size={16} /> Add Company
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Company ID</th>
              <th>Company Name</th>
              <th>GSTIN</th>
              <th>Role Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.id}</td>
                <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{c.name}</td>
                <td style={{ fontFamily: 'monospace' }}>{c.gstin}</td>
                <td>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {c.isClient && <Badge variant="blue">Client</Badge>}
                    {c.isProvider && <Badge variant="amber">Logistics Provider</Badge>}
                  </div>
                </td>
                <td>
                  <Badge variant={c.status === 'Active' ? 'green' : 'gray'}>{c.status}</Badge>
                </td>
                <td>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleOpenEdit(c)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Pencil size={13} /> Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add Client Company">
        <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Company Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              required
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>GSTIN Number *</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
              <input type="checkbox" checked={isClient} onChange={(e) => setIsClient(e.target.checked)} /> Client Company
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
              <input type="checkbox" checked={isProvider} onChange={(e) => setIsProvider(e.target.checked)} /> Logistics Provider
            </label>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Company
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editingClient !== null} onClose={() => setEditingClient(null)} title="Edit Client Company">
        <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Company ID</label>
            <input
              type="text"
              value={editingClient?.id || ''}
              readOnly
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#F1F5F9', fontSize: '13px' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Company Name *</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              required
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>GSTIN Number *</label>
            <input
              type="text"
              value={editGstin}
              onChange={(e) => setEditGstin(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
              <input type="checkbox" checked={editIsClient} onChange={(e) => setEditIsClient(e.target.checked)} /> Client Company
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
              <input type="checkbox" checked={editIsProvider} onChange={(e) => setEditIsProvider(e.target.checked)} /> Logistics Provider
            </label>
          </div>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Status</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as 'Active' | 'Inactive')}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
            {editingClient && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleDelete(editingClient.id)}
                style={{ color: '#EF4444', borderColor: '#FCA5A5', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <Trash2 size={15} /> Delete Company
              </button>
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEditingClient(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Update Company
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
