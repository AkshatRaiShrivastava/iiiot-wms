import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Search, Thermometer } from 'lucide-react';

export const InventorySearchView: React.FC = () => {
  const { currentSite, fuas, clients } = useWms();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState('All');
  const [selectedZone, setSelectedZone] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const filteredFuas = fuas.filter((f) => {
    if (f.site !== currentSite) return false;
    if (selectedClient !== 'All' && f.clientId !== selectedClient) return false;
    if (selectedZone !== 'All' && !f.zone.includes(selectedZone)) return false;
    if (selectedStatus !== 'All' && f.status !== selectedStatus) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        f.skuCode.toLowerCase().includes(term) ||
        f.skuDescription.toLowerCase().includes(term) ||
        f.lot.toLowerCase().includes(term) ||
        f.binLocation.toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Inventory Search & Bin-Level Visibility</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Real-time stock lookup across zones and bins with live chamber temperatures & expiry risk highlights
        </p>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '12px', alignItems: 'center' }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search SKU Code, Description, Lot, Bin..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 36px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}
          />
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
        </div>

        <div>
          <select value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
            <option value="All">All Client Companies</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <select value={selectedZone} onChange={(e) => setSelectedZone(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
            <option value="All">All Zones / Chambers</option>
            <option value="Blast A1">Blast A1 (Freezer)</option>
            <option value="Cold A2">Cold A2 (Cold Room)</option>
            <option value="Ambient C">Ambient C</option>
          </select>
        </div>

        <div>
          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Reserved">Reserved</option>
            <option value="QC Hold">QC Hold</option>
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>SKU & Description</th>
              <th>Client Company</th>
              <th>Location (Zone - Bin)</th>
              <th>Lot / Batch</th>
              <th>Expiry Date</th>
              <th>Qty Available</th>
              <th>Live Chamber Temp</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredFuas.map((f) => {
              const isNearExpiry = new Date(f.expiry).getTime() - new Date().getTime() < 30 * 24 * 60 * 60 * 1000;
              return (
                <tr key={f.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{f.skuCode}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{f.skuDescription}</div>
                  </td>
                  <td>{f.clientName}</td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--brand-red)' }}>{f.binLocation}</div>
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{f.lot}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: isNearExpiry ? '#B91C1C' : '#0F172A' }}>
                      {f.expiry} {isNearExpiry && '⚠ Soon'}
                    </span>
                  </td>
                  <td style={{ fontWeight: 800, fontSize: '15px' }}>{f.qty} {f.uom}</td>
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
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
