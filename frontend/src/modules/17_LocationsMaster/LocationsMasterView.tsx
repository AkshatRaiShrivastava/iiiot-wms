import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Thermometer, Building, Edit, Trash2 } from 'lucide-react';
import type { LocationNode } from '../../types';

export const LocationsMasterView: React.FC = () => {
  const { currentSite, locations, updateLocation, deleteLocation } = useWms();
  const [selectedLoc, setSelectedLoc] = useState<LocationNode | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [zone, setZone] = useState('');
  const [building, setBuilding] = useState('');
  const [binCount, setBinCount] = useState(100);
  const [tempSetpoint, setTempSetpoint] = useState(-18.0);
  const [zoneType, setZoneType] = useState<LocationNode['zoneType']>('Freezer');
  const [coordX, setCoordX] = useState(10);
  const [coordY, setCoordY] = useState(5);
  const [coordZ, setCoordZ] = useState(2);

  const siteLocations = locations.filter((l) => l.complex === currentSite);

  const openEditModal = (loc: LocationNode) => {
    setSelectedLoc(loc);
    setZone(loc.zone);
    setBuilding(loc.building);
    setBinCount(loc.binCount);
    setTempSetpoint(loc.tempSetpoint);
    setZoneType(loc.zoneType);
    setCoordX(loc.coordX || 10);
    setCoordY(loc.coordY || 5);
    setCoordZ(loc.coordZ || 2);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLoc) return;
    updateLocation({
      ...selectedLoc,
      zone,
      building,
      binCount,
      tempSetpoint,
      zoneType,
      coordX,
      coordY,
      coordZ,
    });
    setIsModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Locations Hierarchy Master (3-Tier & 3D Coordinates)</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Complex → Building → Chamber/Zone → Bin addressing scheme with 3D Spatial Coordinates (X, Y, Z) driving path optimization
        </p>
      </div>

      <div className="card">
        <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Building size={18} color="var(--brand-red)" />
          <span>Active Complex: {currentSite}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {siteLocations.map((loc) => (
            <div key={loc.id} style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px', background: '#F8FAFC' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: 800, fontSize: '16px', color: 'var(--brand-navy)' }}>{loc.zone}</span>
                <Badge variant={loc.zoneType === 'Freezer' ? 'red' : loc.zoneType === 'Cold Room' ? 'blue' : 'gray'}>
                  {loc.zoneType}
                </Badge>
              </div>

              <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '8px' }}>
                Building: <strong>{loc.building}</strong> | Bins: <strong>{loc.binCount} Total Bins</strong>
              </div>

              <div style={{ fontSize: '11px', color: '#3B82F6', fontWeight: 700, marginBottom: '12px', background: '#EFF6FF', padding: '4px 8px', borderRadius: '6px', border: '1px solid #BFDBFE', width: 'fit-content' }}>
                3D Coords: X:{loc.coordX || 10}m, Y:{loc.coordY || 5}m, Z:{loc.coordZ || 2}m
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FFFFFF', padding: '10px', borderRadius: '8px', border: '1px solid #E2E8F0', marginBottom: '12px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--brand-red)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Thermometer size={16} /> Target: {loc.tempSetpoint}°C
                </div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A' }}>
                  Occupancy: {loc.liveUtilizationPct}%
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(loc)}>
                  <Edit size={14} /> Edit Zone Config
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => deleteLocation(loc.id)} style={{ color: '#EF4444' }}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Location Modal */}
      {selectedLoc && (
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Edit Location Zone: ${selectedLoc.zone}`}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Zone / Chamber Name</label>
              <input type="text" value={zone} onChange={(e) => setZone(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Building Block</label>
              <input type="text" value={building} onChange={(e) => setBuilding(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>X Coord (m)</label>
                <input type="number" step="0.1" value={coordX} onChange={(e) => setCoordX(parseFloat(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Y Coord (m)</label>
                <input type="number" step="0.1" value={coordY} onChange={(e) => setCoordY(parseFloat(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Z Height (m)</label>
                <input type="number" step="0.1" value={coordZ} onChange={(e) => setCoordZ(parseFloat(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Bin Count</label>
                <input type="number" value={binCount} onChange={(e) => setBinCount(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Target Temp Setpoint (°C)</label>
                <input type="number" step="0.1" value={tempSetpoint} onChange={(e) => setTempSetpoint(parseFloat(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} required />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Zone Type</label>
              <select value={zoneType} onChange={(e) => setZoneType(e.target.value as any)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                <option value="Freezer">Freezer (-18°C to -25°C)</option>
                <option value="Cold Room">Cold Room (2°C to 8°C)</option>
                <option value="Chilled">Chilled (8°C to 15°C)</option>
                <option value="Ambient">Ambient (15°C to 25°C)</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Update Zone Config</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
