import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { RDZData, SIData, SubstationData, JunctionData } from './types';

function Handles() {
  return (
    <>
      <Handle type="source" position={Position.Top} id="t" />
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="source" position={Position.Bottom} id="b" />
      <Handle type="source" position={Position.Left} id="l" />
    </>
  );
}

export function SubstationNode({ data, selected }: NodeProps) {
  const d = data as unknown as SubstationData;
  const cls = d.hasTram && d.hasTrolley ? 'mixed' : d.hasTram ? 'tram' : 'trolley';
  
  // Цвета в зависимости от типа сети
  const color = cls === 'mixed' ? '#2c3e50' : cls === 'tram' ? '#3498db' : '#9b59b6';

  return (
    <div className={`node substation ${cls} ${selected ? 'selected' : ''}`} style={{ borderColor: color }}>
      <Handles />
      <div className="title" style={{ color }}>ТП {d.label}</div>
      
      {/* Иконка ТП (Квадрат с молнией) */}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <polyline points="13 2 13 9 18 9" />
        <polyline points="11 22 11 15 6 15" />
      </svg>

      <div className="feeders" style={{ marginTop: '4px' }}>
        {d.hasTram && <span className="feed tram">Т</span>}
        {d.hasTrolley && <span className="feed trolley">Тб</span>}
      </div>
    </div>
  );
}

export function RDZNode({ data, selected }: NodeProps) {
  const d = data as unknown as RDZData;
  const color = d.state === 'on' ? '#2ecc71' : '#e74c3c'; // Зеленый или красный
  
  return (
    <div className={`node rdz ${selected ? 'selected' : ''}`}>
      <Handles />
      
      {/* Иконка РДЗ (Рубильник) */}
      <svg width="40" height="30" viewBox="0 0 40 30">
        {/* Входные и выходные контакты */}
        <line x1="0" y1="15" x2="10" y2="15" stroke={color} strokeWidth="3" />
        <line x1="30" y1="15" x2="40" y2="15" stroke={color} strokeWidth="3" />
        
        {/* Сам нож (включен - горизонтально, отключен - под углом) */}
        {d.state === 'on' ? (
          <line x1="10" y1="15" x2="30" y2="15" stroke={color} strokeWidth="3" />
        ) : (
          <line x1="10" y1="15" x2="25" y2="5" stroke={color} strokeWidth="3" />
        )}
        
        {/* Контактные кружки */}
        <circle cx="10" cy="15" r="2.5" fill={color} />
        <circle cx="30" cy="15" r="2.5" fill={color} />
      </svg>
      
      <div className="node-label">{d.label}</div>
    </div>
  );
}

export function SINode({ data, selected }: NodeProps) {
  const d = data as unknown as SIData;
  const color = d.state === 'on' ? '#2ecc71' : '#e74c3c';
  
  return (
    <div className={`node si ${selected ? 'selected' : ''}`}>
      <Handles />
      
      {/* Иконка СИ (Изолятор - ромб) */}
      <svg width="40" height="30" viewBox="0 0 40 30">
        <line x1="0" y1="15" x2="12" y2="15" stroke={color} strokeWidth="3" />
        <line x1="28" y1="15" x2="40" y2="15" stroke={color} strokeWidth="3" />
        
        {/* Ромб по центру */}
        <polygon points="20,5 28,15 20,25 12,15" fill="white" stroke={color} strokeWidth="2.5" />
      </svg>
      
      <div className="node-label">{d.label}</div>
    </div>
  );
}

export function JunctionNode({ data, selected }: NodeProps) {
  const d = data as unknown as JunctionData;
  return (
    <div className={`node junction ${selected ? 'selected' : ''}`}>
      <Handles />
      {/* Просто точка соединения */}
      <div className="dot" style={{ background: '#34495e' }} />
      {d.label && <div className="node-label">{d.label}</div>}
    </div>
  );
}

export const nodeTypes = {
  substation: SubstationNode,
  rdz: RDZNode,
  si: SINode,
  junction: JunctionNode,
};