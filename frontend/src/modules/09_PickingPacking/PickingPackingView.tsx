import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { MobilePickApp } from '../../components/mobile/MobilePickApp';
import { MobilePackStation } from '../../components/mobile/MobilePackStation';
import { PackageCheck, Smartphone } from 'lucide-react';

export const PickingPackingView: React.FC = () => {
  const { currentSite, pickTasks, confirmPickTask } = useWms();
  const [activeSubTab, setActiveSubTab] = useState<'PickTasks' | 'MobilePick' | 'PackStation'>('PickTasks');
  const [filter, setFilter] = useState<'All' | 'Short-Picks' | 'Exceptions'>('All');

  const sitePickTasks = pickTasks.filter((pt) => {
    if (pt.site !== currentSite) return false;
    if (filter === 'Short-Picks' && pt.visionStatus !== 'Short') return false;
    if (filter === 'Exceptions' && pt.status !== 'Exception') return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Sub-Tab Navigation Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Picking & Vision-Guided Packing</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Vision-verified pick execution & dual IoT weight scale packing validation
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', background: '#FFFFFF', padding: '4px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
          <button
            onClick={() => setActiveSubTab('PickTasks')}
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeSubTab === 'PickTasks' ? 'var(--brand-red)' : 'transparent',
              color: activeSubTab === 'PickTasks' ? '#FFFFFF' : '#64748B',
            }}
          >
            Active Pick Register
          </button>
          <button
            onClick={() => setActiveSubTab('MobilePick')}
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: activeSubTab === 'MobilePick' ? 'var(--brand-red)' : 'transparent',
              color: activeSubTab === 'MobilePick' ? '#FFFFFF' : '#64748B',
            }}
          >
            <Smartphone size={14} /> Mobile Pick Scanner
          </button>
          <button
            onClick={() => setActiveSubTab('PackStation')}
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: activeSubTab === 'PackStation' ? 'var(--brand-red)' : 'transparent',
              color: activeSubTab === 'PackStation' ? '#FFFFFF' : '#64748B',
            }}
          >
            <PackageCheck size={14} /> Pack Station Console
          </button>
        </div>
      </div>

      {activeSubTab === 'MobilePick' ? (
        <MobilePickApp />
      ) : activeSubTab === 'PackStation' ? (
        <MobilePackStation />
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['All', 'Short-Picks', 'Exceptions'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: '4px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: filter === f ? 'var(--brand-navy)' : '#F1F5F9',
                    color: filter === f ? '#FFFFFF' : '#64748B',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <table className="wms-table">
            <thead>
              <tr>
                <th>Task ID</th>
                <th>Wave Code</th>
                <th>SKU Code & Description</th>
                <th>Pick Qty</th>
                <th>From Location</th>
                <th>Operator</th>
                <th>Vision Status</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sitePickTasks.map((pt) => (
                <tr key={pt.id}>
                  <td style={{ fontWeight: 700 }}>{pt.taskId}</td>
                  <td>{pt.waveId}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{pt.skuCode}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{pt.skuDescription}</div>
                  </td>
                  <td style={{ fontWeight: 800 }}>{pt.qty} units</td>
                  <td style={{ fontWeight: 700, color: 'var(--brand-red)' }}>{pt.fromLocation}</td>
                  <td>{pt.operatorName}</td>
                  <td>
                    <Badge variant={pt.visionStatus === 'Matched' ? 'green' : pt.visionStatus === 'Short' ? 'red' : 'amber'}>
                      {pt.visionStatus}
                    </Badge>
                  </td>
                  <td>
                    <Badge variant={pt.status === 'Complete' ? 'green' : pt.status === 'In Progress' ? 'blue' : 'gray'}>
                      {pt.status}
                    </Badge>
                  </td>
                  <td>
                    {pt.status !== 'Complete' ? (
                      <button className="btn btn-primary btn-sm" onClick={() => confirmPickTask(pt.id)}>
                        Confirm Pick
                      </button>
                    ) : (
                      <Badge variant="green">Complete ✓</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
