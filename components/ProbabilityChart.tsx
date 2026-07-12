
import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { Outcome } from '../types';

interface ProbabilityChartProps {
  data: Outcome[];
}

const ProbabilityChart: React.FC<ProbabilityChartProps> = ({ data }) => {
  // Truncate long labels for the axis
  const formatYAxis = (tickItem: string) => {
    if (tickItem.length > 15) {
      return tickItem.substring(0, 15) + '...';
    }
    return tickItem;
  };

  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#10b981'];

  // Filter out null probabilities or treat them as 0 for visual stability
  // We map null to 0 but maybe add a flag to color it differently if needed
  const chartData = data.map(d => ({
    ...d,
    probability: d.probability === null ? 0 : d.probability
  }));

  return (
    <div className="w-full h-[400px] bg-slate-800/50 rounded-xl p-4 border border-slate-700 shadow-lg">
      <h3 className="text-lg font-semibold text-slate-200 mb-4 text-center">Biểu đồ Xác Suất</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{
            top: 5,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" unit="%" />
          <YAxis 
            dataKey="scenario" 
            type="category" 
            width={100} 
            stroke="#cbd5e1" 
            tickFormatter={formatYAxis}
            interval={0}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
            itemStyle={{ color: '#e2e8f0' }}
            cursor={{fill: 'rgba(255, 255, 255, 0.05)'}}
          />
          <Bar dataKey="probability" radius={[0, 4, 4, 0]} barSize={32}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ProbabilityChart;
