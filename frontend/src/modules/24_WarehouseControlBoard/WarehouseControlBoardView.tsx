import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { CheckCircle2, Clock, User } from 'lucide-react';

export const WarehouseControlBoardView: React.FC = () => {
  const { currentSite, putawayTasks, pickTasks, calendarTasks } = useWms();
  const [taskStateFilter, setTaskStateFilter] = useState<string>('All');
  const [taskCategoryFilter, setCategoryFilter] = useState<string>('All');

  const sitePutaway = putawayTasks.filter((p) => p.site === currentSite);
  const sitePicks = pickTasks.filter((p) => p.site === currentSite);
  const siteCalendar = calendarTasks.filter((c) => c.site === currentSite);

  // Combine into unified Task Control Board list
  const unifiedTasks = [
    ...sitePutaway.map((pt) => ({
      id: pt.id,
      code: `PUT-${pt.id}`,
      type: 'Putaway',
      skuOrDesc: `${pt.skuCode} (${pt.skuDescription})`,
      location: pt.actualBin || pt.directedBin,
      qty: `${pt.qty} ${pt.uom}`,
      assignedTo: pt.equipmentCode ? `Machine: ${pt.equipmentCode}` : 'Unassigned Operator',
      status: pt.status === 'Confirmed' ? 'Completed' : pt.status === 'In Progress' ? 'Dispatched' : 'Queued',
    })),
    ...sitePicks.map((pk) => ({
      id: pk.id,
      code: `PICK-${pk.taskId}`,
      type: 'Picking',
      skuOrDesc: `${pk.skuCode} (${pk.skuDescription})`,
      location: pk.fromLocation,
      qty: `${pk.qty} units`,
      assignedTo: pk.operatorName || 'Ravi Shankar',
      status: pk.status === 'Complete' ? 'Completed' : pk.status === 'In Progress' ? 'Dispatched' : 'Pending',
    })),
    ...siteCalendar.map((cl) => ({
      id: cl.id,
      code: cl.code,
      type: `Dock (${cl.taskType})`,
      skuOrDesc: `${cl.clientName} (${cl.branch})`,
      location: cl.dock,
      qty: `Slot ${cl.startTime}-${cl.endTime}`,
      assignedTo: cl.personInCharge,
      status: cl.status === 'Completed' ? 'Completed' : cl.status === 'In Progress' ? 'Dispatched' : 'Pending',
    })),
  ];

  const filteredTasks = unifiedTasks.filter((t) => {
    if (taskStateFilter !== 'All' && t.status !== taskStateFilter) return false;
    if (taskCategoryFilter !== 'All' && !t.type.includes(taskCategoryFilter)) return false;
    return true;
  });

  const pendingCount = unifiedTasks.filter((t) => t.status === 'Pending').length;
  const queuedCount = unifiedTasks.filter((t) => t.status === 'Queued').length;
  const dispatchedCount = unifiedTasks.filter((t) => t.status === 'Dispatched').length;
  const completedCount = unifiedTasks.filter((t) => t.status === 'Completed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Desktop Warehouse Control Board</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Unified real-time task control board monitoring workloads across Pending, Queued, Dispatched, Loaded, & Completed states for {currentSite}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div className="card" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px', borderLeft: '4px solid #3B82F6' }}>
            <Clock size={16} color="#3B82F6" />
            <span style={{ fontSize: '13px', fontWeight: 700 }}>Dispatched / Active: {dispatchedCount}</span>
          </div>
          <div className="card" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px', borderLeft: '4px solid #10B981' }}>
            <CheckCircle2 size={16} color="#10B981" />
            <span style={{ fontSize: '13px', fontWeight: 700 }}>Completed: {completedCount}</span>
          </div>
        </div>
      </div>

      {/* Control Board Workload Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '16px' }}>
        <div className="card" style={{ backgroundColor: '#F8FAFC', borderLeft: '4px solid #94A3B8' }}>
          <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>1. Pending Tasks</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', marginTop: '4px' }}>{pendingCount}</div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>Unallocated picking & dock slots</div>
        </div>

        <div className="card" style={{ backgroundColor: '#FEF3C7', borderLeft: '4px solid #F59E0B' }}>
          <div style={{ fontSize: '11px', color: '#B45309', fontWeight: 700, textTransform: 'uppercase' }}>2. Queued Tasks</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#B45309', marginTop: '4px' }}>{queuedCount}</div>
          <div style={{ fontSize: '11px', color: '#B45309', marginTop: '4px' }}>Waiting for operator sign-on</div>
        </div>

        <div className="card" style={{ backgroundColor: '#EFF6FF', borderLeft: '4px solid #3B82F6' }}>
          <div style={{ fontSize: '11px', color: '#1D4ED8', fontWeight: 700, textTransform: 'uppercase' }}>3. Dispatched / Loaded</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#1D4ED8', marginTop: '4px' }}>{dispatchedCount}</div>
          <div style={{ fontSize: '11px', color: '#1D4ED8', marginTop: '4px' }}>Active on mobile Telnet terminals</div>
        </div>

        <div className="card" style={{ backgroundColor: '#ECFDF5', borderLeft: '4px solid #10B981' }}>
          <div style={{ fontSize: '11px', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>4. Completed Tasks</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#047857', marginTop: '4px' }}>{completedCount}</div>
          <div style={{ fontSize: '11px', color: '#047857', marginTop: '4px' }}>Verified & balance incremented</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '6px', backgroundColor: '#FFFFFF', padding: '4px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
          {(['All', 'Pending', 'Queued', 'Dispatched', 'Completed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setTaskStateFilter(st)}
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: taskStateFilter === st ? 'var(--brand-navy)' : 'transparent',
                color: taskStateFilter === st ? '#FFFFFF' : '#64748B',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>Task Category:</span>
          <select
            value={taskCategoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: 600 }}
          >
            <option value="All">All Categories</option>
            <option value="Putaway">Putaway</option>
            <option value="Picking">Picking</option>
            <option value="Dock">Dock Appointments</option>
          </select>
        </div>
      </div>

      {/* Control Board Master Task Grid */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Task Code</th>
              <th>Category</th>
              <th>SKU / Details</th>
              <th>Location Bin / Dock</th>
              <th>Quantity / Window</th>
              <th>Assigned Resource / Equipment</th>
              <th>Execution State</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                  No tasks matching selected filter parameters.
                </td>
              </tr>
            ) : (
              filteredTasks.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{t.code}</td>
                  <td>
                    <Badge variant={t.type.includes('Putaway') ? 'blue' : t.type.includes('Picking') ? 'amber' : 'red'}>
                      {t.type}
                    </Badge>
                  </td>
                  <td style={{ fontWeight: 600 }}>{t.skuOrDesc}</td>
                  <td style={{ fontWeight: 700, color: 'var(--brand-red)' }}>{t.location}</td>
                  <td style={{ fontWeight: 700 }}>{t.qty}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600 }}>
                      <User size={13} color="#64748B" /> {t.assignedTo}
                    </div>
                  </td>
                  <td>
                    <Badge variant={t.status === 'Completed' ? 'green' : t.status === 'Dispatched' ? 'blue' : t.status === 'Queued' ? 'amber' : 'gray'}>
                      {t.status}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
