import React from 'react';
import { useWms } from '../../context/WmsContext';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { TrendingUp, Sparkles, CheckCircle2, Cpu } from 'lucide-react';

export const AnalyticsAiView: React.FC = () => {
  const { insights } = useWms();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Analytics & AI Predictive Insights</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Operational impact before/after benchmarks & machine-learning predictive replenishment forecasts
        </p>
      </div>

      {/* Operational Impact Headline KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <StatCard
          title="Stock Locate Time"
          value="< 2 Min"
          subtext="Was 15-30 min (↓90%)"
          icon={<TrendingUp size={18} />}
          accentColor="#10B981"
        />
        <StatCard
          title="Pick Error Reduction"
          value="99.8%"
          subtext="Was 95-97% (↓80%+ error)"
          icon={<CheckCircle2 size={18} />}
          accentColor="#10B981"
        />
        <StatCard
          title="Cycle Count Effort"
          value="Continuous"
          subtext="Was 2-3 day shutdown (↓95%)"
          icon={<Cpu size={18} />}
          accentColor="#3B82F6"
        />
        <StatCard
          title="Dispatch Error Rate"
          value="< 0.2%"
          subtext="Was 2-3% (↓90% error)"
          icon={<CheckCircle2 size={18} />}
          accentColor="#10B981"
        />
        <StatCard
          title="Dock-to-Stock Time"
          value="75 Mins"
          subtext="Was 4-6 hrs (↓70%)"
          icon={<TrendingUp size={18} />}
          accentColor="#F59E0B"
        />
      </div>

      {/* AI Predictive Timeline Feed */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} color="var(--brand-red)" />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>AI Machine Learning Forecast Feed</h3>
          </div>
          <Badge variant="red">Engine Active</Badge>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {insights.map((pi) => (
            <div
              key={pi.id}
              style={{
                padding: '16px',
                borderRadius: '10px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderLeft: '4px solid var(--brand-red)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <Badge variant="blue">{pi.category}</Badge>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#047857' }}>
                  {pi.confidencePct}% ML Confidence Score
                </div>
              </div>

              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                {pi.title}
              </h4>
              <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.4 }}>
                {pi.description}
              </p>
              <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '8px' }}>
                Generated: {pi.createdAt}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
