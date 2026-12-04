import { type Node } from '@xyflow/react';
import type { AppNodeData } from './types';

export function InfoModal({ node, onClose }: { node: Node | null, onClose: () => void }) {
  if (!node) return null;

  const d = node.data as AppNodeData;
  
  // Определяем заголовок и цвет
  let title = 'Объект';
  let color = '#333';
  if (d.kind === 'substation') { title = `Тяговая подстанция ТП-${d.label}`; color = '#2c3e50'; }
  if (d.kind === 'rdz') { title = `Разъединитель ${d.label}`; color = '#e67e22'; }
  if (d.kind === 'si') { title = `Секционный изолятор ${d.label}`; color = '#3498db'; }

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* stopPropagation защищает от закрытия, если кликнуть внутри окна */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        
        <h2 style={{ color, marginTop: 0, borderBottom: '2px solid #eee', paddingBottom: '10px' }}>
          {title}
        </h2>

        <div className="modal-section">
          <strong>Тип сети:</strong> {
            d.network === 'tram' ? 'Трамвай' : 
            d.network === 'trolley' ? 'Троллейбус' : 'Смешанная'
          }
        </div>

        {/* Список фидеров (если есть) */}
        {d.feeders && d.feeders.length > 0 && (
          <div className="modal-section">
            <strong>Фидеры:</strong>
            <ul className="feeders-list">
              {d.feeders.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Дополнительные заметки (если есть) */}
        {d.notes && (
          <div className="modal-section" style={{ marginTop: '15px' }}>
            <strong>Примечание:</strong>
            <p style={{ background: '#f9f9f9', padding: '10px', borderRadius: '4px', margin: '5px 0' }}>
              {d.notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}