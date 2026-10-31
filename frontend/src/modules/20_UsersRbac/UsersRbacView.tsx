import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Users, Lock, ShieldCheck, Edit } from 'lucide-react';
import type { UserRole } from '../../types';

export const UsersRbacView: React.FC = () => {
  const { currentUser, setCurrentRole } = useWms();
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assignedRole, setAssignedRole] = useState<UserRole>('Administrator');

  const [userAccounts, setUserAccounts] = useState([
    { id: 'usr-1', username: 'admin.bhiwandi', name: 'Vikram Sharma', role: 'Administrator' as UserRole, status: 'Active', lastLogin: 'Just now', tfa: true },
    { id: 'usr-2', username: 'mgr.bhiwandi', name: 'Rajesh Sharma', role: 'Warehouse Manager' as UserRole, status: 'Active', lastLogin: '2 hrs ago', tfa: true },
    { id: 'usr-3', username: 'sup.bhiwandi', name: 'Sunil Kumar', role: 'Warehouse Supervisor' as UserRole, status: 'Active', lastLogin: '3 hrs ago', tfa: false },
    { id: 'usr-4', username: 'reception.p', name: 'Pooja Verma', role: 'Receptionist' as UserRole, status: 'Active', lastLogin: '1 hr ago', tfa: false },
    { id: 'usr-5', username: 'safety.a', name: 'Amit Deshmukh', role: 'Safety Officer' as UserRole, status: 'Active', lastLogin: '30 mins ago', tfa: true },
    { id: 'usr-6', username: 'picker.r', name: 'Ravi Shankar', role: 'Pick Operator' as UserRole, status: 'Active', lastLogin: '45 mins ago', tfa: false },
  ]);

  const openEditModal = (user: any) => {
    setSelectedUser(user);
    setAssignedRole(user.role);
    setIsModalOpen(true);
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setUserAccounts((prev) =>
      prev.map((u) => (u.id === selectedUser.id ? { ...u, role: assignedRole } : u))
    );
    if (currentUser.username === selectedUser.username) {
      setCurrentRole(assignedRole);
    }
    setIsModalOpen(false);
  };

  const rolesList: UserRole[] = [
    'Administrator',
    'Corporate',
    'Warehouse Manager',
    'Warehouse Supervisor',
    'Receptionist',
    'Pick Operator',
    'Safety Officer',
    'Driver',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Users & Role-Based Access Control (RBAC)</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Enforce 8 user role permission matrices, 2FA security & immutable audit logging
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* User Accounts */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} color="var(--brand-red)" /> User Accounts Directory
          </div>
          <table className="wms-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Full Name</th>
                <th>Assigned Role</th>
                <th>2FA Security</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {userAccounts.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 700 }}>{u.username}</td>
                  <td>{u.name}</td>
                  <td><Badge variant="blue">{u.role}</Badge></td>
                  <td>
                    <Badge variant={u.tfa ? 'green' : 'amber'}>
                      {u.tfa ? '2FA Active ✓' : 'Standard'}
                    </Badge>
                  </td>
                  <td><Badge variant="green">{u.status}</Badge></td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(u)}>
                      <Edit size={14} /> Reassign Role
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Security Audit Log */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Lock size={18} color="#10B981" />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Security Audit Log</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>Role Elevation: {currentUser.name}</div>
              <div style={{ color: '#64748B' }}>Granted Scope: {currentUser.role} | Active</div>
            </div>
            <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>GRN Confirmed: GRN-2026-0801</div>
              <div style={{ color: '#64748B' }}>Actor: Pooja Verma | 10:15 AM</div>
            </div>
            <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>E-Way Bill Generated: EWB-271049281048</div>
              <div style={{ color: '#64748B' }}>Actor: Vikram Sharma | 14:02 PM</div>
            </div>
            <div style={{ padding: '10px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>P1 Alert Acknowledged</div>
              <div style={{ color: '#64748B' }}>Actor: Rajesh Sharma | 12:30 PM</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Role Modal */}
      {selectedUser && (
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Reassign Role: ${selectedUser.name}`}>
          <form onSubmit={handleSaveRole} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Select System Role *</label>
              <select value={assignedRole} onChange={(e) => setAssignedRole(e.target.value as UserRole)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                {rolesList.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div style={{ padding: '12px', background: '#EFF6FF', borderRadius: '8px', border: '1px solid #BFDBFE', fontSize: '12px', color: '#1E40AF' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={16} /> Instant Permission Matrix Propagation
              </div>
              <div>Reassigning role automatically updates module access privileges across all 23 features.</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Update User Role</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
