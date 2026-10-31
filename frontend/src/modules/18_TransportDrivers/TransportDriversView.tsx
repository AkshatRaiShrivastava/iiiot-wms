import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Car, UserCheck, Edit, Trash2, Truck, Plus } from 'lucide-react';
import type { DriverItem, EquipmentItem } from '../../types';

export const TransportDriversView: React.FC = () => {
  const { currentSite, transports, drivers, equipments, updateDriver, deleteDriver, addEquipment, updateEquipment, deleteEquipment } = useWms();
  const [selectedDriver, setSelectedDriver] = useState<DriverItem | null>(null);
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);

  // Equipment Modal State
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentItem | null>(null);
  const [isEquipModalOpen, setIsEquipModalOpen] = useState(false);

  // Driver Form State
  const [name, setName] = useState('');
  const [license, setLicense] = useState('');
  const [transportCompanyId, setTransportCompanyId] = useState('');

  // Equipment Form State
  const [equipCode, setEquipCode] = useState('');
  const [equipName, setEquipName] = useState('');
  const [equipType, setEquipType] = useState<EquipmentItem['type']>('Reach Truck');
  const [capacityKg, setCapacityKg] = useState(1600);
  const [equipStatus, setEquipStatus] = useState<'Active' | 'Maintenance' | 'Inactive'>('Active');
  const [assignedOperator, setAssignedOperator] = useState('');

  const siteEquipments = equipments.filter((e) => e.site === currentSite);

  const openEditDriverModal = (driver: DriverItem) => {
    setSelectedDriver(driver);
    setName(driver.name);
    setLicense(driver.license);
    setTransportCompanyId(driver.transportCompanyId);
    setIsDriverModalOpen(true);
  };

  const handleSaveDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriver) return;
    const transportObj = transports.find((t) => t.id === transportCompanyId);
    updateDriver({
      ...selectedDriver,
      name,
      license,
      transportCompanyId,
      transportCompanyName: transportObj ? transportObj.name : selectedDriver.transportCompanyName,
    });
    setIsDriverModalOpen(false);
  };

  const openAddEquipModal = () => {
    setSelectedEquipment(null);
    setEquipCode(`RT-0${siteEquipments.length + 1}`);
    setEquipName('');
    setEquipType('Reach Truck');
    setCapacityKg(1600);
    setEquipStatus('Active');
    setAssignedOperator('');
    setIsEquipModalOpen(true);
  };

  const openEditEquipModal = (equip: EquipmentItem) => {
    setSelectedEquipment(equip);
    setEquipCode(equip.code);
    setEquipName(equip.name);
    setEquipType(equip.type);
    setCapacityKg(equip.capacityKg);
    setEquipStatus(equip.status);
    setAssignedOperator(equip.assignedOperator || '');
    setIsEquipModalOpen(true);
  };

  const handleSaveEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEquipment) {
      updateEquipment({
        ...selectedEquipment,
        code: equipCode,
        name: equipName,
        type: equipType,
        capacityKg,
        status: equipStatus,
        assignedOperator,
      });
    } else {
      addEquipment({
        code: equipCode,
        name: equipName,
        type: equipType,
        capacityKg,
        status: equipStatus,
        assignedOperator,
        site: currentSite,
      });
    }
    setIsEquipModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Logistics Fleet, Drivers & Machinery Master</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Manage registered carriers, driver licenses, and serialized floor machinery (forklifts, reach trucks, pallet jacks) for {currentSite}
        </p>
      </div>

      {/* Machinery Equipment Register */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Truck size={18} color="var(--brand-navy)" /> Serialized Machinery & Equipment Fleet
          </div>
          <button className="btn btn-primary btn-sm" onClick={openAddEquipModal}>
            <Plus size={14} /> Add Machinery Item
          </button>
        </div>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Equipment Code</th>
              <th>Machine Description</th>
              <th>Vehicle Type</th>
              <th>Payload Capacity</th>
              <th>Assigned Operator</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteEquipments.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '16px', color: '#64748B' }}>No machinery items registered.</td>
              </tr>
            ) : (
              siteEquipments.map((eq) => (
                <tr key={eq.id}>
                  <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{eq.code}</td>
                  <td>{eq.name}</td>
                  <td><Badge variant="blue">{eq.type}</Badge></td>
                  <td style={{ fontWeight: 700 }}>{eq.capacityKg} kg</td>
                  <td>{eq.assignedOperator || 'Unassigned'}</td>
                  <td><Badge variant={eq.status === 'Active' ? 'green' : 'amber'}>{eq.status}</Badge></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEditEquipModal(eq)}>
                        <Edit size={14} /> Edit
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => deleteEquipment(eq.id)} style={{ color: '#EF4444' }}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Transport Companies */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Car size={18} color="var(--brand-red)" /> Transport Companies
          </div>
          <table className="wms-table">
            <thead>
              <tr>
                <th>Company Name</th>
                <th>GSTIN</th>
                <th>Phone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {transports.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 700 }}>{t.name}</td>
                  <td style={{ fontFamily: 'monospace' }}>{t.gstin}</td>
                  <td>{t.phone}</td>
                  <td><Badge variant="green">{t.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Drivers */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCheck size={18} color="#3B82F6" /> Registered Drivers
          </div>
          <table className="wms-table">
            <thead>
              <tr>
                <th>Driver Name</th>
                <th>License #</th>
                <th>Transport Carrier</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 700 }}>{d.name}</td>
                  <td style={{ fontFamily: 'monospace' }}>{d.license}</td>
                  <td>{d.transportCompanyName}</td>
                  <td><Badge variant="green">{d.status}</Badge></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEditDriverModal(d)}>
                        <Edit size={14} /> Edit
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => deleteDriver(d.id)} style={{ color: '#EF4444' }}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Driver Modal */}
      {selectedDriver && (
        <Modal isOpen={isDriverModalOpen} onClose={() => setIsDriverModalOpen(false)} title={`Edit Driver: ${selectedDriver.name}`}>
          <form onSubmit={handleSaveDriver} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Driver Name *</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Driving License Number *</label>
              <input type="text" value={license} onChange={(e) => setLicense(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Associated Transport Carrier *</label>
              <select value={transportCompanyId} onChange={(e) => setTransportCompanyId(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                {transports.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsDriverModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Update Driver</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add / Edit Equipment Modal */}
      <Modal isOpen={isEquipModalOpen} onClose={() => setIsEquipModalOpen(false)} title={selectedEquipment ? `Edit Equipment: ${selectedEquipment.code}` : 'Register Machinery Item'}>
        <form onSubmit={handleSaveEquipment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Equipment Serial Code *</label>
              <input type="text" value={equipCode} onChange={(e) => setEquipCode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Machine Name / Description *</label>
              <input type="text" value={equipName} onChange={(e) => setEquipName(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Vehicle Category *</label>
              <select value={equipType} onChange={(e) => setEquipType(e.target.value as EquipmentItem['type'])} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                <option value="Reach Truck">Reach Truck</option>
                <option value="Forklift">Forklift</option>
                <option value="Pallet Jack">Pallet Jack</option>
                <option value="Order Picker">Order Picker</option>
                <option value="Cart">Cart</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Payload Capacity (kg) *</label>
              <input type="number" value={capacityKg} onChange={(e) => setCapacityKg(Number(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assigned Operator</label>
              <input type="text" value={assignedOperator} onChange={(e) => setAssignedOperator(e.target.value)} placeholder="e.g. Ravi Shankar" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Status</label>
              <select value={equipStatus} onChange={(e) => setEquipStatus(e.target.value as 'Active' | 'Maintenance' | 'Inactive')} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                <option value="Active">Active</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEquipModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{selectedEquipment ? 'Update Machine' : 'Register Equipment'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

