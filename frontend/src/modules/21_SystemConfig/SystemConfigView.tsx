import React from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { MapPin, FileCheck, Truck } from 'lucide-react';

export const SystemConfigView: React.FC = () => {
  const { regions, receptionDocs, cargoTypes } = useWms();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>System Configuration & Regulatory Rules</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          GST State Code region registry, mandatory reception document checklists & cargo transport classifications
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
        {/* Regions */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={16} color="var(--brand-red)" /> GST Regions
          </div>
          <table className="wms-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr>
                <th>Region</th>
                <th>GST Code</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {regions.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 700 }}>{r.regionName}</td>
                  <td style={{ fontFamily: 'monospace' }}>Code {r.gstStateCode}</td>
                  <td><Badge variant="green">{r.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Reception Docs */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileCheck size={16} color="#3B82F6" /> Reception Documents
          </div>
          <table className="wms-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr>
                <th>Document Type</th>
                <th>Mandatory Rule</th>
              </tr>
            </thead>
            <tbody>
              {receptionDocs.map((rd) => (
                <tr key={rd.id}>
                  <td style={{ fontWeight: 700 }}>{rd.docType}</td>
                  <td>
                    <Badge variant={rd.mandatory === 'Yes' ? 'red' : 'amber'}>{rd.mandatory}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Cargo Types */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Truck size={16} color="#10B981" /> Cargo Transport Types
          </div>
          <table className="wms-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr>
                <th>Cargo Mode</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {cargoTypes.map((ct) => (
                <tr key={ct.id}>
                  <td style={{ fontWeight: 700 }}>{ct.name}</td>
                  <td><Badge variant="green">{ct.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
