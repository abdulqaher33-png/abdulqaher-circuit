import React from 'react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { inferBrandFromType, PLC_BRAND_INFO } from '../engine/plcEngine';
import { CircuitComponent, ComponentSimRuntime, InteractiveStates } from '../types/circuit';

interface SchematicSymbolProps {
  component: CircuitComponent;
  runtime?: ComponentSimRuntime;
  interactive?: InteractiveStates;
  simRunning?: boolean;
  isExport?: boolean;
}

const LAMP_FILL: Record<string, { on: string; stroke: string }> = {
  green: { on: '#10b981', stroke: '#059669' },
  red: { on: '#ef4444', stroke: '#dc2626' },
  amber: { on: '#f59e0b', stroke: '#d97706' },
  blue: { on: '#0ea5e9', stroke: '#0284c7' },
};

export const SchematicSymbol: React.FC<SchematicSymbolProps> = ({
  component,
  runtime,
  interactive,
  simRunning = false,
  isExport = false,
}) => {
  const def = COMPONENT_CATALOG[component.type];
  const energized = simRunning && Boolean(runtime?.energized);
  const active = simRunning && Boolean(runtime?.active);

  const activeStroke = '#0284c7';
  const liveAmber = '#d97706';
  const dangerRed = '#dc2626';
  const okEmerald = '#059669';

  const ink = isExport ? '#000000' : 'currentColor';
  const mutedInk = isExport ? '#1e293b' : '#64748b';

  const renderBody = () => {
    switch (component.type) {
      case 'supply_3ph': {
        const cols = [
          { id: 'L1', x: -80, c: '#b45309' },
          { id: 'L2', x: -40, c: '#0284c7' },
          { id: 'L3', x: 0, c: '#7c3aed' },
          { id: 'N', x: 40, c: '#2563eb' },
          { id: 'PE', x: 80, c: '#16a34a' },
        ];
        return (
          <g>
            <rect
              x={-96}
              y={-28}
              width={192}
              height={44}
              rx={4}
              fill={isExport ? '#f8fafc' : 'rgba(148,163,184,0.1)'}
              stroke={ink}
              strokeWidth={1.6}
            />
            <text
              x={0}
              y={-10}
              textAnchor="middle"
              fontSize={10}
              fontWeight={600}
              fill={ink}
            >
              3~ 380V / 50Hz
            </text>
            {cols.map((col) => (
              <g key={col.id}>
                <line x1={col.x} y1={16} x2={col.x} y2={40} stroke={col.c} strokeWidth={2} />
                <circle cx={col.x} cy={14} r={3.5} fill={col.c} />
                <text
                  x={col.x}
                  y={5}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={600}
                  fill={col.c}
                >
                  {col.id}
                </text>
              </g>
            ))}
          </g>
        );
      }

      case 'supply_1ph': {
        const cols = [
          { id: 'L', x: -40, c: '#dc2626' },
          { id: 'N', x: 0, c: '#2563eb' },
          { id: 'PE', x: 40, c: '#16a34a' },
        ];
        return (
          <g>
            <rect
              x={-56}
              y={-28}
              width={112}
              height={44}
              rx={4}
              fill={isExport ? '#f8fafc' : 'rgba(148,163,184,0.1)'}
              stroke={ink}
              strokeWidth={1.6}
            />
            <text x={0} y={-10} textAnchor="middle" fontSize={10} fontWeight={600} fill={ink}>
              1~ 220V AC
            </text>
            {cols.map((col) => (
              <g key={col.id}>
                <line x1={col.x} y1={16} x2={col.x} y2={40} stroke={col.c} strokeWidth={2} />
                <circle cx={col.x} cy={14} r={3.5} fill={col.c} />
                <text
                  x={col.x}
                  y={5}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={600}
                  fill={col.c}
                >
                  {col.id}
                </text>
              </g>
            ))}
          </g>
        );
      }

      case 'supply_dc24': {
        return (
          <g>
            <rect
              x={-36}
              y={-28}
              width={72}
              height={44}
              rx={4}
              fill={isExport ? '#f8fafc' : 'rgba(148,163,184,0.1)'}
              stroke={ink}
              strokeWidth={1.6}
            />
            <text x={0} y={-10} textAnchor="middle" fontSize={10} fontWeight={600} fill={ink}>
              24V DC
            </text>
            <line x1={-20} y1={16} x2={-20} y2={40} stroke="#dc2626" strokeWidth={2} />
            <text x={-20} y={6} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} fill="#dc2626">
              +24
            </text>
            <line x1={20} y1={16} x2={20} y2={40} stroke="#2563eb" strokeWidth={2} />
            <text x={20} y={6} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} fill="#2563eb">
              0V
            </text>
          </g>
        );
      }

      case 'supply_dc12': {
        return (
          <g>
            <rect
              x={-36}
              y={-28}
              width={72}
              height={44}
              rx={4}
              fill={isExport ? '#f8fafc' : 'rgba(148,163,184,0.1)'}
              stroke={ink}
              strokeWidth={1.6}
            />
            <text x={0} y={-10} textAnchor="middle" fontSize={10} fontWeight={600} fill={ink}>
              12V DC
            </text>
            <line x1={-20} y1={16} x2={-20} y2={40} stroke="#ea580c" strokeWidth={2} />
            <text x={-20} y={6} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} fill="#ea580c">
              +12
            </text>
            <line x1={20} y1={16} x2={20} y2={40} stroke="#0284c7" strokeWidth={2} />
            <text x={20} y={6} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} fill="#0284c7">
              0V
            </text>
          </g>
        );
      }

      case 'supply_dc48': {
        return (
          <g>
            <rect
              x={-60}
              y={-28}
              width={120}
              height={44}
              rx={4}
              fill={isExport ? '#f8fafc' : 'rgba(234,88,12,0.08)'}
              stroke={ink}
              strokeWidth={1.8}
            />
            {/* Battery IEC cell lines in middle */}
            <line x1={-12} y1={-12} x2={-12} y2={12} stroke={ink} strokeWidth={2.5} />
            <line x1={-4} y1={-6} x2={-4} y2={6} stroke={ink} strokeWidth={1.2} />
            <line x1={4} y1={-12} x2={4} y2={12} stroke={ink} strokeWidth={2.5} />
            <line x1={12} y1={-6} x2={12} y2={6} stroke={ink} strokeWidth={1.2} />
            <text x={0} y={-16} textAnchor="middle" fontSize={8} fontWeight={700} fill={ink}>
              48V DC BATTERY
            </text>
            <line x1={-35} y1={16} x2={-35} y2={40} stroke="#dc2626" strokeWidth={2} />
            <text x={-35} y={6} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#dc2626">
              +48V
            </text>
            <line x1={35} y1={16} x2={35} y2={40} stroke="#18181b" strokeWidth={2} />
            <text x={35} y={6} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              -0V
            </text>
          </g>
        );
      }

      case 'mcb_3p': {
        const autoTripped = simRunning && Boolean(interactive?.trippedAuto?.[component.id]);
        const isClosed = simRunning
          ? interactive?.switches[component.id] !== false && !autoTripped
          : component.props.initialOn !== false;
        const xs = [-40, 0, 40];
        return (
          <g>
            <line x1={-46} y1={0} x2={40} y2={0} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="3 3" />
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-16} stroke={ink} strokeWidth={1.8} />
                <line x1={x} y1={16} x2={x} y2={40} stroke={ink} strokeWidth={1.8} />
                <line x1={x - 4} y1={-20} x2={x + 4} y2={-12} stroke={ink} strokeWidth={1.6} />
                <line x1={x - 4} y1={-12} x2={x + 4} y2={-20} stroke={ink} strokeWidth={1.6} />
                <circle cx={x} cy={16} r={2.2} fill={ink} />
                <line
                  x1={x}
                  y1={16}
                  x2={isClosed ? x : x - 13}
                  y2={-15}
                  stroke={isClosed ? okEmerald : dangerRed}
                  strokeWidth={2.2}
                />
              </g>
            ))}
            {simRunning && (
              <text x={0} y={-28} textAnchor="middle" fontSize={8} fontWeight={700} fill={isClosed ? okEmerald : dangerRed}>
                {autoTripped ? 'TRIP!' : isClosed ? 'ON' : 'OFF'}
              </text>
            )}
          </g>
        );
      }

      case 'mcb_1p': {
        const autoTripped = simRunning && Boolean(interactive?.trippedAuto?.[component.id]);
        const isClosed = simRunning
          ? interactive?.switches[component.id] !== false && !autoTripped
          : component.props.initialOn !== false;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={-4} y1={-20} x2={4} y2={-12} stroke={ink} strokeWidth={1.6} />
            <line x1={-4} y1={-12} x2={4} y2={-20} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={16} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={16}
              x2={isClosed ? 0 : -14}
              y2={-15}
              stroke={isClosed ? okEmerald : dangerRed}
              strokeWidth={2.2}
            />
          </g>
        );
      }

      case 'fuse': {
        const blown =
          simRunning &&
          (Boolean(interactive?.trippedManual[component.id]) ||
            Boolean(interactive?.trippedAuto?.[component.id]));
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={40} stroke={blown ? dangerRed : ink} strokeWidth={1.6} strokeDasharray={blown ? '3 3' : undefined} />
            <rect
              x={-9}
              y={-18}
              width={18}
              height={36}
              fill={isExport ? '#ffffff' : 'rgba(255,255,255,0.06)'}
              stroke={blown ? dangerRed : ink}
              strokeWidth={1.8}
            />
            {!blown ? (
              <line x1={0} y1={-18} x2={0} y2={18} stroke={ink} strokeWidth={1.8} />
            ) : (
              <text x={0} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill={dangerRed}>
                ✕
              </text>
            )}
          </g>
        );
      }

      case 'overload_power': {
        const tripped = simRunning && runtime?.fault === 'overload_tripped';
        const xs = [-40, 0, 40];
        return (
          <g>
            <line x1={-46} y1={0} x2={40} y2={0} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="3 3" />
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-14} stroke={ink} strokeWidth={1.8} />
                <polyline
                  points={`${x},-14 ${x - 7},-14 ${x - 7},0 ${x + 7},0 ${x + 7},14 ${x},14`}
                  fill="none"
                  stroke={tripped ? dangerRed : energized ? liveAmber : ink}
                  strokeWidth={1.8}
                />
                <line x1={x} y1={14} x2={x} y2={40} stroke={ink} strokeWidth={1.8} />
              </g>
            ))}
            {tripped && (
              <rect x={-26} y={-10} width={52} height={18} rx={3} fill={dangerRed} />
            )}
            {tripped && (
              <text x={0} y={2} textAnchor="middle" fontSize={9} fontWeight={700} fill="#ffffff">
                TRIP!
              </text>
            )}
          </g>
        );
      }

      case 'overload_nc': {
        const closed = simRunning ? Boolean(runtime?.active) : true;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={closed ? 5 : -13}
              y2={-15}
              stroke={closed ? ink : dangerRed}
              strokeWidth={2.1}
            />
            <polyline points="-18,-6 -12,-6 -12,4 -6,4" fill="none" stroke={closed ? mutedInk : dangerRed} strokeWidth={1.4} />
          </g>
        );
      }

      case 'overload_no': {
        const closed = simRunning ? Boolean(runtime?.active) : false;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={closed ? 0 : -13}
              y2={-14}
              stroke={closed ? liveAmber : ink}
              strokeWidth={2.1}
            />
            <polyline points="-18,-6 -12,-6 -12,4 -6,4" fill="none" stroke={closed ? liveAmber : mutedInk} strokeWidth={1.4} />
          </g>
        );
      }

      case 'contactor_poles': {
        const closed = active;
        const xs = [-40, 0, 40];
        return (
          <g>
            <line x1={-48} y1={0} x2={40} y2={0} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="3 3" />
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-14} stroke={ink} strokeWidth={1.8} />
                <line x1={x} y1={14} x2={x} y2={40} stroke={ink} strokeWidth={1.8} />
                <circle cx={x} cy={-14} r={2} fill={ink} />
                <circle cx={x} cy={14} r={2} fill={ink} />
                <line
                  x1={x}
                  y1={14}
                  x2={closed ? x : x - 12}
                  y2={-14}
                  stroke={closed ? activeStroke : ink}
                  strokeWidth={2.2}
                />
              </g>
            ))}
          </g>
        );
      }

      case 'contactor_coil':
      case 'relay_coil': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-20}
              y={-16}
              width={40}
              height={32}
              rx={2}
              fill={energized ? 'rgba(2, 132, 199, 0.22)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized ? activeStroke : ink}
              strokeWidth={2}
            />
            {component.type === 'relay_coil' && (
              <line x1={-20} y1={16} x2={20} y2={-16} stroke={energized ? activeStroke : ink} strokeWidth={1.2} opacity={0.6} />
            )}
            <text
              x={0}
              y={4}
              textAnchor="middle"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              fill={energized ? activeStroke : mutedInk}
            >
              {component.type === 'contactor_coil' ? 'COIL' : 'KA'}
            </text>
          </g>
        );
      }

      case 'aux_no': {
        const closed = simRunning ? Boolean(runtime?.active) : false;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={closed ? 0 : -13}
              y2={-14}
              stroke={closed ? activeStroke : ink}
              strokeWidth={2.2}
            />
          </g>
        );
      }

      case 'aux_nc': {
        const closed = simRunning ? Boolean(runtime?.active) : true;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={closed ? 5 : -13}
              y2={-14}
              stroke={closed ? ink : liveAmber}
              strokeWidth={2.2}
            />
          </g>
        );
      }

      case 'timer_on':
      case 'timer_off': {
        const delay = component.props.delaySeconds ?? 4;
        const elapsed = runtime?.elapsedSeconds ?? 0;
        const pct = Math.min(1, elapsed / Math.max(0.1, delay));
        const isOnType = component.type === 'timer_on';
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-22}
              y={-18}
              width={44}
              height={36}
              rx={2}
              fill={active ? 'rgba(16,185,129,0.2)' : energized ? 'rgba(245,158,11,0.18)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? okEmerald : energized ? liveAmber : ink}
              strokeWidth={2}
            />
            {/* IEC Timer X box */}
            <rect
              x={-22}
              y={-18}
              width={12}
              height={36}
              fill={isOnType ? (energized ? liveAmber : 'rgba(148,163,184,0.2)') : 'transparent'}
              stroke={ink}
              strokeWidth={1.4}
            />
            {isOnType ? (
              <>
                <line x1={-22} y1={-18} x2={-10} y2={18} stroke={ink} strokeWidth={1.2} />
                <line x1={-10} y1={-18} x2={-22} y2={18} stroke={ink} strokeWidth={1.2} />
              </>
            ) : (
              <rect x={-22} y={-18} width={12} height={36} fill={ink} opacity={0.75} />
            )}
            <text x={6} y={-2} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              {isOnType ? 'TON' : 'TOF'}
            </text>
            <text x={6} y={10} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fill={active ? okEmerald : mutedInk}>
              {simRunning ? `${elapsed.toFixed(1)}s` : `${delay}s`}
            </text>
            {simRunning && (energized || (!isOnType && active)) && (
              <rect x={-10} y={15} width={32 * pct} height={3} fill={active ? okEmerald : liveAmber} />
            )}
          </g>
        );
      }

      case 'timer_no': {
        const closed = simRunning ? Boolean(runtime?.active) : false;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 0 : -13} y2={-14} stroke={closed ? okEmerald : ink} strokeWidth={2.2} />
            {/* IEC Timer parachute arc */}
            <path d="M -15 -4 A 8 8 0 0 1 -15 8" fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={-11} y1={2} x2={closed ? -2 : -7} y2={2} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="2 2" />
          </g>
        );
      }

      case 'timer_nc': {
        const closed = simRunning ? Boolean(runtime?.active) : true;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 5 : -13} y2={-14} stroke={closed ? ink : liveAmber} strokeWidth={2.2} />
            <path d="M -15 -4 A 8 8 0 0 1 -15 8" fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={-11} y1={2} x2={-4} y2={2} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="2 2" />
          </g>
        );
      }

      case 'motor_3ph': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 12;
        const running = energized && runtime?.direction !== 'none';
        const dirClass =
          spinning && !isExport
            ? runtime?.direction === 'ccw'
              ? 'animate-motor-ccw'
              : 'animate-motor-cw'
            : '';
        const fault = simRunning && runtime?.fault;
        return (
          <g>
            <line x1={-40} y1={-40} x2={-18} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={-40} x2={18} y2={-16} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={4}
              r={26}
              fill={running ? 'rgba(16,185,129,0.14)' : fault ? 'rgba(239,68,68,0.15)' : isExport ? '#ffffff' : 'rgba(148,163,184,0.08)'}
              stroke={fault ? dangerRed : running ? okEmerald : ink}
              strokeWidth={2}
            />
            {spinning && (
              <g style={{ transformOrigin: '0px 4px' }} className={dirClass}>
                <line x1={0} y1={-16} x2={0} y2={24} stroke={okEmerald} strokeWidth={1.6} opacity={0.45} />
                <line x1={-20} y1={4} x2={20} y2={4} stroke={okEmerald} strokeWidth={1.6} opacity={0.45} />
              </g>
            )}
            <text x={0} y={5} textAnchor="middle" fontSize={12} fontWeight={700} fill={running ? okEmerald : ink}>
              M
            </text>
            <text x={0} y={18} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              3~
            </text>
            {simRunning && (running || rpm > 0) && (
              <text x={0} y={40} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={running ? okEmerald : mutedInk}>
                {rpm} RPM · {runtime?.currentAmps ?? 0}A
              </text>
            )}
            {fault && (
              <text x={0} y={40} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={dangerRed}>
                فقدان طور!
              </text>
            )}
          </g>
        );
      }

      case 'motor_3ph_sd': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 12;
        const running = energized && runtime?.direction !== 'none';
        const mode = runtime?.windingMode;
        const dirClass = spinning && !isExport ? 'animate-motor-cw' : '';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-18} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={-40} x2={18} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={-40} y1={40} x2={-18} y2={18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={40} x2={0} y2={24} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={40} x2={18} y2={18} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={0}
              r={24}
              fill={running ? 'rgba(16,185,129,0.14)' : isExport ? '#ffffff' : 'rgba(148,163,184,0.08)'}
              stroke={running ? okEmerald : ink}
              strokeWidth={2}
            />
            {spinning && (
              <g style={{ transformOrigin: '0px 0px' }} className={dirClass}>
                <line x1={0} y1={-18} x2={0} y2={18} stroke={okEmerald} strokeWidth={1.6} opacity={0.45} />
                <line x1={-18} y1={0} x2={18} y2={0} stroke={okEmerald} strokeWidth={1.6} opacity={0.45} />
              </g>
            )}
            <text x={0} y={2} textAnchor="middle" fontSize={11} fontWeight={700} fill={running ? okEmerald : ink}>
              M 3~
            </text>
            <text x={0} y={14} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={running ? okEmerald : mutedInk}>
              {mode === 'star' ? 'Y نجمة' : mode === 'delta' ? 'Δ مثلث' : 'Y / Δ'}
            </text>
            {simRunning && (running || rpm > 0) && (
              <text x={0} y={36} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={running ? okEmerald : mutedInk}>
                {rpm} RPM · {runtime?.currentAmps ?? 0}A
              </text>
            )}
          </g>
        );
      }

      case 'motor_1ph': {
        const running = energized;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={22} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={0}
              r={22}
              fill={running ? 'rgba(16,185,129,0.15)' : isExport ? '#ffffff' : 'transparent'}
              stroke={running ? okEmerald : ink}
              strokeWidth={2}
            />
            {running && (
              <g style={{ transformOrigin: '0px 0px' }} className={isExport ? '' : 'animate-motor-cw'}>
                <line x1={-15} y1={0} x2={15} y2={0} stroke={okEmerald} strokeWidth={1.4} opacity={0.45} />
                <line x1={0} y1={-15} x2={0} y2={15} stroke={okEmerald} strokeWidth={1.4} opacity={0.45} />
              </g>
            )}
            <text x={0} y={2} textAnchor="middle" fontSize={11} fontWeight={700} fill={running ? okEmerald : ink}>
              M
            </text>
            <text x={0} y={13} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              1~
            </text>
          </g>
        );
      }

      case 'vfd_inverter': {
        const hz = simRunning ? runtime?.outputFreqHz ?? 0 : component.props.vfdFreqHz ?? 50;
        return (
          <g>
            <line x1={-40} y1={-60} x2={-40} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-60} x2={0} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={-60} x2={40} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={-40} y1={42} x2={-40} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={42} x2={0} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={42} x2={40} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={58} y1={-20} x2={80} y2={-20} stroke={ink} strokeWidth={1.6} />
            <line x1={58} y1={20} x2={80} y2={20} stroke={ink} strokeWidth={1.6} />
            <line x1={-80} y1={0} x2={-58} y2={0} stroke={ink} strokeWidth={1.6} />
            <rect
              x={-58}
              y={-42}
              width={116}
              height={84}
              rx={3}
              fill={active ? 'rgba(2,132,199,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? activeStroke : ink}
              strokeWidth={2}
            />
            <line x1={-58} y1={42} x2={58} y2={-42} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="3 2" />
            <text x={-26} y={-14} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>AC</text>
            <text x={26} y={24} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? activeStroke : ink}>AC~f</text>
            <text x={0} y={4} textAnchor="middle" fontSize={11} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? okEmerald : mutedInk}>
              {hz.toFixed(1)}Hz
            </text>
          </g>
        );
      }

      case 'servo_drive': {
        return (
          <g>
            <line x1={-40} y1={-60} x2={-40} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-60} x2={0} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={-60} x2={40} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={-60} y1={42} x2={-60} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={42} x2={-20} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={42} x2={20} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={60} y1={42} x2={60} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={64} y1={-20} x2={80} y2={-20} stroke={ink} strokeWidth={1.6} />
            <line x1={64} y1={20} x2={80} y2={20} stroke={ink} strokeWidth={1.6} />
            <rect
              x={-64}
              y={-42}
              width={128}
              height={84}
              rx={3}
              fill={active ? 'rgba(16,185,129,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? okEmerald : ink}
              strokeWidth={2}
            />
            <text x={0} y={-4} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? okEmerald : ink}>
              SERVO DRV
            </text>
            <text x={0} y={14} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              {simRunning && active ? `${runtime?.rpm ?? 0} RPM` : 'CLOSED LOOP'}
            </text>
          </g>
        );
      }

      case 'servo_motor': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        return (
          <g>
            <line x1={-60} y1={-40} x2={-18} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={-40} x2={-8} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-40} x2={8} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={60} y1={-40} x2={34} y2={-8} stroke={ink} strokeWidth={1.8} />
            <circle cx={-6} cy={4} r={22} fill={active ? 'rgba(2,132,199,0.14)' : isExport ? '#ffffff' : 'transparent'} stroke={active ? activeStroke : ink} strokeWidth={2} />
            <rect x={22} y={-8} width={22} height={24} rx={2} fill={isExport ? '#ffffff' : 'transparent'} stroke={ink} strokeWidth={1.6} />
            <text x={33} y={8} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>G</text>
            <text x={-6} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill={active ? activeStroke : ink}>M</text>
            <text x={-6} y={14} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>SRV</text>
            {simRunning && rpm > 0 && (
              <text x={0} y={37} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={activeStroke}>{rpm}RPM</text>
            )}
          </g>
        );
      }

      case 'stepper_driver': {
        return (
          <g>
            <line x1={-60} y1={-60} x2={-60} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={-60} x2={-20} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-60} x2={20} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={60} y1={-60} x2={60} y2={-42} stroke={ink} strokeWidth={1.8} />
            <line x1={64} y1={0} x2={80} y2={0} stroke={ink} strokeWidth={1.6} />
            <line x1={-60} y1={42} x2={-60} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={42} x2={-20} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={42} x2={20} y2={60} stroke={ink} strokeWidth={1.8} />
            <line x1={60} y1={42} x2={60} y2={60} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-64}
              y={-42}
              width={128}
              height={84}
              rx={3}
              fill={active ? 'rgba(16,185,129,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? okEmerald : ink}
              strokeWidth={2}
            />
            <text x={0} y={-2} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? okEmerald : ink}>
              STEPPER DRV
            </text>
            <text x={0} y={14} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              1/{component.props.microsteps ?? 8} · {component.props.pulseFreqHz ?? 1600}Hz
            </text>
          </g>
        );
      }

      case 'stepper_motor': {
        return (
          <g>
            <line x1={-60} y1={-40} x2={-20} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={-40} x2={-8} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-40} x2={8} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={60} y1={-40} x2={20} y2={-16} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={4} r={22} fill={active ? 'rgba(16,185,129,0.14)' : isExport ? '#ffffff' : 'transparent'} stroke={active ? okEmerald : ink} strokeWidth={2} />
            <text x={0} y={3} textAnchor="middle" fontSize={10} fontWeight={700} fill={active ? okEmerald : ink}>M</text>
            <text x={0} y={14} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>STEP</text>
          </g>
        );
      }

      case 'inductor_coil': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={20} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            {/* IEC 4-loop Inductor Coil + Iron Core */}
            <path
              d="M 0 -20 A 6 5 0 0 1 0 -10 A 6 5 0 0 1 0 0 A 6 5 0 0 1 0 10 A 6 5 0 0 1 0 20"
              fill="none"
              stroke={energized ? liveAmber : ink}
              strokeWidth={2}
            />
            <line x1={-9} y1={-18} x2={-9} y2={18} stroke={ink} strokeWidth={1.8} />
            <line x1={-13} y1={-18} x2={-13} y2={18} stroke={ink} strokeWidth={1.8} />
            <text x={16} y={4} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={mutedInk}>
              {component.props.inductanceMh ?? 10}mH
            </text>
          </g>
        );
      }

      case 'heater_1ph': {
        const temp = Math.round(runtime?.temperature ?? 25);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={20} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-16}
              y={-20}
              width={32}
              height={40}
              rx={3}
              fill={energized ? 'rgba(245,158,11,0.22)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized ? '#ea580c' : ink}
              strokeWidth={2}
            />
            <polyline
              points="-8,-14 8,-8 -8,-2 8,4 -8,10 8,16"
              fill="none"
              stroke={energized ? '#ea580c' : ink}
              strokeWidth={1.8}
            />
            {simRunning && (
              <text x={24} y={4} fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#ea580c' : mutedInk}>
                {temp}°C
              </text>
            )}
          </g>
        );
      }

      case 'heater_3ph': {
        const temp = Math.round(runtime?.temperature ?? 25);
        const xs = [-40, 0, 40];
        return (
          <g>
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-16} stroke={ink} strokeWidth={1.8} />
                <rect
                  x={x - 10}
                  y={-16}
                  width={20}
                  height={36}
                  rx={2}
                  fill={energized ? 'rgba(234,88,12,0.22)' : isExport ? '#ffffff' : 'transparent'}
                  stroke={energized ? '#ea580c' : ink}
                  strokeWidth={1.8}
                />
                <polyline
                  points={`${x - 5},-10 ${x + 5},-4 ${x - 5},2 ${x + 5},8 ${x - 5},14`}
                  fill="none"
                  stroke={energized ? '#ea580c' : ink}
                  strokeWidth={1.5}
                />
              </g>
            ))}
            <line x1={-40} y1={20} x2={-40} y2={28} stroke={ink} strokeWidth={1.6} />
            <line x1={0} y1={20} x2={0} y2={28} stroke={ink} strokeWidth={1.6} />
            <line x1={40} y1={20} x2={40} y2={28} stroke={ink} strokeWidth={1.6} />
            <line x1={-40} y1={28} x2={40} y2={28} stroke={ink} strokeWidth={1.8} />
            {simRunning && (
              <text x={0} y={40} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#ea580c' : mutedInk}>
                {temp}°C
              </text>
            )}
          </g>
        );
      }

      case 'pilot_lamp': {
        const colorKey = component.props.lampColor ?? 'green';
        const palette = LAMP_FILL[colorKey] ?? LAMP_FILL.green;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={0}
              r={18}
              fill={energized ? palette.on : isExport ? '#ffffff' : 'transparent'}
              fillOpacity={energized ? 0.35 : 1}
              stroke={energized ? palette.stroke : ink}
              strokeWidth={2}
            />
            {energized && <circle cx={0} cy={0} r={10} fill={palette.on} opacity={0.65} />}
            <line x1={-12.5} y1={-12.5} x2={12.5} y2={12.5} stroke={energized ? palette.stroke : ink} strokeWidth={1.6} />
            <line x1={12.5} y1={-12.5} x2={-12.5} y2={12.5} stroke={energized ? palette.stroke : ink} strokeWidth={1.6} />
          </g>
        );
      }

      case 'buzzer': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <polygon
              points="-12,-14 14,-18 14,18 -12,14"
              fill={energized ? 'rgba(239,68,68,0.2)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized ? dangerRed : ink}
              strokeWidth={2}
            />
            {energized && (
              <>
                <path d="M 20 -8 A 10 10 0 0 1 20 8" fill="none" stroke={dangerRed} strokeWidth={1.8} />
                <path d="M 26 -14 A 16 16 0 0 1 26 14" fill="none" stroke={dangerRed} strokeWidth={1.6} />
              </>
            )}
          </g>
        );
      }

      case 'pushbutton_no': {
        const pressed = simRunning && Boolean(interactive?.pressedButtons[component.id]);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={pressed ? 0 : -13}
              y2={-14}
              stroke={pressed ? okEmerald : ink}
              strokeWidth={2.2}
            />
            {/* Pushbutton stem */}
            <line x1={pressed ? -2 : -7} y1={0} x2={-22} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            <polyline points="-22,-9 -22,9" fill="none" stroke={pressed ? okEmerald : ink} strokeWidth={2.2} />
          </g>
        );
      }

      case 'pushbutton_nc': {
        const pressed = simRunning && Boolean(interactive?.pressedButtons[component.id]);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={pressed ? -13 : 5}
              y2={-14}
              stroke={pressed ? dangerRed : ink}
              strokeWidth={2.2}
            />
            <line x1={pressed ? -12 : -4} y1={0} x2={-22} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            <polyline points="-22,-9 -22,9" fill="none" stroke={pressed ? dangerRed : ink} strokeWidth={2.2} />
          </g>
        );
      }

      case 'estop_nc': {
        const latched = simRunning && Boolean(interactive?.pressedButtons[component.id]);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={14}
              x2={latched ? -13 : 5}
              y2={-14}
              stroke={latched ? dangerRed : ink}
              strokeWidth={2.2}
            />
            <line x1={-4} y1={0} x2={-20} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            {/* Mushroom cap */}
            <path d="M -20 -10 A 10 10 0 0 0 -20 10 Z" fill={latched ? dangerRed : 'rgba(220,38,38,0.2)'} stroke={dangerRed} strokeWidth={1.8} />
          </g>
        );
      }

      case 'selector_switch': {
        const pos = simRunning ? (interactive?.selectorPositions[component.id] ?? 0) : 0;
        const targetX = pos === 1 ? -20 : pos === 2 ? 20 : 0;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={16} x2={-20} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={16} x2={20} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={-16} r={2.5} fill={ink} />
            <circle cx={-20} cy={16} r={2.2} fill={ink} />
            <circle cx={20} cy={16} r={2.2} fill={ink} />
            <line
              x1={0}
              y1={-16}
              x2={pos === 0 ? -8 : targetX}
              y2={pos === 0 ? 12 : 16}
              stroke={pos !== 0 ? activeStroke : ink}
              strokeWidth={2.2}
            />
            <text x={-26} y={-2} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={mutedInk}>
              {pos === 0 ? '0' : pos === 1 ? '1' : '2'}
            </text>
          </g>
        );
      }

      case 'limit_switch_no': {
        const closed = simRunning && Boolean(interactive?.switches[component.id]);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 0 : -13} y2={-14} stroke={closed ? okEmerald : ink} strokeWidth={2.2} />
            {/* Roller */}
            <line x1={-6} y1={0} x2={-18} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            <circle cx={-22} cy={0} r={4.5} fill={closed ? okEmerald : 'none'} stroke={ink} strokeWidth={1.6} />
          </g>
        );
      }

      case 'limit_switch_nc': {
        const triggered = simRunning && Boolean(interactive?.switches[component.id]);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={triggered ? -13 : 5} y2={-14} stroke={triggered ? liveAmber : ink} strokeWidth={2.2} />
            <line x1={-6} y1={0} x2={-18} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            <circle cx={-22} cy={0} r={4.5} fill={triggered ? liveAmber : 'none'} stroke={ink} strokeWidth={1.6} />
          </g>
        );
      }

      case 'proximity_sensor': {
        const triggered = simRunning && Boolean(interactive?.switches[component.id]);
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-40} x2={20} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={20} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <polygon
              points="0,-24 26,0 0,24 -26,0"
              fill={active ? 'rgba(16,185,129,0.2)' : energized ? 'rgba(2,132,199,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? okEmerald : energized ? activeStroke : ink}
              strokeWidth={1.8}
            />
            <rect x={-10} y={-6} width={20} height={12} fill="none" stroke={ink} strokeWidth={1.4} />
            {simRunning && (
              <circle cx={0} cy={0} r={3} fill={active ? okEmerald : energized ? liveAmber : '#94a3b8'} />
            )}
            {triggered && simRunning && (
              <text x={30} y={4} fontSize={8.5} fontWeight={700} fill={okEmerald}>
                DETECT
              </text>
            )}
          </g>
        );
      }

      case 'thermostat': {
        const closed = simRunning ? Boolean(runtime?.active) : true;
        const temp = runtime?.temperature ?? 25;
        const sp = component.props.setpointTemp ?? 75;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 5 : -13} y2={-14} stroke={closed ? ink : dangerRed} strokeWidth={2.2} />
            <text x={-16} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill={closed ? activeStroke : dangerRed}>
              θ
            </text>
            {simRunning && (
              <text x={24} y={4} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fill={closed ? mutedInk : dangerRed}>
                {temp}/{sp}°C
              </text>
            )}
          </g>
        );
      }

      case 'float_switch': {
        const closed = simRunning && Boolean(interactive?.switches[component.id]);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 0 : -13} y2={-14} stroke={closed ? okEmerald : ink} strokeWidth={2.2} />
            <line x1={-6} y1={0} x2={-16} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            <rect x={-26} y={-5} width={10} height={10} rx={2} fill={closed ? activeStroke : 'none'} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'counter': {
        const count = runtime?.count ?? 0;
        const preset = component.props.presetCount ?? 5;
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-22} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-40} x2={20} y2={-22} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={22} x2={-20} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={22} x2={20} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-30}
              y={-22}
              width={60}
              height={44}
              rx={3}
              fill={active ? 'rgba(16,185,129,0.2)' : energized ? 'rgba(2,132,199,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? okEmerald : energized ? activeStroke : ink}
              strokeWidth={2}
            />
            <text x={0} y={-5} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600} fill={mutedInk}>
              CNT
            </text>
            <text x={0} y={11} textAnchor="middle" fontSize={12} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? okEmerald : ink}>
              {String(count).padStart(2, '0')}/{String(preset).padStart(2, '0')}
            </text>
          </g>
        );
      }

      case 'voltmeter': {
        const v = runtime?.voltageReadout ?? 0;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={0}
              r={18}
              fill={energized ? 'rgba(2,132,199,0.14)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized ? activeStroke : ink}
              strokeWidth={2}
            />
            <text x={0} y={4} textAnchor="middle" fontSize={11} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? activeStroke : ink}>
              {simRunning ? `${v}V` : 'V'}
            </text>
          </g>
        );
      }

      case 'ammeter': {
        const a = runtime?.currentAmps ?? 0;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={0}
              r={18}
              fill={energized && a > 0 ? 'rgba(245,158,11,0.14)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized && a > 0 ? liveAmber : ink}
              strokeWidth={2}
            />
            <text x={0} y={4} textAnchor="middle" fontSize={10.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized && a > 0 ? liveAmber : ink}>
              {simRunning ? `${a}A` : 'A'}
            </text>
          </g>
        );
      }

      case 'compressor_1ph':
      case 'compressor_3ph':
      case 'compressor_inverter': {
        const is3 = component.type === 'compressor_3ph';
        const isInv = component.type === 'compressor_inverter';
        const fault = simRunning && Boolean(runtime?.fault);
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        return (
          <g>
            <line x1={-40} y1={-40} x2={-18} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-22} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={-40} x2={18} y2={-18} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={4}
              r={26}
              fill={active ? 'rgba(16,185,129,0.14)' : fault ? 'rgba(239,68,68,0.16)' : isExport ? '#ffffff' : 'rgba(148,163,184,0.08)'}
              stroke={fault ? dangerRed : active ? okEmerald : ink}
              strokeWidth={2}
            />
            {/* Compressor wedge triangle inside circle (ASHRAE/IEC compressor symbol) */}
            <polygon points="-14,-12 14,-12 0,20" fill="none" stroke={fault ? dangerRed : active ? okEmerald : mutedInk} strokeWidth={1.3} />
            <text x={0} y={2} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? okEmerald : ink}>
              {is3 ? 'C3~' : isInv ? 'INV' : 'C1~'}
            </text>
            {simRunning && (energized || rpm > 0) && (
              <text x={0} y={40} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={fault ? dangerRed : okEmerald}>
                {fault ? 'FAULT!' : `${rpm}RPM·${runtime?.currentAmps ?? 0}A`}
              </text>
            )}
          </g>
        );
      }

      case 'condenser_fan':
      case 'evaporator_fan': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={20} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <circle
              cx={0}
              cy={0}
              r={20}
              fill={active ? 'rgba(2,132,199,0.14)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? activeStroke : ink}
              strokeWidth={2}
            />
            <g style={{ transformOrigin: '0px 0px' }} className={simRunning && rpm > 15 && !isExport ? 'animate-motor-cw' : ''}>
              <ellipse cx={0} cy={-8} rx={4} ry={7} fill="none" stroke={active ? activeStroke : ink} strokeWidth={1.4} />
              <ellipse cx={0} cy={8} rx={4} ry={7} fill="none" stroke={active ? activeStroke : ink} strokeWidth={1.4} />
              <ellipse cx={-8} cy={0} rx={7} ry={4} fill="none" stroke={active ? activeStroke : ink} strokeWidth={1.4} />
              <ellipse cx={8} cy={0} rx={7} ry={4} fill="none" stroke={active ? activeStroke : ink} strokeWidth={1.4} />
            </g>
          </g>
        );
      }

      case 'run_capacitor':
      case 'start_capacitor': {
        const isStart = component.type === 'start_capacitor';
        const uf = component.props.capacitanceUf ?? (isStart ? 120 : 35);
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={0} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-40} x2={20} y2={0} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={0} x2={-5} y2={0} stroke={ink} strokeWidth={1.8} />
            <line x1={5} y1={0} x2={20} y2={0} stroke={ink} strokeWidth={1.8} />
            <line x1={-5} y1={-16} x2={-5} y2={16} stroke={energized ? activeStroke : ink} strokeWidth={2.8} />
            {isStart ? (
              <path d="M 8 -16 A 14 22 0 0 0 8 16" fill="none" stroke={energized ? activeStroke : ink} strokeWidth={2.4} />
            ) : (
              <line x1={5} y1={-16} x2={5} y2={16} stroke={energized ? activeStroke : ink} strokeWidth={2.8} />
            )}
            <text x={0} y={30} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={mutedInk}>
              {uf}µF
            </text>
          </g>
        );
      }

      case 'ptc_relay': {
        return (
          <g>
            <line x1={-20} y1={16} x2={-20} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={16} x2={20} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-26}
              y={-18}
              width={52}
              height={34}
              rx={3}
              fill={active ? 'rgba(245,158,11,0.18)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? liveAmber : ink}
              strokeWidth={1.8}
            />
            <line x1={-18} y1={14} x2={18} y2={-14} stroke={active ? liveAmber : ink} strokeWidth={1.6} />
            <text x={0} y={4} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? liveAmber : ink}>
              PTC
            </text>
          </g>
        );
      }

      case 'defrost_timer': {
        const isDef = runtime?.defrostMode === 'defrost';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={18} x2={-20} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={18} x2={20} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-48}
              y={-18}
              width={96}
              height={36}
              rx={3}
              fill={isDef ? 'rgba(234,88,12,0.14)' : energized ? 'rgba(2,132,199,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={isDef ? '#ea580c' : energized ? activeStroke : ink}
              strokeWidth={1.8}
            />
            <circle cx={-32} cy={0} r={8} fill="none" stroke={ink} strokeWidth={1.4} />
            <text x={-32} y={3} textAnchor="middle" fontSize={8} fontWeight={700} fill={ink}>
              M
            </text>
            <line
              x1={0}
              y1={-12}
              x2={isDef ? 20 : -20}
              y2={18}
              stroke={isDef ? '#ea580c' : okEmerald}
              strokeWidth={2.2}
            />
            <text x={22} y={-2} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={isDef ? '#ea580c' : activeStroke}>
              {isDef ? 'DEFR' : 'COOL'}
            </text>
          </g>
        );
      }

      case 'defrost_heater': {
        const temp = Math.round(runtime?.temperature ?? -6);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={18} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect x={-14} y={-18} width={28} height={36} rx={2} fill={energized ? 'rgba(234,88,12,0.18)' : isExport ? '#ffffff' : 'transparent'} stroke={energized ? '#ea580c' : ink} strokeWidth={1.8} />
            <polyline points="-7,-12 7,-6 -7,0 7,6 -7,12" fill="none" stroke={energized ? '#ea580c' : ink} strokeWidth={1.7} />
            {simRunning && (
              <text x={22} y={4} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#ea580c' : activeStroke}>
                {temp}°C
              </text>
            )}
          </g>
        );
      }

      case 'bimetal_thermostat': {
        const closed = simRunning ? Boolean(runtime?.active) : true;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 5 : -13} y2={-14} stroke={closed ? activeStroke : dangerRed} strokeWidth={2.2} />
            <text x={-16} y={4} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={closed ? activeStroke : dangerRed}>
              BT
            </text>
          </g>
        );
      }

      case 'hp_lp_switch': {
        const closed = simRunning ? Boolean(runtime?.active) : true;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-14} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-14} x2={9} y2={-14} stroke={ink} strokeWidth={1.6} />
            <circle cx={0} cy={14} r={2.2} fill={ink} />
            <line x1={0} y1={14} x2={closed ? 5 : -13} y2={-14} stroke={closed ? okEmerald : dangerRed} strokeWidth={2.2} />
            <rect x={-26} y={-8} width={16} height={16} fill="none" stroke={closed ? ink : dangerRed} strokeWidth={1.4} />
            <text x={-18} y={3} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={closed ? ink : dangerRed}>
              P
            </text>
          </g>
        );
      }

      case 'solenoid_valve':
      case 'four_way_valve': {
        const is4 = component.type === 'four_way_valve';
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-20}
              y={-16}
              width={40}
              height={32}
              rx={2}
              fill={energized ? 'rgba(2,132,199,0.22)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized ? activeStroke : ink}
              strokeWidth={2}
            />
            <polygon points="-12,24 0,16 0,28 -12,20" fill="none" stroke={energized ? activeStroke : mutedInk} strokeWidth={1.2} />
            <polygon points="12,24 0,16 0,28 12,20" fill="none" stroke={energized ? activeStroke : mutedInk} strokeWidth={1.2} />
            <text x={0} y={4} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? activeStroke : mutedInk}>
              {is4 ? '4W' : 'YV'}
            </text>
          </g>
        );
      }

      case 'ac_split_unit':
      case 'fridge_unit': {
        const isAc = component.type === 'ac_split_unit';
        const temp = Math.round(runtime?.temperature ?? (isAc ? 30 : 8));
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-20} stroke={ink} strokeWidth={1.8} />
            <line x1={40} y1={-40} x2={40} y2={-20} stroke={ink} strokeWidth={1.8} />
            <rect
              x={-50}
              y={-20}
              width={100}
              height={44}
              rx={4}
              fill={active ? 'rgba(2,132,199,0.14)' : isExport ? '#ffffff' : 'rgba(148,163,184,0.08)'}
              stroke={active ? activeStroke : ink}
              strokeWidth={2}
            />
            <text x={0} y={-2} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? activeStroke : ink}>
              {isAc ? 'SPLIT AC' : 'FRIDGE'}
            </text>
            <text x={0} y={14} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              {simRunning ? `${temp}°C · ${runtime?.currentAmps ?? 0}A` : isAc ? '220V AC' : 'NO-FROST'}
            </text>
          </g>
        );
      }

      case 'air_compressor': {
        const bar = runtime?.pressureBar ?? 0;
        const pColor = '#0891b2';
        return (
          <g>
            {/* L and N top power leads */}
            <line x1={-40} y1={-40} x2={-40} y2={-18} stroke="#dc2626" strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-18} stroke="#2563eb" strokeWidth={1.8} />
            {/* Motor drive box M~ */}
            <rect
              x={-50}
              y={-18}
              width={44}
              height={36}
              rx={4}
              fill={active ? 'rgba(8,145,178,0.14)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? pColor : ink}
              strokeWidth={1.7}
            />
            <text x={-28} y={-2} textAnchor="middle" fontSize={10} fontWeight={700} fill={active ? pColor : ink}>
              M~
            </text>
            <text x={-28} y={12} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              {simRunning ? `${Math.round(runtime?.rpm ?? 0)}` : 'AC'}
            </text>
            {/* Shaft link */}
            <line x1={-6} y1={-3} x2={4} y2={-3} stroke={ink} strokeWidth={1.6} />
            <line x1={-6} y1={3} x2={4} y2={3} stroke={ink} strokeWidth={1.6} />
            {/* ISO 1219 Compressor circle with hollow outward triangle */}
            <circle
              cx={26}
              cy={0}
              r={22}
              fill={active ? 'rgba(6,182,212,0.14)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? pColor : ink}
              strokeWidth={2}
            />
            <polygon points="32,-8 44,0 32,8" fill="none" stroke={active ? pColor : ink} strokeWidth={1.6} />
            <line x1={48} y1={0} x2={60} y2={0} stroke={pColor} strokeWidth={2.2} />
            <text x={24} y={33} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pColor}>
              {simRunning ? `${bar.toFixed(1)} bar` : `MAX ${component.props.maxPressureBar ?? 8}b`}
            </text>
          </g>
        );
      }

      case 'air_tank': {
        const bar = runtime?.pressureBar ?? 0;
        const pColor = bar > 0.3 ? '#06b6d4' : mutedInk;
        return (
          <g>
            <line x1={-60} y1={0} x2={-42} y2={0} stroke={pColor} strokeWidth={2.2} />
            <line x1={42} y1={0} x2={60} y2={0} stroke={pColor} strokeWidth={2.2} />
            <rect
              x={-42}
              y={-22}
              width={84}
              height={44}
              rx={20}
              fill={bar > 0.3 ? 'rgba(6,182,212,0.14)' : isExport ? '#ffffff' : 'transparent'}
              stroke={bar > 0.3 ? pColor : ink}
              strokeWidth={2}
            />
            <text x={0} y={-2} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={bar > 0.3 ? pColor : ink}>
              {simRunning ? `${bar.toFixed(1)} bar` : 'AIR TANK'}
            </text>
            <text x={0} y={11} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              {component.props.standaloneSource ? 'SRC AUTO' : 'RECEIVER'}
            </text>
          </g>
        );
      }

      case 'frl_unit': {
        const bar = runtime?.pressureBar ?? 0;
        const pColor = bar > 0.3 ? '#06b6d4' : mutedInk;
        return (
          <g>
            <line x1={-60} y1={0} x2={-48} y2={0} stroke={pColor} strokeWidth={2.2} />
            <line x1={48} y1={0} x2={60} y2={0} stroke={pColor} strokeWidth={2.2} />
            {/* FRL Dashed Envelope */}
            <rect
              x={-48}
              y={-22}
              width={96}
              height={44}
              rx={3}
              fill={bar > 0.3 ? 'rgba(6,182,212,0.08)' : isExport ? '#ffffff' : 'transparent'}
              stroke={bar > 0.3 ? pColor : ink}
              strokeWidth={1.6}
              strokeDasharray="4 2"
            />
            {/* Filter diamond */}
            <polygon points="-32,-12 -20,0 -32,12 -44,0" fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={-41} y1={0} x2={-23} y2={0} stroke={ink} strokeWidth={1.2} strokeDasharray="2 2" />
            {/* Regulator */}
            <rect x={-12} y={-12} width={24} height={24} fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={-7} y1={-4} x2={7} y2={-4} stroke={pColor} strokeWidth={1.6} />
            <path d="M -5 -18 L 0 -12 L 5 -18" fill="none" stroke={ink} strokeWidth={1.3} />
            {/* Lubricator */}
            <rect x={20} y={-12} width={22} height={24} fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={31} y1={-12} x2={31} y2={2} stroke={ink} strokeWidth={1.4} />
            <text x={0} y={32} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pColor}>
              FRL · {simRunning ? `${bar.toFixed(1)}b` : `${component.props.setPressureBar ?? 6}b`}
            </text>
          </g>
        );
      }

      case 'valve_3_2_sol': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        const pColor = '#0891b2';
        return (
          <g>
            {/* Coil A1/A2 */}
            <line x1={-40} y1={-40} x2={-40} y2={-16} stroke={ink} strokeWidth={1.6} />
            <line x1={-40} y1={16} x2={-40} y2={40} stroke={ink} strokeWidth={1.6} />
            <rect
              x={-54}
              y={-16}
              width={24}
              height={32}
              rx={2}
              fill={energized ? 'rgba(2,132,199,0.22)' : isExport ? '#ffffff' : 'transparent'}
              stroke={energized ? activeStroke : ink}
              strokeWidth={1.6}
            />
            <line x1={-54} y1={-8} x2={-30} y2={8} stroke={energized ? activeStroke : ink} strokeWidth={1.3} />
            {/* Pneumatic ports A(0,-40), P(0,40), R(40,40) */}
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={pColor} strokeWidth={2} />
            <line x1={40} y1={16} x2={40} y2={40} stroke={mutedInk} strokeWidth={1.8} />
            {/* Two ISO boxes (Active vs Normal) */}
            <rect
              x={-28}
              y={-16}
              width={36}
              height={32}
              fill={sp === 'a' ? 'rgba(6,182,212,0.18)' : 'transparent'}
              stroke={sp === 'a' ? pColor : ink}
              strokeWidth={sp === 'a' ? 2 : 1.4}
            />
            <rect
              x={8}
              y={-16}
              width={36}
              height={32}
              fill={sp === 'b' ? 'rgba(6,182,212,0.12)' : 'transparent'}
              stroke={sp === 'b' ? pColor : ink}
              strokeWidth={sp === 'b' ? 2 : 1.4}
            />
            {/* Left box: P -> A */}
            <line x1={-10} y1={12} x2={-10} y2={-12} stroke={sp === 'a' ? pColor : ink} strokeWidth={1.6} />
            <polygon points="-10,-14 -13,-8 -7,-8" fill={sp === 'a' ? pColor : ink} />
            {/* Right box: A -> R, P blocked */}
            <line x1={20} y1={-12} x2={34} y2={12} stroke={ink} strokeWidth={1.3} />
            <line x1={16} y1={12} x2={24} y2={12} stroke={ink} strokeWidth={1.6} />
            {/* Return spring on right */}
            <polyline points="44,-6 50,-10 53,0 50,10 44,6" fill="none" stroke={ink} strokeWidth={1.2} />
          </g>
        );
      }

      case 'valve_5_2_sol': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        const pColor = '#0891b2';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-16} stroke={ink} strokeWidth={1.6} />
            <line x1={-40} y1={16} x2={-40} y2={40} stroke={ink} strokeWidth={1.6} />
            <rect
              x={-54}
              y={-16}
              width={22}
              height={32}
              rx={2}
              fill={energized ? 'rgba(2,132,199,0.22)' : 'transparent'}
              stroke={energized ? activeStroke : ink}
              strokeWidth={1.6}
            />
            <line x1={-54} y1={-8} x2={-32} y2={8} stroke={energized ? activeStroke : ink} strokeWidth={1.3} />
            {/* A(0,-40), B(40,-40), P(0,40), R(40,40) */}
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={40} y1={-40} x2={40} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={0} y1={16} x2={0} y2={40} stroke={pColor} strokeWidth={2} />
            <line x1={40} y1={16} x2={40} y2={40} stroke={mutedInk} strokeWidth={1.8} />
            <rect x={-30} y={-16} width={38} height={32} fill={sp === 'a' ? 'rgba(6,182,212,0.18)' : 'transparent'} stroke={sp === 'a' ? pColor : ink} strokeWidth={sp === 'a' ? 2 : 1.3} />
            <rect x={8} y={-16} width={38} height={32} fill={sp === 'b' ? 'rgba(6,182,212,0.12)' : 'transparent'} stroke={sp === 'b' ? pColor : ink} strokeWidth={sp === 'b' ? 2 : 1.3} />
            {/* Left box arrows (P->A, B->R) */}
            <line x1={-19} y1={12} x2={-19} y2={-12} stroke={sp === 'a' ? pColor : ink} strokeWidth={1.5} />
            <line x1={-2} y1={-12} x2={-2} y2={12} stroke={ink} strokeWidth={1.3} />
            {/* Right box crossed (P->B, A->R) */}
            <line x1={18} y1={12} x2={36} y2={-12} stroke={sp === 'b' ? pColor : ink} strokeWidth={1.5} />
            <line x1={18} y1={-12} x2={36} y2={12} stroke={ink} strokeWidth={1.3} />
            <polyline points="46,-6 52,-10 55,0 52,10 46,6" fill="none" stroke={ink} strokeWidth={1.2} />
          </g>
        );
      }

      case 'valve_5_2_dbl': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        const pColor = '#0891b2';
        return (
          <g>
            {/* Left coil Y1 */}
            <line x1={-60} y1={-40} x2={-60} y2={-16} stroke={ink} strokeWidth={1.5} />
            <line x1={-60} y1={16} x2={-60} y2={40} stroke={ink} strokeWidth={1.5} />
            <rect x={-72} y={-16} width={24} height={32} rx={2} fill={sp === 'a' ? 'rgba(6,182,212,0.22)' : 'transparent'} stroke={sp === 'a' ? pColor : ink} strokeWidth={1.5} />
            <line x1={-72} y1={-7} x2={-48} y2={7} stroke={ink} strokeWidth={1.2} />
            {/* Right coil Y2 */}
            <line x1={60} y1={-40} x2={60} y2={-16} stroke={ink} strokeWidth={1.5} />
            <line x1={60} y1={16} x2={60} y2={40} stroke={ink} strokeWidth={1.5} />
            <rect x={48} y={-16} width={24} height={32} rx={2} fill={sp === 'b' ? 'rgba(6,182,212,0.16)' : 'transparent'} stroke={sp === 'b' ? pColor : ink} strokeWidth={1.5} />
            <line x1={48} y1={-7} x2={72} y2={7} stroke={ink} strokeWidth={1.2} />
            {/* Pneumatic ports A(-20,-40), B(20,-40), P(-20,40), R(20,40) */}
            <line x1={-20} y1={-40} x2={-20} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={20} y1={-40} x2={20} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={-20} y1={16} x2={-20} y2={40} stroke={pColor} strokeWidth={2} />
            <line x1={20} y1={16} x2={20} y2={40} stroke={mutedInk} strokeWidth={1.8} />
            <rect x={-46} y={-16} width={46} height={32} fill={sp === 'a' ? 'rgba(6,182,212,0.18)' : 'transparent'} stroke={sp === 'a' ? pColor : ink} strokeWidth={sp === 'a' ? 2 : 1.3} />
            <rect x={0} y={-16} width={46} height={32} fill={sp === 'b' ? 'rgba(6,182,212,0.12)' : 'transparent'} stroke={sp === 'b' ? pColor : ink} strokeWidth={sp === 'b' ? 2 : 1.3} />
            <line x1={-32} y1={12} x2={-32} y2={-12} stroke={sp === 'a' ? pColor : ink} strokeWidth={1.5} />
            <line x1={-12} y1={-12} x2={-12} y2={12} stroke={ink} strokeWidth={1.3} />
            <line x1={12} y1={12} x2={34} y2={-12} stroke={sp === 'b' ? pColor : ink} strokeWidth={1.5} />
            <line x1={12} y1={-12} x2={34} y2={12} stroke={ink} strokeWidth={1.3} />
          </g>
        );
      }

      case 'valve_manual': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        const pColor = '#0891b2';
        return (
          <g>
            {/* A(-20,-40), B(20,-40), P(-20,40), R(20,40) */}
            <line x1={-20} y1={-40} x2={-20} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={20} y1={-40} x2={20} y2={-16} stroke={pColor} strokeWidth={2} />
            <line x1={-20} y1={16} x2={-20} y2={40} stroke={pColor} strokeWidth={2} />
            <line x1={20} y1={16} x2={20} y2={40} stroke={mutedInk} strokeWidth={1.8} />
            {/* Lever handle on left */}
            <line x1={-38} y1={0} x2={-54} y2={sp === 'a' ? -16 : 14} stroke={sp === 'a' ? pColor : ink} strokeWidth={2.4} strokeLinecap="round" />
            <circle cx={-54} cy={sp === 'a' ? -16 : 14} r={4} fill={sp === 'a' ? pColor : ink} />
            <rect x={-38} y={-16} width={38} height={32} fill={sp === 'a' ? 'rgba(6,182,212,0.18)' : 'transparent'} stroke={sp === 'a' ? pColor : ink} strokeWidth={sp === 'a' ? 2 : 1.3} />
            <rect x={0} y={-16} width={38} height={32} fill={sp === 'b' ? 'rgba(6,182,212,0.12)' : 'transparent'} stroke={sp === 'b' ? pColor : ink} strokeWidth={sp === 'b' ? 2 : 1.3} />
            <line x1={-27} y1={12} x2={-27} y2={-12} stroke={ink} strokeWidth={1.5} />
            <line x1={-11} y1={-12} x2={-11} y2={12} stroke={ink} strokeWidth={1.3} />
            <line x1={10} y1={12} x2={28} y2={-12} stroke={ink} strokeWidth={1.5} />
            <line x1={10} y1={-12} x2={28} y2={12} stroke={ink} strokeWidth={1.3} />
          </g>
        );
      }

      case 'flow_control_valve': {
        const pct = component.props.flowPct ?? 60;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={40} stroke="#0891b2" strokeWidth={2} />
            {/* Throttle double arcs */}
            <path d="M -12 -14 Q -2 0 -12 14" fill="none" stroke={ink} strokeWidth={2} />
            <path d="M 12 -14 Q 2 0 12 14" fill="none" stroke={ink} strokeWidth={2} />
            {/* Variable diagonal arrow */}
            <line x1={-16} y1={14} x2={16} y2={-14} stroke={activeStroke} strokeWidth={1.6} />
            <polygon points="16,-14 10,-12 14,-8" fill={activeStroke} />
            <text x={24} y={4} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={mutedInk}>
              {pct}%
            </text>
          </g>
        );
      }

      case 'check_valve': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-6} stroke="#0891b2" strokeWidth={2} />
            <line x1={0} y1={12} x2={0} y2={40} stroke="#0891b2" strokeWidth={2} />
            {/* V-seat & ball */}
            <polyline points="-14,6 0,-8 14,6" fill="none" stroke={ink} strokeWidth={2} />
            <circle cx={0} cy={4} r={6} fill={isExport ? '#ffffff' : 'transparent'} stroke={ink} strokeWidth={2} />
          </g>
        );
      }

      case 'pressure_gauge': {
        const bar = runtime?.pressureBar ?? 0;
        const maxBar = component.props.maxPressureBar ?? 16;
        const ratio = Math.min(1, Math.max(0, bar / maxBar));
        const ang = (-135 + ratio * 270) * (Math.PI / 180);
        const nx = Math.sin(ang) * 14;
        const ny = -Math.cos(ang) * 14 - 6;
        return (
          <g>
            <line x1={0} y1={16} x2={0} y2={40} stroke="#0891b2" strokeWidth={2} />
            <circle cx={0} cy={-6} r={22} fill={isExport ? '#ffffff' : 'rgba(148,163,184,0.08)'} stroke={bar > 0.2 ? '#0891b2' : ink} strokeWidth={2} />
            <line x1={0} y1={-6} x2={nx} y2={ny} stroke="#dc2626" strokeWidth={2} strokeLinecap="round" />
            <circle cx={0} cy={-6} r={2.5} fill={ink} />
            <text x={0} y={10} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={bar > 0.2 ? '#0891b2' : mutedInk}>
              {simRunning ? `${bar.toFixed(1)}b` : 'PG'}
            </text>
          </g>
        );
      }

      case 'pressure_switch': {
        const isClosed = simRunning ? active : (component.props.switchMode ?? 'nc_high') === 'nc_high';
        const setBar = component.props.setPressureBar ?? 7.5;
        return (
          <g>
            {/* Terminals 1(-20,-40), 2(20,-40), P(0,40) */}
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={14} x2={0} y2={40} stroke="#0891b2" strokeWidth={2} />
            {/* Switch blade */}
            <line
              x1={-20}
              y1={-18}
              x2={20}
              y2={isClosed ? -18 : -30}
              stroke={isClosed ? okEmerald : dangerRed}
              strokeWidth={2.2}
            />
            <line x1={0} y1={-21} x2={0} y2={-6} stroke={mutedInk} strokeWidth={1.2} strokeDasharray="3 2" />
            <rect x={-16} y={-6} width={32} height={20} rx={2} fill="none" stroke={ink} strokeWidth={1.6} />
            <text x={0} y={7} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              {setBar}b
            </text>
          </g>
        );
      }

      case 'cylinder_single': {
        const pct = runtime?.strokePct ?? 0;
        const pistonX = -46 + (pct / 100) * 62;
        const pA = runtime?.pressureBar ?? 0;
        const isHyd = runtime?.fluidMedium === 'oil';
        const pCol = isHyd ? '#ea580c' : '#0891b2';
        return (
          <g>
            {/* Port A(-40,40) */}
            <line x1={-40} y1={16} x2={-40} y2={40} stroke={pA > 0.2 ? pCol : ink} strokeWidth={2.2} />
            {/* Barrel */}
            <rect x={-56} y={-20} width={88} height={36} fill={isExport ? '#ffffff' : 'rgba(148,163,184,0.06)'} stroke={ink} strokeWidth={2} />
            {/* Pressurized chamber highlight */}
            {pA > 0.2 && (
              <rect x={-55} y={-19} width={Math.max(4, pistonX + 55)} height={34} fill={isHyd ? 'rgba(234,88,12,0.18)' : 'rgba(6,182,212,0.18)'} />
            )}
            {/* Return spring */}
            <polyline
              points={`${pistonX + 5},-10 ${pistonX + 12},10 ${pistonX + 19},-10 ${pistonX + 26},10 30,-6`}
              fill="none"
              stroke={mutedInk}
              strokeWidth={1.3}
            />
            {/* Piston & Rod */}
            <rect x={pistonX - 4} y={-18} width={8} height={32} fill={pA > 0.2 ? pCol : ink} />
            <rect x={pistonX + 4} y={-3} width={44} height={6} fill="#94a3b8" stroke={ink} strokeWidth={1} />
            <text x={-12} y={-26} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pA > 0.2 ? pCol : mutedInk}>
              {simRunning ? `${Math.round(pct)}%` : `Ø${component.props.boreMm ?? 40}mm`}
            </text>
          </g>
        );
      }

      case 'cylinder_double': {
        const pct = runtime?.strokePct ?? 0;
        const pistonX = -56 + (pct / 100) * 76;
        const pA = runtime?.pressureBar ?? 0;
        const pB = runtime?.pressureBarB ?? 0;
        const isHyd = runtime?.fluidMedium === 'oil';
        const pCol = isHyd ? '#ea580c' : '#0891b2';
        return (
          <g>
            {/* Ports A(-60,40), B(40,40) */}
            <line x1={-60} y1={16} x2={-60} y2={40} stroke={pA > 0.2 ? pCol : ink} strokeWidth={2.2} />
            <line x1={40} y1={16} x2={40} y2={40} stroke={pB > 0.2 ? pCol : ink} strokeWidth={2.2} />
            {/* Barrel */}
            <rect x={-70} y={-20} width={118} height={36} fill={isExport ? '#ffffff' : 'rgba(148,163,184,0.06)'} stroke={ink} strokeWidth={2} />
            {pA > 0.2 && (
              <rect x={-69} y={-19} width={Math.max(4, pistonX + 66)} height={34} fill={isHyd ? 'rgba(234,88,12,0.18)' : 'rgba(6,182,212,0.18)'} />
            )}
            {pB > 0.2 && (
              <rect x={pistonX + 4} y={-19} width={Math.max(4, 47 - (pistonX + 4))} height={34} fill={isHyd ? 'rgba(234,88,12,0.16)' : 'rgba(6,182,212,0.16)'} />
            )}
            {/* Piston & Rod */}
            <rect x={pistonX - 4} y={-18} width={8} height={32} fill={pA > 0.2 || pB > 0.2 ? pCol : ink} />
            <rect x={pistonX + 4} y={-3} width={48} height={6} fill="#94a3b8" stroke={ink} strokeWidth={1} />
            <text x={-10} y={-26} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pA > 0.2 || pB > 0.2 ? pCol : mutedInk}>
              {simRunning ? `${Math.round(pct)}% · ${(runtime?.forceKn ?? 0).toFixed(1)}kN` : `Ø${component.props.boreMm ?? 50}mm`}
            </text>
          </g>
        );
      }

      case 'hydraulic_pump': {
        const bar = runtime?.pressureBar ?? 0;
        const hColor = '#ea580c';
        return (
          <g>
            {/* L(-40,-40), N(0,-40), T(-40,40), P(40,40) */}
            <line x1={-40} y1={-40} x2={-40} y2={-18} stroke="#dc2626" strokeWidth={1.8} />
            <line x1={0} y1={-40} x2={0} y2={-18} stroke="#2563eb" strokeWidth={1.8} />
            <line x1={-40} y1={22} x2={-40} y2={40} stroke="#b45309" strokeWidth={2.2} />
            <line x1={40} y1={22} x2={40} y2={40} stroke={hColor} strokeWidth={2.2} />
            <rect
              x={-52}
              y={-18}
              width={44}
              height={36}
              rx={4}
              fill={active ? 'rgba(234,88,12,0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? hColor : ink}
              strokeWidth={1.7}
            />
            <text x={-30} y={2} textAnchor="middle" fontSize={10} fontWeight={700} fill={active ? hColor : ink}>
              M~
            </text>
            <line x1={-8} y1={-3} x2={4} y2={-3} stroke={ink} strokeWidth={1.6} />
            <line x1={-8} y1={3} x2={4} y2={3} stroke={ink} strokeWidth={1.6} />
            {/* ISO Hydraulic Pump: Circle with solid dark inward/outward triangle */}
            <circle cx={26} cy={0} r={22} fill={active ? 'rgba(234,88,12,0.14)' : isExport ? '#ffffff' : 'transparent'} stroke={active ? hColor : ink} strokeWidth={2} />
            <polygon points="18,-10 30,-20 40,-10" fill={active ? hColor : ink} transform="rotate(180 28 -12)" />
            <text x={26} y={9} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? hColor : mutedInk}>
              {simRunning ? `${Math.round(bar)}b` : 'HPU'}
            </text>
          </g>
        );
      }

      case 'hydraulic_tank': {
        const temp = Math.round(runtime?.temperature ?? 42);
        return (
          <g>
            {/* OUT(-40,-40), RET(40,-40) */}
            <line x1={-40} y1={-40} x2={-40} y2={2} stroke="#b45309" strokeWidth={2.2} />
            <line x1={40} y1={-40} x2={40} y2={2} stroke="#b45309" strokeWidth={2.2} />
            {/* Open-top tank ISO symbol */}
            <polyline points="-52,-12 -52,22 52,22 52,-12" fill="rgba(234,88,12,0.08)" stroke={ink} strokeWidth={2} />
            <line x1={-50} y1={4} x2={50} y2={4} stroke="#ea580c" strokeWidth={1.5} strokeDasharray="5 3" />
            <text x={0} y={17} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#c2410c">
              OIL {temp}°C
            </text>
          </g>
        );
      }

      case 'hydraulic_accumulator': {
        const bar = runtime?.pressureBar ?? 0;
        const hColor = '#ea580c';
        return (
          <g>
            <line x1={0} y1={22} x2={0} y2={40} stroke={hColor} strokeWidth={2.2} />
            <ellipse cx={0} cy={-2} rx={18} ry={24} fill={bar > 1 ? 'rgba(234,88,12,0.14)' : isExport ? '#ffffff' : 'transparent'} stroke={bar > 1 ? hColor : ink} strokeWidth={2} />
            <path d="M -17 -4 Q 0 -10 17 -4" fill="none" stroke={ink} strokeWidth={1.4} />
            <text x={0} y={-12} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={mutedInk}>
              N₂
            </text>
            <text x={0} y={10} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={bar > 1 ? hColor : mutedInk}>
              {simRunning ? `${Math.round(bar)}b` : 'ACC'}
            </text>
          </g>
        );
      }

      case 'valve_4_3_hyd': {
        const sp = runtime?.valveSpoolPos ?? 'center';
        const hColor = '#ea580c';
        return (
          <g>
            {/* Coils Y1(-60), Y2(60) */}
            <line x1={-60} y1={-40} x2={-60} y2={-16} stroke={ink} strokeWidth={1.5} />
            <line x1={-60} y1={16} x2={-60} y2={40} stroke={ink} strokeWidth={1.5} />
            <rect x={-72} y={-16} width={22} height={32} rx={2} fill={sp === 'a' ? 'rgba(234,88,12,0.22)' : 'transparent'} stroke={sp === 'a' ? hColor : ink} strokeWidth={1.5} />
            <line x1={60} y1={-40} x2={60} y2={-16} stroke={ink} strokeWidth={1.5} />
            <line x1={60} y1={16} x2={60} y2={40} stroke={ink} strokeWidth={1.5} />
            <rect x={50} y={-16} width={22} height={32} rx={2} fill={sp === 'b' ? 'rgba(234,88,12,0.22)' : 'transparent'} stroke={sp === 'b' ? hColor : ink} strokeWidth={1.5} />
            {/* Ports A(-20,-40), B(20,-40), P(-20,40), T(20,40) */}
            <line x1={-20} y1={-40} x2={-20} y2={-16} stroke={hColor} strokeWidth={2} />
            <line x1={20} y1={-40} x2={20} y2={-16} stroke={hColor} strokeWidth={2} />
            <line x1={-20} y1={16} x2={-20} y2={40} stroke={hColor} strokeWidth={2} />
            <line x1={20} y1={16} x2={20} y2={40} stroke="#b45309" strokeWidth={2} />
            {/* 3 ISO boxes: Pos A (left), Center (middle), Pos B (right) */}
            <rect x={-48} y={-16} width={32} height={32} fill={sp === 'a' ? 'rgba(234,88,12,0.18)' : 'transparent'} stroke={sp === 'a' ? hColor : ink} strokeWidth={sp === 'a' ? 2 : 1.2} />
            <rect x={-16} y={-16} width={32} height={32} fill={sp === 'center' ? 'rgba(234,88,12,0.12)' : 'transparent'} stroke={sp === 'center' ? hColor : ink} strokeWidth={sp === 'center' ? 2 : 1.2} />
            <rect x={16} y={-16} width={32} height={32} fill={sp === 'b' ? 'rgba(234,88,12,0.18)' : 'transparent'} stroke={sp === 'b' ? hColor : ink} strokeWidth={sp === 'b' ? 2 : 1.2} />
            {/* Parallel arrows in left box */}
            <line x1={-40} y1={10} x2={-40} y2={-10} stroke={ink} strokeWidth={1.4} />
            <line x1={-24} y1={-10} x2={-24} y2={10} stroke={ink} strokeWidth={1.4} />
            {/* Center closed T-stops */}
            <line x1={-8} y1={12} x2={-8} y2={4} stroke={ink} strokeWidth={1.6} />
            <line x1={-12} y1={4} x2={-4} y2={4} stroke={ink} strokeWidth={1.6} />
            <line x1={8} y1={12} x2={8} y2={4} stroke={ink} strokeWidth={1.6} />
            <line x1={4} y1={4} x2={12} y2={4} stroke={ink} strokeWidth={1.6} />
            <line x1={-8} y1={-12} x2={-8} y2={-4} stroke={ink} strokeWidth={1.6} />
            <line x1={8} y1={-12} x2={8} y2={-4} stroke={ink} strokeWidth={1.6} />
            {/* Crossed arrows in right box */}
            <line x1={23} y1={10} x2={41} y2={-10} stroke={ink} strokeWidth={1.4} />
            <line x1={23} y1={-10} x2={41} y2={10} stroke={ink} strokeWidth={1.4} />
          </g>
        );
      }

      case 'pressure_relief_valve': {
        const relieving = active;
        const hColor = '#ea580c';
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke={hColor} strokeWidth={2} />
            <line x1={0} y1={16} x2={0} y2={40} stroke="#b45309" strokeWidth={2} />
            <rect x={-16} y={-16} width={32} height={32} fill={relieving ? 'rgba(234,88,12,0.22)' : 'transparent'} stroke={relieving ? hColor : ink} strokeWidth={2} />
            <line x1={-8} y1={-12} x2={8} y2={12} stroke={relieving ? hColor : ink} strokeWidth={1.8} />
            <polyline points="16,-6 22,-10 25,0 22,10 16,6" fill="none" stroke={ink} strokeWidth={1.3} />
            <text x={-26} y={4} textAnchor="end" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={relieving ? hColor : mutedInk}>
              {component.props.setPressureBar ?? 140}b
            </text>
          </g>
        );
      }

      case 'hydraulic_return_filter': {
        const hColor = '#b45309';
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-20} stroke={hColor} strokeWidth={2.2} />
            <line x1={0} y1={20} x2={0} y2={40} stroke={hColor} strokeWidth={2.2} />
            <polygon
              points="0,-20 20,0 0,20 -20,0"
              fill={active ? 'rgba(245,158,11,0.18)' : isExport ? '#ffffff' : 'transparent'}
              stroke={active ? '#ea580c' : ink}
              strokeWidth={1.8}
            />
            <line x1={-15} y1={0} x2={15} y2={0} stroke={hColor} strokeWidth={1.6} strokeDasharray="3,2.5" />
            <text x={24} y={4} textAnchor="start" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={mutedInk}>
              FLT
            </text>
          </g>
        );
      }

      case 'hydraulic_motor': {
        const rpm = Math.round(runtime?.rpm ?? 0);
        const hColor = '#ea580c';
        return (
          <g>
            <line x1={-40} y1={22} x2={-40} y2={40} stroke={hColor} strokeWidth={2.2} />
            <line x1={40} y1={22} x2={40} y2={40} stroke={hColor} strokeWidth={2.2} />
            <circle cx={0} cy={-2} r={24} fill={Math.abs(rpm) > 5 ? 'rgba(234,88,12,0.14)' : isExport ? '#ffffff' : 'transparent'} stroke={Math.abs(rpm) > 5 ? hColor : ink} strokeWidth={2} />
            {/* Inward bidirectional triangles */}
            <polygon points="-16,-8 -6,-2 -16,4" fill={hColor} />
            <polygon points="16,-8 6,-2 16,4" fill={hColor} />
            <text x={0} y={14} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={Math.abs(rpm) > 5 ? hColor : mutedInk}>
              {simRunning ? `${rpm} RPM` : 'HM'}
            </text>
          </g>
        );
      }

      case 'water_tank': {
        const wColor = '#0284c7';
        const pBar = runtime?.pressureBar ?? 0;
        return (
          <g>
            <line x1={40} y1={24} x2={40} y2={50} stroke={wColor} strokeWidth={2.2} />
            <rect x={-50} y={-36} width={100} height={60} rx={4} fill="rgba(2,132,199,0.08)" stroke={ink} strokeWidth={2} />
            <line x1={-50} y1={-8} x2={50} y2={-8} stroke={wColor} strokeWidth={1.6} strokeDasharray="5 3" />
            <text x={0} y={10} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={wColor}>
              {simRunning ? `WATER ${pBar.toFixed(1)}b` : 'WATER TANK'}
            </text>
          </g>
        );
      }

      case 'water_pump': {
        const wColor = '#0284c7';
        const pumping = Boolean(simRunning && active);
        const bar = runtime?.pressureBar ?? 0;
        return (
          <g>
            <line x1={-45} y1={22} x2={-45} y2={45} stroke={wColor} strokeWidth={2.2} />
            <line x1={45} y1={-22} x2={45} y2={-45} stroke={pumping ? '#0ea5e9' : wColor} strokeWidth={2.2} />
            <circle cx={0} cy={0} r={24} fill={pumping ? 'rgba(14,165,233,0.16)' : isExport ? '#ffffff' : 'transparent'} stroke={pumping ? '#0ea5e9' : ink} strokeWidth={2} />
            <polygon points="-8,-14 14,0 -8,14" fill={pumping ? '#0ea5e9' : ink} />
            <text x={0} y={32} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pumping ? '#0ea5e9' : mutedInk}>
              {component.props.linkedMotorTag ?? 'M1'} · {simRunning ? `${bar.toFixed(1)}b` : 'PUMP'}
            </text>
          </g>
        );
      }

      case 'fire_hose': {
        const isOpen = Boolean(interactive?.switches[component.id]);
        const bar = runtime?.pressureBar ?? 0;
        const spraying = Boolean(simRunning && isOpen && bar > 0.6);
        return (
          <g>
            <line x1={-65} y1={0} x2={-30} y2={0} stroke={bar > 0.6 ? '#0284c7' : '#dc2626'} strokeWidth={2.4} />
            <circle cx={-12} cy={0} r={18} fill={isOpen ? 'rgba(220,38,38,0.12)' : 'transparent'} stroke="#dc2626" strokeWidth={2} />
            <polygon points="6,-8 30,-3 30,3 6,8" fill={isOpen ? '#f59e0b' : '#64748b'} stroke={ink} strokeWidth={1.2} />
            {spraying && (
              <g stroke="#0ea5e9" strokeWidth={1.8} strokeDasharray="4 3">
                <line x1={32} y1={0} x2={60} y2={-8} />
                <line x1={32} y1={0} x2={62} y2={0} />
                <line x1={32} y1={0} x2={60} y2={8} />
              </g>
            )}
            <text x={0} y={30} textAnchor="middle" fontSize={7.5} fontWeight={700} fill={spraying ? '#0284c7' : isOpen ? '#dc2626' : mutedInk}>
              {spraying ? `رش ماء ${bar.toFixed(1)}b` : isOpen ? 'صمام مفتوح' : 'خرطوم مغلق'}
            </text>
          </g>
        );
      }

      case 'plc_cpu':
      case 'plc_s7_1200_ext':
      case 'plc_logo':
      case 'plc_schneider':
      case 'plc_delta':
      case 'plc_ab':
      case 'plc_eaton': {
        const brandId = inferBrandFromType(component.type, component.props.plcBrand);
        const brand = PLC_BRAND_INFO[brandId];
        const run = simRunning && Boolean(runtime?.active) && !runtime?.fault;
        const wHalf = def.width / 2 - 4;
        const hHalf = def.height / 2 - 4;
        const topTerms = def.terminals.filter((t) => t.dy < 0);
        const botTerms = def.terminals.filter((t) => t.dy > 0);
        const langBadge = (component.props.plcProgram?.activeLanguage ?? 'lad').toUpperCase();
        return (
          <g>
            <rect
              x={-wHalf}
              y={-hHalf}
              width={wHalf * 2}
              height={hHalf * 2}
              rx={3}
              fill={isExport ? '#ffffff' : 'rgba(14, 165, 233, 0.05)'}
              stroke={run ? activeStroke : ink}
              strokeWidth={1.8}
            />
            <line x1={-wHalf} y1={0} x2={wHalf} y2={0} stroke={mutedInk} strokeWidth={1} strokeDasharray="3 3" />
            <text x={0} y={-10} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={run ? activeStroke : ink}>
              {brand.modelCode}
            </text>
            <text x={0} y={15} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              {langBadge} • {component.type === 'plc_s7_1200_ext' ? 'DI6 / DO12' : 'DI6 / DO4'}
            </text>
            {topTerms.map((t) => (
              <line key={t.id} x1={t.dx} y1={t.dy} x2={t.dx} y2={-hHalf} stroke={ink} strokeWidth={1.5} />
            ))}
            {botTerms.map((t) => (
              <line key={t.id} x1={t.dx} y1={hHalf} x2={t.dx} y2={t.dy} stroke={ink} strokeWidth={1.5} />
            ))}
          </g>
        );
      }

      case 'hmi_touch': {
        return (
          <g>
            <rect
              x={-70}
              y={-46}
              width={140}
              height={92}
              rx={4}
              fill={isExport ? '#ffffff' : 'rgba(148, 163, 184, 0.08)'}
              stroke={simRunning && energized ? activeStroke : ink}
              strokeWidth={1.6}
            />
            <rect x={-58} y={-34} width={116} height={68} rx={2} fill="none" stroke={mutedInk} strokeWidth={1} />
            <text x={0} y={0} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              [ HMI PANEL ]
            </text>
            <line x1={-45} y1={46} x2={-45} y2={50} stroke={ink} strokeWidth={1.5} />
            <line x1={0} y1={46} x2={0} y2={50} stroke={ink} strokeWidth={1.5} />
            <line x1={45} y1={46} x2={45} y2={50} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'digital_display': {
        return (
          <g>
            <rect
              x={-51}
              y={-36}
              width={102}
              height={72}
              rx={3}
              fill={isExport ? '#ffffff' : 'rgba(14, 165, 233, 0.06)'}
              stroke={simRunning && energized ? activeStroke : ink}
              strokeWidth={1.6}
            />
            <rect x={-42} y={-24} width={84} height={32} rx={2} fill="none" stroke={mutedInk} strokeWidth={1} />
            <text x={0} y={-4} textAnchor="middle" fontSize={11} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={simRunning && energized ? activeStroke : ink}>
              {simRunning ? runtime?.displayValueStr ?? '0' : `888 ${component.props.displayUnit ?? 'V'}`}
            </text>
            <text x={0} y={24} textAnchor="middle" fontSize={7} fill={mutedInk}>DISPLAY</text>
            {[-35, -10, 15, 40].map((tx) => (
              <line key={tx} x1={tx} y1={36} x2={tx} y2={40} stroke={ink} strokeWidth={1.5} />
            ))}
          </g>
        );
      }

      case 'time_clock': {
        const clkOn = simRunning && active;
        return (
          <g>
            <rect
              x={-46}
              y={-44}
              width={92}
              height={88}
              rx={3}
              fill={isExport ? '#ffffff' : 'rgba(245, 158, 11, 0.06)'}
              stroke={clkOn ? activeStroke : ink}
              strokeWidth={1.7}
            />
            <circle cx={0} cy={-12} r={16} fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={0} y1={-12} x2={0} y2={-22} stroke={ink} strokeWidth={1.5} />
            <line x1={0} y1={-12} x2={8} y2={-12} stroke={ink} strokeWidth={1.5} />
            <text x={0} y={20} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={clkOn ? activeStroke : ink}>
              RTC {component.props.clockStartHour ?? 8}-{component.props.clockStopHour ?? 17}h
            </text>
            <line x1={-30} y1={-50} x2={-30} y2={-44} stroke={ink} strokeWidth={1.5} />
            <line x1={30} y1={-50} x2={30} y2={-44} stroke={ink} strokeWidth={1.5} />
            <line x1={-30} y1={44} x2={-30} y2={50} stroke={ink} strokeWidth={1.5} />
            <line x1={0} y1={44} x2={0} y2={50} stroke={ink} strokeWidth={1.5} />
            <line x1={30} y1={44} x2={30} y2={50} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'hour_meter': {
        return (
          <g>
            <rect x={-41} y={-41} width={82} height={82} rx={4} fill="none" stroke={simRunning && energized ? activeStroke : ink} strokeWidth={1.6} />
            <circle cx={0} cy={-4} r={24} fill="none" stroke={ink} strokeWidth={1.4} />
            <line x1={0} y1={-4} x2={0} y2={-20} stroke={ink} strokeWidth={1.5} />
            <line x1={0} y1={-4} x2={12} y2={4} stroke={ink} strokeWidth={1.5} />
            <text x={0} y={32} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              h {simRunning ? ((runtime?.elapsedSeconds ?? 0) / 3600).toFixed(2) : '000.0'}
            </text>
            <line x1={-20} y1={41} x2={-20} y2={45} stroke={ink} strokeWidth={1.5} />
            <line x1={20} y1={41} x2={20} y2={45} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'programming_pc': {
        return (
          <g>
            <rect x={-52} y={-40} width={104} height={62} rx={3} fill="none" stroke={simRunning ? activeStroke : ink} strokeWidth={1.6} />
            <polygon points="-58,22 58,22 48,38 -48,38" fill="none" stroke={ink} strokeWidth={1.5} />
            <text x={0} y={-12} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              PG / SCADA PC
            </text>
            <text x={0} y={4} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fill={mutedInk}>
              LAD • FBD • ST
            </text>
            <line x1={-25} y1={38} x2={-25} y2={47} stroke={ink} strokeWidth={1.5} />
            <line x1={25} y1={38} x2={25} y2={47} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'burner_flame': {
        const firing = Boolean(simRunning && (active || energized));
        return (
          <g>
            <rect
              x={-72}
              y={-46}
              width={144}
              height={92}
              rx={4}
              fill={firing ? 'rgba(239, 68, 68, 0.12)' : isExport ? '#ffffff' : 'transparent'}
              stroke={firing ? dangerRed : ink}
              strokeWidth={1.8}
            />
            {/* Burner Flame IEC graphic */}
            <path d="M 0,-14 Q 16,-6 24,0 Q 16,6 0,14 Q 8,0 0,-14 Z" fill={firing ? dangerRed : 'none'} stroke={firing ? dangerRed : ink} strokeWidth={1.5} />
            <text x={0} y={24} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={firing ? dangerRed : ink}>
              BOILER BURNER
            </text>
            {/* Terminal lead stubs */}
            {[-50, -20, 15, 50].map((tx) => (
              <line key={tx} x1={tx} y1={-55} x2={tx} y2={-46} stroke={ink} strokeWidth={1.5} />
            ))}
            {[-50, 50].map((tx) => (
              <line key={tx} x1={tx} y1={46} x2={tx} y2={55} stroke={ink} strokeWidth={1.5} />
            ))}
          </g>
        );
      }

      case 'flame_sensor': {
        const detected = Boolean(simRunning && (active || energized));
        return (
          <g>
            <circle cx={0} cy={-2} r={22} fill="none" stroke={detected ? activeStroke : ink} strokeWidth={1.6} />
            {/* Photocell symbol */}
            <line x1={-12} y1={-2} x2={12} y2={-2} stroke={ink} strokeWidth={1.5} />
            <line x1={-6} y1={-16} x2={-2} y2={-8} stroke={detected ? liveAmber : ink} strokeWidth={1.5} />
            <line x1={2} y1={-18} x2={6} y2={-10} stroke={detected ? liveAmber : ink} strokeWidth={1.5} />
            <polygon points="-4,-7 -1,-8 -3,-11" fill={detected ? liveAmber : ink} />
            <polygon points="4,-9 7,-10 5,-13" fill={detected ? liveAmber : ink} />
            <text x={0} y={12} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={ink}>
              UV
            </text>
            <line x1={-25} y1={20} x2={-25} y2={35} stroke={ink} strokeWidth={1.5} />
            <line x1={0} y1={20} x2={0} y2={35} stroke={ink} strokeWidth={1.5} />
            <line x1={25} y1={20} x2={25} y2={35} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'load_cell': {
        const isLive = Boolean(simRunning && (active || energized));
        return (
          <g>
            {/* IEC Force / Strain Gauge Transducer Outline */}
            <rect x={-42} y={-22} width={84} height={44} rx={2} fill="none" stroke={isLive ? okEmerald : ink} strokeWidth={1.6} />
            {/* Wheatstone bridge diamond */}
            <polygon points="0,-13 14,0 0,13 -14,0" fill="none" stroke={ink} strokeWidth={1.3} />
            {/* Bridge nodes */}
            <circle cx={0} cy={-13} r={1.5} fill={ink} />
            <circle cx={14} cy={0} r={1.5} fill={ink} />
            <circle cx={0} cy={13} r={1.5} fill={ink} />
            <circle cx={-14} cy={0} r={1.5} fill={ink} />
            {/* Strain arrow */}
            <line x1={-15} y1={10} x2={15} y2={-10} stroke={isLive ? liveAmber : ink} strokeWidth={1.4} strokeLinecap="round" />
            <polygon points="16,-11 10,-12 13,-7" fill={isLive ? liveAmber : ink} />

            {/* External Force Arrow F ↓ */}
            <line x1={28} y1={-31} x2={28} y2={-23} stroke="#ef4444" strokeWidth={1.8} strokeLinecap="round" />
            <polygon points="28,-21 25,-25 31,-25" fill="#ef4444" />
            <text x={35} y={-23} fontSize={6.5} fontWeight={700} fill="#ef4444">F</text>

            <text x={-28} y={-13} fontSize={6.5} fontWeight={700} fill={ink}>LC</text>

            {/* Terminal leads down to y=35 */}
            <line x1={-33} y1={22} x2={-33} y2={35} stroke={ink} strokeWidth={1.5} />
            <line x1={-11} y1={22} x2={-11} y2={35} stroke={ink} strokeWidth={1.5} />
            <line x1={11} y1={22} x2={11} y2={35} stroke={ink} strokeWidth={1.5} />
            <line x1={33} y1={22} x2={33} y2={35} stroke={ink} strokeWidth={1.5} />

            <text x={-33} y={18} textAnchor="middle" fontSize={5} fontWeight={600} fill={ink}>+E</text>
            <text x={-11} y={18} textAnchor="middle" fontSize={5} fontWeight={600} fill={ink}>-E</text>
            <text x={11} y={18} textAnchor="middle" fontSize={5} fontWeight={600} fill={ink}>+S</text>
            <text x={33} y={18} textAnchor="middle" fontSize={5} fontWeight={600} fill={ink}>-S</text>
          </g>
        );
      }

      case 'diesel_pump': {
        const pumping = Boolean(simRunning && active);
        return (
          <g>
            {/* Pump circle */}
            <circle cx={20} cy={0} r={20} fill="none" stroke={pumping ? okEmerald : ink} strokeWidth={1.8} />
            <polygon points="12,-12 36,0 12,12" fill={pumping ? okEmerald : ink} />
            {/* Motor circle */}
            <circle cx={-24} cy={0} r={18} fill="none" stroke={pumping ? okEmerald : ink} strokeWidth={1.6} />
            <text x={-24} y={3} textAnchor="middle" fontSize={9} fontWeight={700} fill={ink}>M</text>
            <line x1={-6} y1={0} x2={0} y2={0} stroke={ink} strokeWidth={2} />
            {/* Stubs */}
            {[-35, 0, 35].map((tx) => (
              <line key={tx} x1={tx} y1={-45} x2={tx} y2={-25} stroke={ink} strokeWidth={1.5} />
            ))}
            <line x1={-45} y1={25} x2={-45} y2={45} stroke={ink} strokeWidth={1.5} />
            <line x1={45} y1={25} x2={45} y2={45} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'air_blower': {
        const blowing = Boolean(simRunning && active);
        return (
          <g>
            <circle cx={0} cy={0} r={24} fill="none" stroke={blowing ? okEmerald : ink} strokeWidth={1.8} />
            <path d="M -12,-8 C 0,-16 12,-8 16,0 C 12,8 0,16 -12,8" fill="none" stroke={blowing ? okEmerald : ink} strokeWidth={1.8} />
            <text x={0} y={15} textAnchor="middle" fontSize={7} fontWeight={700} fill={ink}>BLOWER</text>
            {[-30, 0, 30].map((tx) => (
              <line key={tx} x1={tx} y1={-45} x2={tx} y2={-24} stroke={ink} strokeWidth={1.5} />
            ))}
            <line x1={0} y1={24} x2={0} y2={45} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'fuel_tank': {
        return (
          <g>
            <rect x={-46} y={-38} width={92} height={76} rx={6} fill="none" stroke={ink} strokeWidth={1.8} />
            <line x1={-46} y1={10} x2={46} y2={10} stroke={liveAmber} strokeWidth={1.5} strokeDasharray="4 2" />
            <text x={0} y={-8} textAnchor="middle" fontSize={8} fontWeight={700} fill={ink}>FUEL TANK</text>
            <text x={0} y={24} textAnchor="middle" fontSize={6.5} fill={liveAmber}>DIESEL</text>
            {/* Stubs */}
            <line x1={-30} y1={-50} x2={-30} y2={-38} stroke={ink} strokeWidth={1.5} />
            <line x1={30} y1={-50} x2={30} y2={-38} stroke={ink} strokeWidth={1.5} />
            <line x1={-40} y1={38} x2={-40} y2={50} stroke={ink} strokeWidth={1.5} />
            <line x1={40} y1={38} x2={40} y2={50} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'electric_hoist': {
        const hoisting = Boolean(simRunning && active);
        return (
          <g>
            {/* Motor Circle with M and Brake Symbol */}
            <circle cx={-24} cy={0} r={22} fill="none" stroke={hoisting ? liveAmber : ink} strokeWidth={1.8} />
            <text x={-24} y={3} textAnchor="middle" fontSize={11} fontWeight={700} fill={ink}>M</text>
            <text x={-24} y={13} textAnchor="middle" fontSize={6.5} fontWeight={700} fill={mutedInk}>3~</text>
            {/* Drum & Hook */}
            <rect x={6} y={-16} width={36} height={32} rx={2} fill="none" stroke={ink} strokeWidth={1.5} />
            <line x1={24} y1={16} x2={24} y2={36} stroke={ink} strokeWidth={2} />
            <path d="M 24,36 C 24,42 16,44 16,40 C 16,36 28,36 28,42" fill="none" stroke={ink} strokeWidth={2} />
            {/* Brake shoe symbol */}
            <path d="M -44,-8 C -40,-16 -40,16 -44,8" fill="none" stroke={dangerRed} strokeWidth={2} />
            {/* Stubs */}
            {[-50, -20, 10, 45].map((tx) => (
              <line key={tx} x1={tx} y1={-60} x2={tx} y2={-30} stroke={ink} strokeWidth={1.5} />
            ))}
            <line x1={-35} y1={30} x2={-35} y2={60} stroke={ink} strokeWidth={1.5} />
            <line x1={35} y1={30} x2={35} y2={60} stroke={ink} strokeWidth={1.5} />
          </g>
        );
      }

      case 'forklift_controller_48v': {
        const sasActive = simRunning && !runtime?.fault;
        return (
          <g>
            <rect
              x={-88}
              y={-56}
              width={176}
              height={112}
              rx={4}
              fill={isExport ? '#ffffff' : 'rgba(234, 88, 12, 0.05)'}
              stroke={sasActive ? activeStroke : ink}
              strokeWidth={1.8}
            />
            <text x={0} y={-10} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={sasActive ? activeStroke : ink}>
              TOYOTA SAS 48V ECU
            </text>
            <text x={0} y={6} textAnchor="middle" fontSize={7} fill={mutedInk}>
              TRACTION & HYDRAULIC MAST CONTROLLER
            </text>
            {/* Lead stubs top */}
            {[-70, -45, -15, 15, 45, 70].map((tx) => (
              <line key={tx} x1={tx} y1={-60} x2={tx} y2={-56} stroke={ink} strokeWidth={1.5} />
            ))}
            {/* Lead stubs bottom */}
            {[-50, -15, 20, 55].map((tx) => (
              <line key={tx} x1={tx} y1={56} x2={tx} y2={60} stroke={ink} strokeWidth={1.5} />
            ))}
          </g>
        );
      }

      case 'hydraulic_tilt_cyl': {
        const hColor = '#ea580c';
        return (
          <g>
            <line x1={-50} y1={22} x2={-50} y2={40} stroke={hColor} strokeWidth={2.2} />
            <line x1={50} y1={22} x2={50} y2={40} stroke={hColor} strokeWidth={2.2} />
            <rect x={-58} y={-18} width={76} height={36} rx={3} fill="none" stroke={ink} strokeWidth={1.8} />
            <line x1={-20} y1={-18} x2={-20} y2={18} stroke={ink} strokeWidth={2} />
            <line x1={-20} y1={0} x2={58} y2={0} stroke={ink} strokeWidth={3} />
            {/* Tilt arrows */}
            <path d="M 28,-10 L 36,-10 L 32,-16 Z" fill={hColor} />
            <path d="M 44,10 L 36,10 L 40,16 Z" fill={hColor} />
            <text x={-24} y={28} textAnchor="middle" fontSize={7} fontWeight={700} fill={hColor}>
              TILT (A/B)
            </text>
          </g>
        );
      }

      case 'hydraulic_sideshift_cyl': {
        const hColor = '#ea580c';
        return (
          <g>
            <line x1={-50} y1={20} x2={-50} y2={40} stroke={hColor} strokeWidth={2.2} />
            <line x1={50} y1={20} x2={50} y2={40} stroke={hColor} strokeWidth={2.2} />
            <rect x={-48} y={-18} width={96} height={36} rx={3} fill="none" stroke={ink} strokeWidth={1.8} />
            <line x1={0} y1={-18} x2={0} y2={18} stroke={ink} strokeWidth={2.2} />
            <line x1={-66} y1={0} x2={66} y2={0} stroke={ink} strokeWidth={3} />
            <path d="M -62,-6 L -70,0 L -62,6 Z" fill={hColor} />
            <path d="M 62,-6 L 70,0 L 62,6 Z" fill={hColor} />
            <text x={0} y={29} textAnchor="middle" fontSize={7} fontWeight={700} fill={hColor}>
              SIDE-SHIFT (◄ ►)
            </text>
          </g>
        );
      }

      case 'forklift_mast_forks': {
        const hColor = '#ea580c';
        const liftPct = simRunning ? Math.round(runtime?.strokePct ?? 0) : 0;
        const shiftMm = simRunning ? Math.round((((runtime?.sideShiftPct ?? 50) - 50) / 50) * 100) : 0;
        const tiltPct = simRunning ? (runtime?.tiltPct ?? 50) : 50;
        const tiltDeg = tiltPct >= 50 ? ((tiltPct - 50) / 50) * 6 : ((tiltPct - 50) / 50) * 10;
        return (
          <g>
            <rect
              x={-164}
              y={-136}
              width={328}
              height={264}
              rx={6}
              fill={isExport ? '#ffffff' : 'rgba(234, 88, 12, 0.04)'}
              stroke={ink}
              strokeWidth={1.8}
              strokeDasharray="6,4"
            />
            <text x={0} y={-114} textAnchor="middle" fontSize={10} fontWeight={700} fill={hColor}>
              FORKLIFT 3-AXIS HYDRAULIC MAST & FORKS (ISO 1219)
            </text>
            {/* Three ISO Double-Acting Cylinder Symbols */}
            {[
              { cx: -100, label: 'LIFT (▲▼)', val: `${liftPct}%`, pA: -125, pB: -75 },
              { cx: 0, label: 'SHIFT (◄►)', val: `${shiftMm >= 0 ? `+${shiftMm}` : shiftMm}mm`, pA: -25, pB: 25 },
              { cx: 100, label: 'TILT (↷↶)', val: `${tiltDeg >= 0 ? `+${tiltDeg.toFixed(1)}` : tiltDeg.toFixed(1)}°`, pA: 75, pB: 125 },
            ].map((ax) => (
              <g key={ax.label}>
                <rect x={ax.cx - 34} y={-76} width={68} height={116} rx={3} fill="none" stroke={ink} strokeWidth={1.6} />
                <line x1={ax.cx - 34} y1={-18} x2={ax.cx + 34} y2={-18} stroke={ink} strokeWidth={2} />
                <line x1={ax.cx} y1={-18} x2={ax.cx} y2={-98} stroke={ink} strokeWidth={3} />
                <line x1={ax.pA} y1={40} x2={ax.pA} y2={145} stroke={hColor} strokeWidth={2.2} />
                <line x1={ax.pB} y1={40} x2={ax.pB} y2={145} stroke={hColor} strokeWidth={2.2} />
                <text x={ax.cx} y={66} textAnchor="middle" fontSize={8} fontWeight={700} fill={ink}>
                  {ax.label}
                </text>
                <text x={ax.cx} y={84} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={hColor}>
                  {ax.val}
                </text>
              </g>
            ))}
            {/* Mechanical Fork Linkage Bar */}
            <line x1={-100} y1={-98} x2={100} y2={-98} stroke={ink} strokeWidth={2.4} strokeDasharray="4,3" />
          </g>
        );
      }

      case 'mechanical_gearbox': {
        const rpm = Math.round(runtime?.rpm ?? 0);
        const ratio = component.props.gearRatio ?? 7.5;
        const outRpm = Math.round(rpm / Math.max(0.5, ratio));
        return (
          <g>
            <line x1={-50} y1={-70} x2={-50} y2={-42} stroke={ink} strokeWidth={2} />
            <line x1={0} y1={-70} x2={0} y2={-42} stroke={ink} strokeWidth={2} />
            <line x1={50} y1={-70} x2={50} y2={-42} stroke={ink} strokeWidth={2} />
            <rect x={-82} y={-42} width={164} height={96} rx={6} fill={active ? 'rgba(14,165,233,0.08)' : isExport ? '#ffffff' : 'transparent'} stroke={active ? '#0284c7' : ink} strokeWidth={1.8} />
            {/* Drive Motor Circle + Meshing Gear Circles */}
            <circle cx={-38} cy={0} r={22} fill="none" stroke={ink} strokeWidth={1.6} />
            <text x={-38} y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill={ink}>M3~</text>
            <line x1={-16} y1={0} x2={2} y2={0} stroke={ink} strokeWidth={2.4} />
            <circle cx={20} cy={-8} r={14} fill="none" stroke={ink} strokeWidth={1.5} strokeDasharray="3,2" />
            <circle cx={46} cy={12} r={20} fill="none" stroke={ink} strokeWidth={1.6} strokeDasharray="4,2" />
            <text x={0} y={44} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#0284c7' : mutedInk}>
              {simRunning ? `IN ${rpm} -> OUT ${outRpm} RPM` : `GEARBOX ${ratio}:1`}
            </text>
          </g>
        );
      }
    }
  };

  return (
    <g>
      <g transform={`rotate(${component.rotation})`}>{renderBody()}</g>

      {/* Terminal markers and tiny IEC terminal numbers */}
      {def.terminals.map((t) => {
        const angle = (component.rotation * Math.PI) / 180;
        const rx = Math.round(t.dx * Math.cos(angle) - t.dy * Math.sin(angle));
        const ry = Math.round(t.dx * Math.sin(angle) + t.dy * Math.cos(angle));
        // Offset label slightly inside from terminal
        const lx = rx === 0 ? 10 : rx + (rx < 0 ? 8 : -8);
        const ly = ry === 0 ? -7 : ry + (ry < 0 ? 12 : -5);
        return (
          <g key={t.id} pointerEvents="none">
            <circle
              cx={rx}
              cy={ry}
              r={isExport ? 2.7 : 2.3}
              fill={isExport ? '#0f172a' : mutedInk}
              opacity={isExport ? 0.95 : 0.75}
            />
            {component.type !== 'supply_3ph' &&
              component.type !== 'supply_1ph' &&
              component.type !== 'supply_dc48' &&
              component.type !== 'supply_dc24' &&
              component.type !== 'supply_dc12' && (
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize={isExport ? 8.5 : 7.5}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={isExport ? 700 : 500}
                  fill={mutedInk}
                  stroke={isExport ? '#ffffff' : 'none'}
                  strokeWidth={isExport ? 2.4 : 0}
                  style={isExport ? { paintOrder: 'stroke' } : undefined}
                >
                  {t.label}
                </text>
              )}
          </g>
        );
      })}

      {/* Component Tag & Arabic Label */}
      {component.tag && (
        <text
          x={def.width / 2 + 8}
          y={-4}
          textAnchor="start"
          fontSize={isExport ? 12.5 : 11}
          fontFamily="IBM Plex Mono, monospace"
          fontWeight={700}
          fill={isExport ? '#000000' : energized || active ? activeStroke : ink}
          stroke={isExport ? '#ffffff' : 'none'}
          strokeWidth={isExport ? 2.8 : 0}
          style={isExport ? { paintOrder: 'stroke' } : undefined}
          pointerEvents="none"
        >
          {component.tag}
        </text>
      )}
      {component.label && (
        <text
          x={def.width / 2 + 8}
          y={isExport ? 10 : 9}
          textAnchor="start"
          fontSize={isExport ? 10 : 9}
          fontWeight={isExport ? 600 : 400}
          fill={isExport ? '#1e293b' : mutedInk}
          stroke={isExport ? '#ffffff' : 'none'}
          strokeWidth={isExport ? 2.4 : 0}
          style={isExport ? { paintOrder: 'stroke' } : undefined}
          pointerEvents="none"
        >
          {component.label}
        </text>
      )}
    </g>
  );
};
