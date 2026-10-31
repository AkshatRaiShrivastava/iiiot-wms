import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import type { CalendarTask } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Plus, Clock, MapPin, AlertCircle, Info, Trash2, CheckCircle2, PlayCircle } from 'lucide-react';

export const CalendarDockView: React.FC = () => {
  const { currentSite, calendarTasks, clients, addCalendarTask, updateCalendarTask, deleteCalendarTask } = useWms();

  // Modal States
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<CalendarTask | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  const [taskType, setTaskType] = useState<CalendarTask['taskType']>('Inbound Receipt');
  const [date, setDate] = useState('2026-08-03');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('16:00');
  const [dock, setDock] = useState('Dock 01 (Frozen)');
  const [clientId, setClientId] = useState('cli-01');
  const [branch, setBranch] = useState('Bhiwandi Main Hub');
  const [personInCharge, setPersonInCharge] = useState('Vikram Singh');
  const [notes, setNotes] = useState('');

  const siteTasks = calendarTasks.filter((t) => t.site === currentSite);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Business Rule Check: Overlapping task window on same date and dock
    const hasOverlap = siteTasks.some((t) => {
      if (t.date === date && t.dock === dock && t.status !== 'Completed' && t.status !== 'Cancelled') {
        const existingStart = parseInt(t.startTime.replace(':', ''), 10);
        const existingEnd = parseInt(t.endTime.replace(':', ''), 10);
        const newStart = parseInt(startTime.replace(':', ''), 10);
        const newEnd = parseInt(endTime.replace(':', ''), 10);

        return newStart < existingEnd && newEnd > existingStart;
      }
      return false;
    });

    if (hasOverlap) {
      setErrorMessage(`Conflict Error: Dock '${dock}' is already booked during ${startTime} - ${endTime} on ${date}!`);
      return;
    }

    const selectedClient = clients.find((c) => c.id === clientId);

    addCalendarTask({
      taskType,
      date,
      startTime,
      endTime,
      dock,
      receptionistName: 'Pooja Verma',
      personInCharge,
      clientId,
      clientName: selectedClient ? selectedClient.name : 'Annapurna Frozen Foods',
      branch,
      notes: notes || 'Standard dock appointment',
      site: currentSite,
    });

    setIsBookModalOpen(false);
    setNotes('');
  };

  const [statusSuccessMessage, setStatusSuccessMessage] = useState<string | null>(null);

  const handleStatusChange = async (task: CalendarTask, newStatus: CalendarTask['status']) => {
    const updated = { ...task, status: newStatus };
    await updateCalendarTask(updated);
    if (selectedTask?.id === task.id) {
      setSelectedTask(updated);
    }
    setStatusSuccessMessage(`Status updated to '${newStatus}' successfully!`);
    setTimeout(() => setStatusSuccessMessage(null), 3000);
  };

  const handleDeleteTask = (taskId: string) => {
    if (window.confirm('Are you sure you want to cancel and remove this dock appointment?')) {
      deleteCalendarTask(taskId);
      setSelectedTask(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Dock & Appointment Schedule</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Manage dock slots, prevent overlapping bookings, and coordinate inbound/outbound windows for {currentSite}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsBookModalOpen(true)}>
          <Plus size={16} /> Book Dock Task
        </button>
      </div>

      {/* Calendar Task Register Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Task Code</th>
              <th>Task Type</th>
              <th>Date & Slot Time</th>
              <th>Dock / Platform</th>
              <th>Client & Branch</th>
              <th>Person In-Charge</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteTasks.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                  No dock tasks scheduled for {currentSite}. Click 'Book Dock Task' to schedule one.
                </td>
              </tr>
            ) : (
              siteTasks.map((task) => (
                <tr key={task.id}>
                  <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{task.code}</td>
                  <td>
                    <Badge
                      variant={
                        task.taskType === 'Inbound Receipt'
                          ? 'blue'
                          : task.taskType === 'Dispatch'
                          ? 'amber'
                          : task.taskType === 'Cold Chain Audit'
                          ? 'red'
                          : 'gray'
                      }
                    >
                      {task.taskType}
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                      <Clock size={14} color="#64748B" />
                      <span>{task.date} ({task.startTime} - {task.endTime})</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                      <MapPin size={14} color="var(--brand-red)" />
                      {task.dock}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{task.clientName}</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{task.branch}</div>
                  </td>
                  <td>{task.personInCharge}</td>
                  <td>
                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value as CalendarTask['status'])}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 700,
                        border: '1px solid #CBD5E1',
                        backgroundColor:
                          task.status === 'Completed'
                            ? '#ECFDF5'
                            : task.status === 'In Progress'
                            ? '#EFF6FF'
                            : task.status === 'Scheduled'
                            ? '#FEF3C7'
                            : '#F1F5F9',
                        color:
                          task.status === 'Completed'
                            ? '#047857'
                            : task.status === 'In Progress'
                            ? '#1D4ED8'
                            : task.status === 'Scheduled'
                            ? '#B45309'
                            : '#475569',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedTask(task)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Info size={13} /> Details
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Task Details Modal */}
      {selectedTask && (
        <Modal isOpen={selectedTask !== null} onClose={() => { setSelectedTask(null); setStatusSuccessMessage(null); }} title={`Dock Task Details — ${selectedTask.code}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {statusSuccessMessage && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#047857', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={16} /> {statusSuccessMessage}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Task Type</span>
                <span style={{ fontSize: '14px', fontWeight: 700 }}>{selectedTask.taskType}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Dock / Platform</span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--brand-red)' }}>{selectedTask.dock}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Date & Slot Window</span>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{selectedTask.date} ({selectedTask.startTime} - {selectedTask.endTime})</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Client & Branch</span>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{selectedTask.clientName} ({selectedTask.branch})</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Receptionist</span>
                <span style={{ fontSize: '13px' }}>{selectedTask.receptionistName}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Person In-Charge</span>
                <span style={{ fontSize: '13px' }}>{selectedTask.personInCharge}</span>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Instructions & Notes</span>
              <div style={{ padding: '10px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFF', fontSize: '13px', color: '#0F172A' }}>
                {selectedTask.notes || 'No extra notes specified.'}
              </div>
            </div>

            {/* Quick Status Control */}
            <div style={{ backgroundColor: '#F1F5F9', padding: '14px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '8px' }}>Update Task Status</span>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleStatusChange(selectedTask, 'Scheduled')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontWeight: 600,
                    backgroundColor: selectedTask.status === 'Scheduled' ? '#FEF3C7' : '#FFFFFF',
                    borderColor: selectedTask.status === 'Scheduled' ? '#F59E0B' : '#CBD5E1',
                    color: selectedTask.status === 'Scheduled' ? '#B45309' : '#334155',
                  }}
                >
                  <Clock size={14} /> Scheduled
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleStatusChange(selectedTask, 'In Progress')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontWeight: 600,
                    backgroundColor: selectedTask.status === 'In Progress' ? '#EFF6FF' : '#FFFFFF',
                    borderColor: selectedTask.status === 'In Progress' ? '#3B82F6' : '#CBD5E1',
                    color: selectedTask.status === 'In Progress' ? '#1D4ED8' : '#334155',
                  }}
                >
                  <PlayCircle size={14} /> In Progress
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleStatusChange(selectedTask, 'Completed')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontWeight: 600,
                    backgroundColor: selectedTask.status === 'Completed' ? '#ECFDF5' : '#FFFFFF',
                    borderColor: selectedTask.status === 'Completed' ? '#10B981' : '#CBD5E1',
                    color: selectedTask.status === 'Completed' ? '#047857' : '#334155',
                  }}
                >
                  <CheckCircle2 size={14} /> Completed
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleStatusChange(selectedTask, 'Cancelled')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontWeight: 600,
                    backgroundColor: selectedTask.status === 'Cancelled' ? '#FEF2F2' : '#FFFFFF',
                    borderColor: selectedTask.status === 'Cancelled' ? '#EF4444' : '#CBD5E1',
                    color: selectedTask.status === 'Cancelled' ? '#B91C1C' : '#334155',
                  }}
                >
                  <AlertCircle size={14} /> Cancelled
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748B' }}>Or Select Status:</span>
                <select
                  value={selectedTask.status}
                  onChange={(e) => handleStatusChange(selectedTask, e.target.value as CalendarTask['status'])}
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600 }}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px', borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleDeleteTask(selectedTask.id)}
                style={{ color: '#EF4444', borderColor: '#FCA5A5', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <Trash2 size={15} /> Delete Task
              </button>
              <button type="button" className="btn btn-primary" onClick={() => { setSelectedTask(null); setStatusSuccessMessage(null); }}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Book Dock Modal */}
      <Modal isOpen={isBookModalOpen} onClose={() => setIsBookModalOpen(false)} title="Schedule Dock Appointment Task">
        <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {errorMessage && (
            <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#B91C1C', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} /> {errorMessage}
            </div>
          )}

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Task Type *</label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as CalendarTask['taskType'])}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
            >
              <option value="Inbound Receipt">Inbound Receipt</option>
              <option value="Dispatch">Dispatch</option>
              <option value="QC Inspection">QC Inspection</option>
              <option value="Cold Chain Audit">Cold Chain Audit</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Date *</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Start Time *</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>End Time *</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Dock / Platform *</label>
            <select
              value={dock}
              onChange={(e) => setDock(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
            >
              <option value="Dock 01 (Frozen)">Dock 01 (Frozen)</option>
              <option value="Dock 02 (Chill)">Dock 02 (Chill)</option>
              <option value="Dock 03 (Outbound)">Dock 03 (Outbound)</option>
              <option value="Blast A1 Chamber">Blast A1 Chamber</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Client Company *</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Branch / Hub</label>
              <input type="text" value={branch} onChange={(e) => setBranch(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Person In-Charge</label>
            <input type="text" value={personInCharge} onChange={(e) => setPersonInCharge(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Notes / Instructions</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsBookModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Schedule Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
