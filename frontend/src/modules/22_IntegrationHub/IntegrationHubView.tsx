import React from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Cpu, Building2 } from 'lucide-react';

export const IntegrationHubView: React.FC = () => {
  const { integrations } = useWms();

  const iiotList = integrations.filter((i) => i.category === 'IIOT Product Suite');
  const enterpriseList = integrations.filter((i) => i.category === 'Enterprise & Regulatory');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Integration Hub & Platform Adapters</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Bi-directional connectors to IIoT sensor platform, Video Analytics, MES, ERP, GST E-Way Bill & FSSAI portals
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* IIOT Product Suite */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={18} color="var(--brand-red)" /> IIoT Product Suite Connectors
          </div>
          <table className="wms-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr>
                <th>System</th>
                <th>Direction</th>
                <th>Protocol</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {iiotList.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{i.systemName}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{i.description}</div>
                  </td>
                  <td><Badge variant="blue">{i.direction}</Badge></td>
                  <td style={{ fontFamily: 'monospace' }}>{i.protocol}</td>
                  <td>
                    <Badge variant={i.status === 'Connected' ? 'green' : 'amber'}>{i.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Enterprise & Regulatory */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={18} color="#3B82F6" /> Enterprise & Regulatory Portals
          </div>
          <table className="wms-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr>
                <th>System</th>
                <th>Direction</th>
                <th>Protocol</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enterpriseList.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{i.systemName}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{i.description}</div>
                  </td>
                  <td><Badge variant="blue">{i.direction}</Badge></td>
                  <td style={{ fontFamily: 'monospace' }}>{i.protocol}</td>
                  <td>
                    <Badge variant={i.status === 'Connected' ? 'green' : i.status === 'Planned' ? 'gray' : 'amber'}>
                      {i.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
