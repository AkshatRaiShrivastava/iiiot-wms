import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Download } from 'lucide-react';

interface ReportMeta {
  id: string;
  name: string;
  module: string;
  frequency: string;
  format: 'CSV/XLSX' | 'PDF Regulatory Export';
}

export const ReportsView: React.FC = () => {
  const { currentSite } = useWms();
  const [activePdfModal, setActivePdfModal] = useState(false);

  const reports: ReportMeta[] = [
    { id: 'rep-1', name: 'GRN Accuracy Report', module: 'Inbound', frequency: 'Daily', format: 'CSV/XLSX' },
    { id: 'rep-2', name: 'Cold Chain Compliance Log', module: 'Inventory / IoT', frequency: 'Real-time', format: 'CSV/XLSX' },
    { id: 'rep-3', name: 'Pick & Pack Accuracy', module: 'Picking', frequency: 'Shift', format: 'CSV/XLSX' },
    { id: 'rep-4', name: 'Labour Productivity Report', module: 'Manpower', frequency: 'Daily', format: 'CSV/XLSX' },
    { id: 'rep-5', name: 'Lot Traceability Audit Trail', module: 'Storage / FUA', frequency: 'On-demand', format: 'CSV/XLSX' },
    { id: 'rep-6', name: 'E-Way Bill Summary', module: 'Dispatch', frequency: 'Daily', format: 'CSV/XLSX' },
    { id: 'rep-7', name: 'Supplier Scorecard', module: 'Inbound', frequency: 'Monthly', format: 'CSV/XLSX' },
    { id: 'rep-8', name: 'FSSAI Cold Chain Compliance Log', module: 'Compliance', frequency: 'On-demand', format: 'PDF Regulatory Export' },
  ];

  const handleExport = (rep: ReportMeta) => {
    if (rep.format === 'PDF Regulatory Export') {
      setActivePdfModal(true);
    } else {
      alert(`Exporting ${rep.name} in CSV/XLSX format...`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>System Reports & Compliance Exports</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Standard operational reports & mandatory FSSAI food safety cold-chain regulatory PDF exports
        </p>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Report Name</th>
              <th>Functional Module</th>
              <th>Generation Frequency</th>
              <th>Supported Formats</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id}>
                <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{r.name}</td>
                <td>{r.module}</td>
                <td><Badge variant="blue">{r.frequency}</Badge></td>
                <td>
                  <Badge variant={r.format.includes('PDF') ? 'red' : 'green'}>{r.format}</Badge>
                </td>
                <td>
                  <button className="btn btn-primary btn-sm" onClick={() => handleExport(r)}>
                    <Download size={14} /> Export Report
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* FSSAI Regulatory PDF Export Modal Preview */}
      <Modal isOpen={activePdfModal} onClose={() => setActivePdfModal(false)} title="FSSAI Official Cold Chain Compliance Certificate Export (PDF)">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ border: '2px solid var(--brand-navy-dark)', borderRadius: '8px', padding: '20px', backgroundColor: '#FFFFFF' }}>
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--brand-red)', paddingBottom: '12px', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--brand-red)' }}>FOOD SAFETY AND STANDARDS AUTHORITY OF INDIA (FSSAI)</h3>
              <div style={{ fontSize: '12px', fontWeight: 700 }}>Schedule 4 Cold Chain Storage Verification Log</div>
              <div style={{ fontSize: '11px', color: '#64748B' }}>Site: {currentSite} | Period: August 2026</div>
            </div>

            <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div><strong>Facility License #:</strong> FSSAI-1272699900018</div>
              <div><strong>Cold Chamber Audit Result:</strong> 100% Temperature Compliance Sustained (-21.4°C to 4.2°C)</div>
              <div><strong>Undetected Breaches:</strong> 0 Events</div>
              <div><strong>Datalogger Certification:</strong> Automated IoT Sensor Stream Hash Verified</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button className="btn btn-secondary" onClick={() => setActivePdfModal(false)}>Close</button>
            <button className="btn btn-primary" onClick={() => { alert('Downloading FSSAI_Compliance_Certificate.pdf'); setActivePdfModal(false); }}>
              <Download size={16} /> Download Regulatory PDF
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
