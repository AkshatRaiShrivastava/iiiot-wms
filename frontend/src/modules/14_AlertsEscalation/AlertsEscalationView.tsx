import React from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Clock } from 'lucide-react';

export const AlertsEscalationView: React.FC = () => {
  const { currentSite, alerts, acknowledgeAlert, resolveAlert } = useWms();

  const siteAlerts = alerts.filter((a) => a.site === currentSite);

  const p1Count = siteAlerts.filter((a) => a.priority === 'P1' && a.status !== 'Resolved').length;
  const p2Count = siteAlerts.filter((a) => a.priority === 'P2' && a.status !== 'Resolved').length;
  const p3Count = siteAlerts.filter((a) => a.priority === 'P3' && a.status !== 'Resolved').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Alert Center & SLA Escalation Matrix</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          SLA-bound priority queue governance — unacknowledged alerts re-escalate automatically up the RBAC hierarchy
        </p>
      </div>

      {/* Priority Tiers Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        <div className="card" style={{ borderLeft: '4px solid #EF4444' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#EF4444' }}>P1 CRITICAL</div>
          <div style={{ fontSize: '24px', fontWeight: 800 }}>{p1Count} Active</div>
          <div style={{ fontSize: '11px', color: '#64748B' }}>30 Min SLA | Warehouse Manager</div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #F59E0B' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#F59E0B' }}>P2 HIGH</div>
          <div style={{ fontSize: '24px', fontWeight: 800 }}>{p2Count} Active</div>
          <div style={{ fontSize: '11px', color: '#64748B' }}>60 Min SLA | Supervisor / Safety</div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #3B82F6' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#3B82F6' }}>P3 MEDIUM</div>
          <div style={{ fontSize: '24px', fontWeight: 800 }}>{p3Count} Active</div>
          <div style={{ fontSize: '11px', color: '#64748B' }}>120 Min SLA | Operations</div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #64748B' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B' }}>P4 LOW</div>
          <div style={{ fontSize: '24px', fontWeight: 800 }}>0 Active</div>
          <div style={{ fontSize: '11px', color: '#64748B' }}>240 Min SLA | Admin</div>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Priority</th>
              <th>Alert Type</th>
              <th>Description & Location</th>
              <th>Raised At</th>
              <th>Assigned Role</th>
              <th>SLA Timer</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteAlerts.map((a) => (
              <tr key={a.id}>
                <td>
                  <Badge variant={a.priority === 'P1' ? 'red' : a.priority === 'P2' ? 'amber' : 'blue'}>
                    {a.priority}
                  </Badge>
                </td>
                <td style={{ fontWeight: 700 }}>{a.type}</td>
                <td>
                  <div style={{ fontWeight: 600, color: '#0F172A' }}>{a.description}</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>{a.location}</div>
                </td>
                <td>{a.raisedAt}</td>
                <td>
                  <Badge variant="gray">{a.assignedRole}</Badge>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: a.status === 'Open' ? '#EF4444' : '#047857', fontWeight: 700 }}>
                    <Clock size={14} />
                    {a.status === 'Open' ? `${a.slaMinutes}m countdown` : 'Actioned'}
                  </div>
                </td>
                <td>
                  <Badge variant={a.status === 'Resolved' ? 'green' : a.status === 'In Progress' ? 'amber' : 'red'}>
                    {a.status}
                  </Badge>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {a.status === 'Open' && (
                      <button className="btn btn-primary btn-sm" onClick={() => acknowledgeAlert(a.id)}>
                        Acknowledge
                      </button>
                    )}
                    {a.status !== 'Resolved' && (
                      <button className="btn btn-secondary btn-sm" onClick={() => resolveAlert(a.id)}>
                        Resolve
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
