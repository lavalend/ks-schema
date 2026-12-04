import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow, Background, Controls, MiniMap, ReactFlowProvider, useReactFlow,
  useNodesState, useEdgesState, addEdge, ConnectionMode,
  type Connection, type Node, type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { nanoid } from 'nanoid';
import { loadSchema, saveSchema } from './db';
import { nodeTypes } from './nodes';
import { InfoModal } from './InfoModal';
import { MapBackground } from './MapBackground';
import type { AppNodeData, Network, NodeKind } from './types';

const NET_COLORS: Record<Network, string> = {
  tram: '#3498db', trolley: '#9b59b6', both: '#7f8c8d',
};

const defaultData: Record<NodeKind, AppNodeData> = {
  substation: { kind: 'substation', label: '', network: 'both', hasTram: true, hasTrolley: true, feederCount: 2 },
  rdz: { kind: 'rdz', label: '', network: 'tram', state: 'on' },
  si: { kind: 'si', label: '', network: 'tram', state: 'on' },
  junction: { kind: 'junction', label: '', network: 'both' },
};

// Твой массив tpData (оставляем как есть)
const tpData: Record<number, { type: 'both' | 'tram' | 'trolley', feeders: string[] }> = {
  1: { type: 'both', feeders: ['0110: от Комсомольской до ул. Ленина', '0120: от ул. Ленина до ул. Красноармейская', '0130: резерв (для 3510/3501)', '0170: от ПК-112(ул. Гагарина) до ст. Пионерская х/Чекистов', '0180: от ст. Пионерская до ПК 112 (ул Гагарина) х/ВГТЗ', '0190: ст. Пионерская до СИ перед въездом в СП-2'] },
  2: { type: 'both', feeders: ['0210: от северного въезда Центрального стадиона до п/ст №2', '0220: от п/ст №2 до Возрождения', '0230: от пл. Возрождения до проспекта Металлургов', 'Д-4: депо №4: Д-41, Д-42', '0240: от СИ Центрального стадиона оп. 244 до СИ п/ст 2 оп.219', '0250: от СИ п/ст 2 оп. 219 до СИ ост. Возрождения оп.192', '0260: от СИ ост. Возрождения оп. 192 до СИ перед ост.ЗКО оп.169', '0270: от СИ ост.ЗКО оп.169 до СИ (до рампы) ЗКО оп.164-165'] },
  3: { type: 'both', feeders: ['0310: От школы №43 до п/ст №3 (включая Технологический узел)', '0320: от п/ст №3 до Агентства воздушных сообщений', '0330: резерв фидера 2850', '0340: резерв фидеров 0360 и 0370', '0350: от Газоаппарата до п/ст №3', '0360: от п/ст 3 до Агентства воздушных сообщений', '0370: от Агентства воздушных сообщений до Центра детского творчества'] },
  4: { type: 'both', feeders: ['0410: По м-ту №12 троллейбуса - от СИ оп. 532/533 перед узлом ЗКО до СИ п/ст №4', '0420: от п/ст №4 до больницы Ильича', '0430: ЛСТ - от СИ оп. 164-165 до рампы ЗКО до СИ п/ст №4', '0440: от п/ст №4 до больницы Ильича', '0450: от Монолита (вкл. пересечение и кольцо Штеменко) до ДК Ленина', '0460: от ДК Ленина до пересечения М.Еременко'] },
  5: { type: 'both', feeders: ['0540: от Марийской включая кольцо Марийское до Дома обуви (опора №41)', '0550: от Дома Обуви (опора №41) до пересеч №1 захода в Д-3', '0560: от пересечения №1 захода в Д-3 со стороны Каустика до Овощной базы', '0570: от Овощной базы до Заводоуправления (НПЗ)'] },
  6: { type: 'both', feeders: ['0610: от Вагонного депо до Кузнецкой (вкл. кольцо Радомской)', '0620: от Кузнецкой до Морфлотской (вкл. Череповецкий уз-к)', '0630: от Морфлотской до Мончегорской (вкл. кольцо Мончегорское)', '0640: от Череповецкой до Интернациональной'] },
  7: { type: 'both', feeders: ['0710: от ул. Кузнецова (ДК Ленина) до Штеменко', '0720: от Штеменко до кольца Титова', '0730: от М. Еременко (вкл. пересечения) до п/ст №7', '0740: от п/ст №7 до кольца Матросова'] },
  8: { type: 'both', feeders: ['0810: от школы №3 до Механического института граница по х/Н', '0820: от Механического института до Цветочной граница по х/В', '0830: от Цветочной до кольца Нижнего', '0840: от Цветочной до Кропоткина'] },
  9: { type: 'both', feeders: ['0940: от Заводоуправления до Полевой (опора №300)', '0950: от Полевой (опора 300) до ост. Монолитспецстрой', '0960: от ост. Монолитспецстрой (опора 355) до кольца Каустик'] },
  11: { type: 'both', feeders: ['1110: от Пархоменко до пр. им. Ленина', '1120: от Пархоменко до кинотеатра Родина', '1130: от Детского Центра (вкл к-цо Д.Центра) до ресторана Острова', '1150: от оп. 86 на Голубинском уз-ке, граница по м-ту трамвая № 1', '1160: резерв фид. 2250 и Д-21'] },
  12: { type: 'both', feeders: ['1210: от больницы Ильича до п/ст №12', '1220: от п/ст №12 до Шурухина (вкл. кольцо 12 школы)', '1230: от больницы Ильича до п/ст №12', '1240: от п/ст №12 до кольца ВГТЗ (вкл. кольцо)'] },
  13: { type: 'both', feeders: ['1310: от Пражской до п/ст №13 ЦПКО', '1320: от п/ст №13 до Центрального стадиона', '1330: от Северного портала до кольца 7 Гвардейской', '1340: от Северного портала до пл. Ленина ПК-111 х/ВГТЗ (тоннель)', '1350: от Северного портала до пл. Ленина ПК-111 х/Чекистов (тоннель)', '1360: от Северного портала до Центрального стадиона'] },
  14: { type: 'both', feeders: ['1410: от Интернациональной до Чебышева', '1420: от Чебышева до п/ст №14 (35 Гвардейская)', '1430: от п/ст №14 (35 Гвардейская) до Рембыттехники', '1440: от Рембыттехники до Обувной фабрики', '1450: Резерв'] },
  15: { type: 'both', feeders: ['1510: от Агентства воздушных сообщений Самарского разъезда', '1530: от Центра детского творчества до Землячки', '1540: от Землячки до комплекса Русь (вкл. переезд, мост)'] },
  16: { type: 'both', feeders: ['1630: от комплекса Русь до п/ст №16 ЖБИ', '1640: от п/ст №16 ЖБИ до 18 поликлиники', '1650: резерв фидеров 1630, 1640, 2920, 2930'] },
  17: { type: 'both', feeders: ['1710: от Вокзала (вкл. кольцо Вокзала) до Библиотеки им. Горького', '1720: от Библиотеки им. Горького до ул. Гагарина по 12 маршруту', '1730: от ул. Гагарина до Пражской (вкл. кольцо Гагарина)', '1740: от Порт-Сайда до ост. Комсомольская'] },
  18: { type: 'both', feeders: ['1810: от кольца Титова (вкл. кольцо Титова) до Ватутина', '1820: от Ватутина до Ополченской (вкл. кольцо Ополченской)'] },
  19: { type: 'both', feeders: ['1910: от Кропоткина до Универсама (вкл. кольцо Новая Спартановка)', '1920: от Универсама до кольца Спартановки'] },
  20: { type: 'tram', feeders: ['2010: от Тюрьмы до Рокоссовского', '2020: от Рокоссовского до Областной больницы', '2030: от Областной больницы до школы 82', '2040: от школы 82 до оп. 199', '2050: от оп.199 до кольца 36 школа', '2060: от п/ст №20 до Чапаева', 'Д-21: трамвайное депо №2', 'Д-22: трамвайное депо №2 – верхний веер'] },
  22: { type: 'both', feeders: ['2220: от Ростовской до Елецкой', '2230: от Елецкой до Буханцева и по м-ту № 3 трамвая', '2240: от Буханцева до Вагонного депо', '2250: от оп.13 на Голубинском уз-ке до Ростовской', '2260: от Симбирской до Баррикадной', '2210: резерв фид.2240'] },
  23: { type: 'trolley', feeders: ['2310: от Шурухина до школы №3 (пл. Дзержинского)', '2320: от кинотеатра Старт до школы №3', '2330: от Ополченской до кинотеатра Старт'] },
  24: { type: 'trolley', feeders: ['2410: от 33 школы до п/ст №24', '2420: резерв фидера 2410', '2430: резерв фидера 2410', '2440: от п/ст №24 до Микрохирургии глаза', '2450: от МХГ до кольца БСП'] },
  26: { type: 'both', feeders: ['2630: от Бульвара Энгельса до к-ца Судоверфи', '2640: от Бульвара Энгельса до канала Ленина', '2650: от канала Ленина до Марийской'] },
  27: { type: 'trolley', feeders: ['2710: от Пр. Жукова до п/ст №27 127 квартал', '2720: от п/ст №27 127 квартал до Симонова', '2730: от Симонова до 33 школы', '2740: резерв фид.2710, 2720, 2730'] },
  28: { type: 'both', feeders: ['2810: от кинотеатра Родина до Иртышской', '2820: от Иртышской до школы №43', '2830: от Чапаева до пр. Жукова', '2840: от пр. Жукова до Двинской оп.84,85', '2850: от Двинской до Иртышской', '2860: От Иртышской до Газоаппарата'] },
  29: { type: 'both', feeders: ['2910: Резерв фид 1640', '2920: от поликлиники 18 до молодежного центра России', '2930: от молодежного центра России до Лицея №7', '2940: от Лицея №7 до кольца Жилгородка'] },
  35: { type: 'both', feeders: ['3510: От ул.Краснознаменской до ул.Профсоюзной', '3520: От ул. Профсоюзной до ТЮЗа', '35100/3504: Подъездная технологическая линия троллейбуса по ул.Циолковского', '3530: Ул.Р.Крестьянская – к-цо Ким', '3540: по ходу на ВГТЗ ст.Профсоюзная до СП-2', '3550: по ходу на Ельшанку СП-2 ст.Профсоюзная', '3560: по ходу на ВГТЗ от ПК 144+86 до ст.Профсоюзная', '3570: по ходу на Ельшанку от ст.Профсоюзная до ПК 144+80', '3580: по ходу на ВГТЗ от ст.ТЮЗ до ПК 144+86', '3590: по ходу на Ельшанку от ПК 144 +80 до ПК 150+20'] },
  36: { type: 'both', feeders: ['3610: От ТЮЗа до ф-ки «Царица»', '3620: Резерв фид 3610 и 3630', '3630: От ф-ки «Царица» до к-ца Куйбышева', '3640: по ходу на ВГТЗ от ПК 158+10 до ст.ТЮЗ', '3650: по ходу на Ельшанку от ст. ТЮЗ до ПК 158+10', '3660: по ходу на ВГТЗ от ПК 164+06 за ст.Ельшанка', '3670: по ходу на Ельшанку от ПК 158+10 до ст. Ельшанка', '3680: по ходу на ВГТЗ ст. Ельшанка', '3690: В резерве'] },
  55: { type: 'both', feeders: ['5510: от Лавровой до остановки 9-я больница', '5520: от остановки 9-я больница до депо №6'] },
  56: { type: 'both', feeders: ['5610: от Закавказской (включая кольцо Закавказской) до п/ст №56', '5620: от п/ст №56 до школы №107', '5630: от школы №107 до Лавровой'] },
  57: { type: 'both', feeders: ['5710: от Университета до завода «Электронмаш»', '5720: от завода «Электронмаш» до п/ст 57', '5730: от п/ст 57 до Руднева', '5740: от Руднева до Закавказской'] },
  58: { type: 'tram', feeders: ['5820: от к-ца Обувной ф-ки до п/ст 58', '5830: от п/ст 58 до Госуниверситета'] }
};

