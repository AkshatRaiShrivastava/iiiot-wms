import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface Stage {
  label: string;
  status: 'complete' | 'active' | 'pending';
}

interface ProcessFlowProps {
  stages: Stage[];
}

export const ProcessFlow: React.FC<ProcessFlowProps> = ({ stages }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '8px', padding: '12px 0' }}>
      {stages.map((stage, idx) => {
        const isLast = idx === stages.length - 1;
        const isDone = stage.status === 'complete';
        const isActive = stage.status === 'active';

        return (
          <React.Fragment key={idx}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isDone ? '#10B981' : isActive ? 'var(--brand-red)' : '#E2E8F0',
                  color: isDone || isActive ? '#FFFFFF' : '#64748B',
                  fontWeight: 700,
                  fontSize: '12px',
                  boxShadow: isActive ? '0 0 8px rgba(185, 28, 28, 0.4)' : 'none',
                }}
              >
                {isDone ? <CheckCircle2 size={16} /> : idx + 1}
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? 'var(--brand-red)' : isDone ? '#047857' : '#64748B',
                  marginTop: '4px',
                  textAlign: 'center',
                }}
              >
                {stage.label}
              </span>
            </div>

            {!isLast && (
              <div
                style={{
                  height: '3px',
                  flex: 1,
                  backgroundColor: isDone ? '#10B981' : '#E2E8F0',
                  borderRadius: '2px',
                  marginBottom: '16px',
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
