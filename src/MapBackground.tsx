import { useEffect, useState } from 'react';
import { useStore } from '@xyflow/react';

const CENTER_LON = 44.51; 
const CENTER_LAT = 48.70; 
const SCALE = 120000;     

export function MapBackground({ 
  filter, 
  showLabels, 
  customLines = [], 
  currentLine = [] 
}: { 
  filter: 'all' | 'tram' | 'trolley', 
  showLabels: boolean,
  customLines: { x: number, y: number }[][],
  currentLine: { x: number, y: number }[]
}) {
  const transform = useStore((s) => s.transform);
  const zoom = transform[2]; 

  const [streets, setStreets] = useState<string[]>([]);
  const [trams, setTrams] = useState<string[]>([]);
  const [trolleys, setTrolleys] = useState<string[]>([]);
  const [stops, setStops] = useState<{name: string, x: number, y: number}[]>([]);

    useEffect(() => {
    // Берем базовый путь из Vite
    const base = import.meta.env.BASE_URL;

    Promise.all([
      fetch(`${base}streets.geojson`).then(r => r.json()).catch(() => ({ features: [] })),
      fetch(`${base}export.geojson`).then(r => r.json()).catch(() => ({ features: [] })),
      fetch(`${base}stops.geojson`).then(r => r.json()).catch(() => ({ features: [] }))
    ]).then(([streetsData, transitData, stopsData]) => {
    ]).then(([streetsData, transitData, stopsData]) => {
      
      const streetPaths: string[] = [];
      streetsData.features?.forEach((f: any) => {
        if (f.geometry && f.geometry.type === 'LineString') {
          const points = f.geometry.coordinates.map((c: [number, number]) => {
            const x = (c[0] - CENTER_LON) * SCALE;
            const y = -(c[1] - CENTER_LAT) * SCALE;
            return `${x},${y}`;
          });
          streetPaths.push(`M ${points.join(' L ')}`);
        }
      });

      const tramPaths: string[] = [];
      const trolleyPaths: string[] = [];
      transitData.features?.forEach((f: any) => {
        if (f.geometry && f.geometry.type === 'LineString') {
          const points = f.geometry.coordinates.map((c: [number, number]) => {
            const x = (c[0] - CENTER_LON) * SCALE;
            const y = -(c[1] - CENTER_LAT) * SCALE;
            return `${x},${y}`;
          });
          const pathStr = `M ${points.join(' L ')}`;
          if (f.properties?.railway === 'tram') tramPaths.push(pathStr);
          else if (f.properties?.trolley_wire === 'yes') trolleyPaths.push(pathStr);
        }
      });

      const stopsDataArr: {name: string, x: number, y: number}[] = [];
      stopsData.features?.forEach((f: any) => {
        if (f.geometry && f.geometry.type === 'Point') {
          const name = f.properties?.name;
          if (name) {
            const [lon, lat] = f.geometry.coordinates;
            const x = (lon - CENTER_LON) * SCALE;
            const y = -(lat - CENTER_LAT) * SCALE;
            stopsDataArr.push({ name, x, y });
          }
        }
      });

      setStreets(streetPaths);
      setTrams(tramPaths);
      setTrolleys(trolleyPaths);
      setStops(stopsDataArr);
    });
  }, []);

  const showText = showLabels && zoom > 0.4;

  return (
    <div
      style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        pointerEvents: 'none',
        transform: `translate(${transform[0]}px, ${transform[1]}px) scale(${transform[2]})`,
        transformOrigin: '0 0', zIndex: 0,
      }}
    >
      <svg style={{ overflow: 'visible', position: 'absolute', left: '50%', top: '50%' }}>
        
        {/* 1. Улицы */}
        {streets.map((d, i) => (
          <path key={`street-${i}`} d={d} fill="none" stroke="#bdc3c7" strokeWidth={2} strokeOpacity={0.6} />
        ))}

        {/* 2. Трамвай */}
        {(filter === 'all' || filter === 'tram') && trams.map((d, i) => (
          <path key={`tram-${i}`} d={d} fill="none" stroke="#3498db" strokeWidth={3} strokeOpacity={0.8} />
        ))}

        {/* 3. Троллейбус */}
        {(filter === 'all' || filter === 'trolley') && trolleys.map((d, i) => (
          <path key={`trolley-${i}`} d={d} fill="none" stroke="#9b59b6" strokeWidth={3} strokeOpacity={0.8} />
        ))}

        {/* 4. Остановки (точки и названия) */}
        {stops.map((s, i) => (
          <g key={`stop-${i}`}>
            <circle 
              cx={s.x} 
              cy={s.y} 
              r={5 / zoom}
              fill="#f1c40f" 
              stroke="#333" 
              strokeWidth={1.5 / zoom} 
            />
            {showText && (
              <text 
                x={s.x + (10 / zoom)} 
                y={s.y + (4 / zoom)} 
                fontSize={12 / zoom} 
                fill="#2c3e50" 
                fontWeight="bold"
                style={{ userSelect: 'none', fontFamily: 'sans-serif', textShadow: '0 0 3px white, 0 0 3px white' }}
              >
                {s.name}
              </text>
            )}
          </g>
        ))}

        {/* 5. Нарисованные вручную линии */}
        {customLines.map((line, i) => (
          <polyline
            key={`custom-${i}`}
            points={line.map(p => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#e67e22"
            strokeWidth={4}
            strokeOpacity={0.9}
          />
        ))}

        {/* 6. Текущая рисуемая линия */}
        {currentLine.length > 0 && (
          <polyline
            points={currentLine.map(p => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#f1c40f"
            strokeWidth={4}
            strokeDasharray="5,5"
          />
        )}
        
      </svg>
    </div>
  );
}