const sampleNodes: Node[] = Object.entries(tpData).map(([num, data], index) => {
  const isTram = data.type === 'tram';
  const isTrolley = data.type === 'trolley';
  const isBoth = data.type === 'both';
  return {
    id: `tp-${num}`,
    type: 'substation',
    position: { x: 200 + (index % 6) * 200, y: 150 + Math.floor(index / 6) * 200 },
    data: {
      kind: 'substation', label: num, network: data.type,
      hasTram: isTram || isBoth, hasTrolley: isTrolley || isBoth,
      feederCount: data.feeders.length, feeders: data.feeders,
    } as any
  };
});

const sampleEdges: Edge[] = [];

function AppInner() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [admin, setAdmin] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'tram' | 'trolley'>('all');
  const [showLabels, setShowLabels] = useState(true);
  const [modalNode, setModalNode] = useState<Node | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [customLines, setCustomLines] = useState<{ x: number, y: number }[][]>([]);
  const [currentLine, setCurrentLine] = useState<{ x: number, y: number }[]>([]);

  // ИСТОРИЯ: past (прошлое) и future (будущее для Redo)
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);

  const fileRef = useRef<HTMLInputElement>(null);
  const { screenToFlowPosition, setCenter } = useReactFlow();

  useEffect(() => {
    loadSchema().then((s) => {
      if (s && s.nodes?.length) { 
        setNodes(s.nodes); setEdges(s.edges); if (s.customLines) setCustomLines(s.customLines);
      } else { 
        setNodes(sampleNodes); setEdges(sampleEdges); 
      }
      setLoaded(true);
    });
  }, [setNodes, setEdges]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => saveSchema({ nodes, edges, customLines }), 500);
    return () => clearTimeout(t);
  }, [nodes, edges, customLines, loaded]);

  // Функция создания снимка
  const takeSnapshot = () => {
    const snapshot = JSON.stringify({ nodes, edges, customLines });
    setPast(prev => {
      const newPast = [...prev, snapshot];
      if (newPast.length > 50) return newPast.slice(1);
      return newPast;
    });
    setFuture([]); // Очищаем redo при новом действии
  };

  const undo = () => {
    if (past.length === 0) return;
    const currentSnapshot = JSON.stringify({ nodes, edges, customLines });
    const previousSnapshot = past[past.length - 1];
    
    const parsed = JSON.parse(previousSnapshot);
    setNodes(parsed.nodes);
    setEdges(parsed.edges);
    setCustomLines(parsed.customLines);
    
    setPast(prev => prev.slice(0, -1));
    setFuture(prev => [...prev, currentSnapshot]);
  };

  const redo = () => {
    if (future.length === 0) return;
    const currentSnapshot = JSON.stringify({ nodes, edges, customLines });
    const nextSnapshot = future[future.length - 1];
    
    const parsed = JSON.parse(nextSnapshot);
    setNodes(parsed.nodes);
    setEdges(parsed.edges);
    setCustomLines(parsed.customLines);
    
    setFuture(prev => prev.slice(0, -1));
    setPast(prev => [...prev, currentSnapshot]);
  };

  const onConnect = useCallback((c: Connection) => {
    takeSnapshot();
    setEdges((eds) => addEdge({ ...c, type: 'smoothstep', data: { network: 'both' } }, eds));
  }, [setEdges, nodes, edges, customLines]);

  const addNode = (kind: NodeKind) => {
    takeSnapshot();
    const id = nanoid(8);
    const newNode: Node = {
      id, type: kind,
      position: { x: 150 + Math.random() * 300, y: 150 + Math.random() * 300 },
      data: { ...defaultData[kind], label: String(nodes.length + 1) } as any,
    };
    setNodes((ns) => [...ns, newNode]);
    setSelected(id);
  };

  const deleteNode = (id: string) => {
    takeSnapshot();
    setNodes((ns) => ns.filter((n) => n.id !== id));
    setEdges((es) => es.filter((e) => e.source !== id && e.target !== id));
    setSelected(null);
  };

  const visibleNodes = useMemo(() => {
    if (filter === 'all') return nodes;
    return nodes.filter((n) => {
      const net = (n.data as AppNodeData).network;
      return net === 'both' || net === filter;
    });
  }, [nodes, filter]);

  const visibleEdges = useMemo(() => {
    const filtered = filter === 'all' ? edges : edges.filter((e) => {
      const net = ((e.data as any)?.network as Network) || 'both';
      return net === 'both' || net === filter;
    });
    return filtered.map((e) => {
      const net = (((e.data as any)?.network as Network) || 'both');
      return { ...e, style: { stroke: NET_COLORS[net], strokeWidth: 2, ...(e.style || {}) } };
    });
  }, [edges, filter]);

  const selectedNode = nodes.find((n) => n.id === selected);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return nodes.filter(n => {
      const d = n.data as AppNodeData;
      const textToSearch = `${d.label} ${d.kind === 'substation' ? 'ТП' : ''}`.toLowerCase();
      return textToSearch.includes(q);
    }).slice(0, 5);
  }, [nodes, searchQuery]);

  const handleSearchSelect = (node: Node) => {
    setFilter('all');
    setCenter(node.position.x + 40, node.position.y + 40, { zoom: 1.5, duration: 800 });
    setSelected(node.id);
    setModalNode(node);
    setSearchQuery('');
  };

  const updateNodeData = (id: string, patch: any) => {
    setNodes((ns) => ns.map((n) => n.id === id ? { ...n, data: { ...n.data, ...patch } } : n));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ nodes, edges, customLines }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ks-schema-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click(); URL.revokeObjectURL(url);
  };
  
  const importJson = async (file: File) => {
    try {
      const txt = await file.text();
      const data = JSON.parse(txt);
      if (Array.isArray(data.nodes) && Array.isArray(data.edges)) {
        takeSnapshot();
        setNodes(data.nodes); setEdges(data.edges); setSelected(null);
        if (data.customLines) setCustomLines(data.customLines);
        alert('Загружено объектов: ' + data.nodes.length);
      } else alert('Неверный формат файла');
    } catch { alert('Ошибка чтения файла'); }
  };

  return (
    <div className="app">
      <div className="toolbar">
        <strong>Схема КС</strong>
        
        <div style={{ position: 'relative', marginLeft: '10px' }}>
          <input
            type="text" placeholder="Поиск (например, 35)..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            style={{ padding: '5px 10px', borderRadius: '4px', border: 'none', width: '180px', color: '#333' }}
          />
          {searchResults.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', background: 'white', color: '#333', borderRadius: '4px', boxShadow: '0 4px 6px rgba(0,0,0,0.2)', marginTop: '4px', zIndex: 1000 }}>
              {searchResults.map((n) => (
                <div key={n.id} onClick={() => handleSearchSelect(n)} style={{ padding: '8px 10px', cursor: 'pointer', borderBottom: '1px solid #eee', fontSize: '13px' }}>
                  <strong>{n.data.kind === 'substation' ? 'ТП' : ''} {String(n.data.label || '')}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="toggle">
          <input type="checkbox" checked={admin} onChange={(e) => setAdmin(e.target.checked)} />
          Админ
        </label>
        <label className="toggle">
          <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
          Подписи
        </label>
        <span>Фильтр:</span>
        <select value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="all">Всё</option>
          <option value="tram">Трамвай</option>
          <option value="trolley">Троллейбус</option>
        </select>

        {admin && (
          <>
            {/* Кнопки Отмены и Возврата */}
            <div style={{ display: 'flex', gap: '4px', marginLeft: '10px' }}>
              <button 
                onClick={undo} 
                disabled={past.length === 0}
                style={{ background: past.length > 0 ? '#e67e22' : '#7f8c8d', opacity: past.length > 0 ? 1 : 0.5 }}
              >
                ↶ Отменить ({past.length})
              </button>
              <button 
                onClick={redo} 
                disabled={future.length === 0}
                style={{ background: future.length > 0 ? '#27ae60' : '#7f8c8d', opacity: future.length > 0 ? 1 : 0.5 }}
              >
                ↷ Вернуть ({future.length})
              </button>
            </div>
            
            <button onClick={() => addNode('substation')}>+ ТП</button>
            <button onClick={() => addNode('rdz')}>+ РДЗ</button>
            <button onClick={() => addNode('si')}>+ СИ</button>
            <button onClick={() => addNode('junction')}>+ Узел</button>
            
            <button 
              onClick={() => {
                if (isDrawing && currentLine.length > 1) {
                  takeSnapshot();
                  setCustomLines([...customLines, currentLine]);
                }
                setIsDrawing(!isDrawing);
                setCurrentLine([]);
              }}
              style={{ background: isDrawing ? '#e67e22' : '#34495e' }}
            >
              {isDrawing ? 'Закончить линию' : '✏️ Рисовать'}
            </button>
          </>
        )}
        <span style={{ flex: 1 }} />
        <button onClick={exportJson}>Экспорт</button>
        <button onClick={() => fileRef.current?.click()}>Импорт</button>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
      </div>

      <div className="canvas" style={{ position: 'relative', overflow: 'hidden' }}>
        <MapBackground filter={filter} showLabels={showLabels} customLines={customLines} currentLine={currentLine} />
        
        <ReactFlow
          nodes={visibleNodes}
          edges={visibleEdges}
          onNodesChange={admin ? onNodesChange : undefined}
          onEdgesChange={admin ? onEdgesChange : undefined}
          onConnect={admin ? onConnect : undefined}
          onNodeClick={(_, n) => {
            setSelected(n.id);
            setModalNode(n);
          }}
          // ВАЖНО: Сохраняем историю ПЕРЕД перетаскиванием
          onNodeDragStart={admin ? takeSnapshot : undefined}
          onPaneClick={(e) => {
            if (!isDrawing) {
              setSelected(null);
              return;
            }
            const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
            setCurrentLine((prev) => [...prev, pos]);
          }}
          nodeTypes={nodeTypes}
          nodesDraggable={admin}
          nodesConnectable={admin}
          elementsSelectable
          connectionMode={ConnectionMode.Loose}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      </div>

      {selectedNode && admin && (
        <Sidebar
          node={selectedNode}
          admin={admin}
          onChange={(patch: any) => updateNodeData(selectedNode.id, patch)}
          onDelete={() => deleteNode(selectedNode.id)}
          onClose={() => setSelected(null)}
        />
      )}

      <InfoModal node={modalNode} onClose={() => setModalNode(null)} />
    </div>
  );
}

function Sidebar({ node, admin, onChange, onDelete, onClose }: {
  node: Node; admin: boolean; onChange: (p: any) => void; onDelete: () => void; onClose: () => void;
}) {
  const d = node.data as AppNodeData;
  const isSwitch = d.kind === 'rdz' || d.kind === 'si';
  const isSub = d.kind === 'substation';
  return (
    <div className="sidebar">
      <button className="close" onClick={onClose}>×</button>
      <h3>
        {d.kind === 'substation' && 'Тяговая подстанция'}
        {d.kind === 'rdz' && 'Разъединитель РДЗ'}
        {d.kind === 'si' && 'Секционный изолятор'}
        {d.kind === 'junction' && 'Узел схемы'}
      </h3>
      <label>Название
        <input value={d.label} disabled={!admin} onChange={(e) => onChange({ label: e.target.value })} />
      </label>
      <label>Сеть
        <select value={d.network} disabled={!admin || isSub} onChange={(e) => onChange({ network: e.target.value })}>
          <option value="tram">Трамвай</option>
          <option value="trolley">Троллейбус</option>
          <option value="both">Обе</option>
        </select>
      </label>
      {isSwitch && (
        <label>Состояние
          <select value={(d as any).state} disabled={!admin} onChange={(e) => onChange({ state: e.target.value })}>
            <option value="on">Включён</option>
            <option value="off">Отключён</option>
          </select>
        </label>
      )}
      {isSub && (
        <>
          <label><input type="checkbox" checked={(d as any).hasTram} disabled={!admin}
            onChange={(e) => onChange({ hasTram: e.target.checked })} /> Трамвайные фидеры</label>
          <label><input type="checkbox" checked={(d as any).hasTrolley} disabled={!admin}
            onChange={(e) => onChange({ hasTrolley: e.target.checked })} /> Троллейбусные фидеры</label>
          <label>Кол-во фидеров
            <input type="number" min={0} value={(d as any).feederCount} disabled={!admin}
              onChange={(e) => onChange({ feederCount: +e.target.value })} />
          </label>
        </>
      )}
      <label>Заметки
        <textarea rows={3} value={d.notes || ''} disabled={!admin}
          onChange={(e) => onChange({ notes: e.target.value })} />
      </label>
      {admin && <button className="danger" onClick={onDelete}>Удалить объект</button>}
    </div>
  );
}

export default function App() {
  return <ReactFlowProvider><AppInner /></ReactFlowProvider>;
}