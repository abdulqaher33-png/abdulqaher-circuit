import React from 'react';
import { COMPONENT_CATALOG, rotateOffset } from '../data/componentCatalog';
import { getPlcBrandOutLabels, inferBrandFromType, PLC_BRAND_INFO } from '../engine/plcEngine';
import { CircuitComponent, ComponentSimRuntime, InteractiveStates } from '../types/circuit';

interface RealisticComponent2DProps {
  component: CircuitComponent;
  runtime?: ComponentSimRuntime;
  interactive?: InteractiveStates;
  simRunning?: boolean;
  isExport?: boolean;
}

const LAMP_COLORS: Record<string, { main: string; glow: string; dark: string }> = {
  green: { main: '#22c55e', glow: '#86efac', dark: '#15803d' },
  red: { main: '#ef4444', glow: '#fca5a5', dark: '#b91c1c' },
  amber: { main: '#f59e0b', glow: '#fde68a', dark: '#b45309' },
  blue: { main: '#0ea5e9', glow: '#7dd3fc', dark: '#0369a1' },
};

export const RealisticComponent2D: React.FC<RealisticComponent2DProps> = ({
  component,
  runtime,
  interactive,
  simRunning = false,
  isExport = false,
}) => {
  const def = COMPONENT_CATALOG[component.type];
  const energized = simRunning && Boolean(runtime?.energized);
  const active = simRunning && Boolean(runtime?.active);

  const renderHardware = () => {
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
            {/* 3D Depth shadow */}
            <rect x={-96} y={-28} width={196} height={54} rx={5} fill="#0f172a" opacity={0.18} />
            {/* Main terminal block housing */}
            <rect x={-98} y={-32} width={196} height={52} rx={5} fill="#334155" stroke="#1e293b" strokeWidth={1.5} />
            <rect x={-94} y={-28} width={188} height={20} rx={3} fill="#475569" />
            <text x={0} y={-15} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#f8fafc">
              توزيع ثلاثي الطور 380V
            </text>
            {cols.map((col) => (
              <g key={col.id}>
                <rect x={col.x - 13} y={-4} width={26} height={24} rx={3} fill="#1e293b" stroke="#64748b" strokeWidth={0.8} />
                <circle cx={col.x} cy={8} r={6} fill="#d97706" stroke="#92400e" strokeWidth={1} />
                <line x1={col.x - 4} y1={8} x2={col.x + 4} y2={8} stroke="#451a03" strokeWidth={1.5} />
                <line x1={col.x} y1={20} x2={col.x} y2={40} stroke={col.c} strokeWidth={3} />
                <text x={col.x} y={-6} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#e2e8f0">
                  {col.id}
                </text>
              </g>
            ))}
          </g>
        );
      }

      case 'supply_dc48': {
        return (
          <g>
            {/* Battery Steel Tray Drop Shadow */}
            <rect x={-62} y={-28} width={124} height={56} rx={5} fill="#0f172a" opacity={0.2} />
            {/* Toyota Industrial Steel Tray (Orange/Anthracite) */}
            <rect x={-64} y={-32} width={128} height={54} rx={5} fill="#1e293b" stroke="#ea580c" strokeWidth={2} />
            <rect x={-60} y={-28} width={120} height={18} rx={2} fill="#ea580c" />
            <text x={0} y={-16} textAnchor="middle" fontSize={8} fontWeight={700} fill="#ffffff">
              TOYOTA 48V TRACTION BATTERY
            </text>
            {/* 6 cell interlinks representing 24 industrial cells in series */}
            {[-44, -26, -8, 10, 28, 46].map((cx) => (
              <g key={cx}>
                <rect x={cx - 7} y={-6} width={14} height={14} rx={2} fill="#334155" stroke="#64748b" strokeWidth={0.8} />
                <circle cx={cx} cy={1} r={3.5} fill="#94a3b8" />
              </g>
            ))}
            {/* Lead busbar connectors */}
            <line x1={-37} y1={1} x2={-33} y2={1} stroke="#cbd5e1" strokeWidth={2} />
            <line x1={-1} y1={1} x2={3} y2={1} stroke="#cbd5e1" strokeWidth={2} />
            <line x1={35} y1={1} x2={39} y2={1} stroke="#cbd5e1" strokeWidth={2} />
            {/* REMA High Current 48V Quick Disconnect Terminals */}
            <line x1={-35} y1={12} x2={-35} y2={40} stroke="#dc2626" strokeWidth={3.5} />
            <line x1={35} y1={12} x2={35} y2={40} stroke="#18181b" strokeWidth={3.5} />
            <circle cx={-35} cy={14} r={5} fill="#dc2626" />
            <circle cx={35} cy={14} r={5} fill="#18181b" />
            <text x={-35} y={17} textAnchor="middle" fontSize={6} fontWeight={700} fill="#ffffff">+</text>
            <text x={35} y={17} textAnchor="middle" fontSize={6} fontWeight={700} fill="#ffffff">-</text>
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
            <rect x={-56} y={-28} width={116} height={54} rx={5} fill="#0f172a" opacity={0.18} />
            <rect x={-58} y={-32} width={116} height={52} rx={5} fill="#334155" stroke="#1e293b" strokeWidth={1.5} />
            <rect x={-54} y={-28} width={108} height={18} rx={3} fill="#475569" />
            <text x={0} y={-15} textAnchor="middle" fontSize={9} fontWeight={700} fill="#f8fafc">
              220V AC
            </text>
            {cols.map((col) => (
              <g key={col.id}>
                <rect x={col.x - 12} y={-5} width={24} height={24} rx={3} fill="#1e293b" stroke="#64748b" strokeWidth={0.8} />
                <circle cx={col.x} cy={7} r={5.5} fill="#d97706" stroke="#92400e" strokeWidth={1} />
                <line x1={col.x} y1={19} x2={col.x} y2={40} stroke={col.c} strokeWidth={3} />
                <text x={col.x} y={-7} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#e2e8f0">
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
            <rect x={-36} y={-28} width={76} height={54} rx={5} fill="#0f172a" opacity={0.18} />
            <rect x={-38} y={-32} width={76} height={52} rx={5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={-33} y={-27} width={66} height={22} rx={2} fill="#334155" />
            <text x={0} y={-13} textAnchor="middle" fontSize={9} fontWeight={700} fill="#38bdf8">
              24V DC PSU
            </text>
            <circle cx={22} cy={-21} r={2.5} fill="#22c55e" />
            <circle cx={-20} cy={8} r={5} fill="#dc2626" stroke="#991b1b" strokeWidth={1} />
            <circle cx={20} cy={8} r={5} fill="#2563eb" stroke="#1e40af" strokeWidth={1} />
            <line x1={-20} y1={13} x2={-20} y2={40} stroke="#dc2626" strokeWidth={3} />
            <line x1={20} y1={13} x2={20} y2={40} stroke="#2563eb" strokeWidth={3} />
          </g>
        );
      }

      case 'supply_dc12': {
        return (
          <g>
            <rect x={-36} y={-28} width={76} height={54} rx={5} fill="#0f172a" opacity={0.18} />
            <rect x={-38} y={-32} width={76} height={52} rx={5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={-33} y={-27} width={66} height={22} rx={2} fill="#334155" />
            <text x={0} y={-13} textAnchor="middle" fontSize={9} fontWeight={700} fill="#f97316">
              12V DC PSU
            </text>
            <circle cx={22} cy={-21} r={2.5} fill="#22c55e" />
            <circle cx={-20} cy={8} r={5} fill="#ea580c" stroke="#c2410c" strokeWidth={1} />
            <circle cx={20} cy={8} r={5} fill="#0284c7" stroke="#0369a1" strokeWidth={1} />
            <line x1={-20} y1={13} x2={-20} y2={40} stroke="#ea580c" strokeWidth={3} />
            <line x1={20} y1={13} x2={20} y2={40} stroke="#0284c7" strokeWidth={3} />
          </g>
        );
      }

      case 'mcb_3p': {
        const autoTripped = simRunning && Boolean(interactive?.trippedAuto?.[component.id]);
        const isOn = simRunning
          ? interactive?.switches[component.id] !== false && !autoTripped
          : component.props.initialOn !== false;
        const rating = component.props.tripCurrent ?? 25;
        const xs = [-40, 0, 40];
        return (
          <g>
            <rect x={-56} y={-32} width={118} height={70} rx={5} fill="#0f172a" opacity={0.16} />
            {/* DIN Breaker White/Light-Grey Body */}
            <rect x={-59} y={-36} width={118} height={72} rx={4} fill="#f1f5f9" stroke={autoTripped ? '#dc2626' : '#94a3b8'} strokeWidth={autoTripped ? 1.8 : 1.4} />
            <rect x={-59} y={-18} width={118} height={36} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={1} />
            {/* Top & bottom brass screws */}
            {xs.map((x, i) => (
              <g key={i}>
                <line x1={x} y1={-40} x2={x} y2={-32} stroke="#475569" strokeWidth={3} />
                <line x1={x} y1={32} x2={x} y2={40} stroke="#475569" strokeWidth={3} />
                <circle cx={x} cy={-27} r={5} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
                <circle cx={x} cy={27} r={5} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
                <rect x={x - 6} y={-14} width={12} height={28} rx={2} fill="#cbd5e1" />
              </g>
            ))}
            {/* Linked Toggle Bar */}
            <rect
              x={-48}
              y={isOn ? -12 : 2}
              width={96}
              height={11}
              rx={2.5}
              fill={autoTripped ? '#dc2626' : isOn ? '#0284c7' : '#64748b'}
              stroke="#0f172a"
              strokeWidth={0.9}
            />
            <rect
              x={-16}
              y={isOn ? 6 : -14}
              width={32}
              height={8}
              rx={1.5}
              fill={autoTripped ? '#f59e0b' : isOn ? '#ef4444' : '#22c55e'}
            />
            <text x={0} y={isOn ? 12 : -8} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#ffffff">
              {autoTripped ? 'TRIP' : isOn ? `C${rating} ON` : `C${rating} OFF`}
            </text>
          </g>
        );
      }

      case 'mcb_1p': {
        const autoTripped = simRunning && Boolean(interactive?.trippedAuto?.[component.id]);
        const isOn = simRunning
          ? interactive?.switches[component.id] !== false && !autoTripped
          : component.props.initialOn !== false;
        const rating = component.props.tripCurrent ?? 10;
        return (
          <g>
            <rect x={-22} y={-32} width={50} height={70} rx={4} fill="#0f172a" opacity={0.16} />
            <rect x={-25} y={-36} width={50} height={72} rx={4} fill="#f1f5f9" stroke={autoTripped ? '#dc2626' : '#94a3b8'} strokeWidth={autoTripped ? 1.8 : 1.4} />
            <rect x={-25} y={-17} width={50} height={34} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={1} />
            <line x1={0} y1={-40} x2={0} y2={-32} stroke="#475569" strokeWidth={3} />
            <line x1={0} y1={32} x2={0} y2={40} stroke="#475569" strokeWidth={3} />
            <circle cx={0} cy={-27} r={5} fill="#d97706" stroke="#78350f" strokeWidth={0.9} />
            <circle cx={0} cy={27} r={5} fill="#d97706" stroke="#78350f" strokeWidth={0.9} />
            <rect
              x={-14}
              y={isOn ? -12 : 2}
              width={28}
              height={10}
              rx={2}
              fill={autoTripped ? '#dc2626' : isOn ? '#0284c7' : '#64748b'}
              stroke="#0f172a"
              strokeWidth={0.8}
            />
            <rect x={-11} y={isOn ? 5 : -14} width={22} height={7} rx={1.5} fill={autoTripped ? '#f59e0b' : isOn ? '#ef4444' : '#22c55e'} />
            <text x={0} y={isOn ? 10.5 : -8.5} textAnchor="middle" fontSize={5.5} fontWeight={700} fill="#ffffff">
              {autoTripped ? 'TRIP' : `C${rating}`}
            </text>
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
            <rect x={-16} y={-32} width={36} height={68} rx={4} fill="#0f172a" opacity={0.14} />
            <rect x={-18} y={-35} width={36} height={70} rx={4} fill="#f8fafc" stroke={blown ? '#dc2626' : '#94a3b8'} strokeWidth={1.3} />
            <line x1={0} y1={-40} x2={0} y2={-30} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={30} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            {/* Ceramic cartridge */}
            <rect x={-8} y={-22} width={16} height={44} rx={3} fill="#e2e8f0" stroke="#64748b" strokeWidth={1} />
            <rect x={-9} y={-22} width={18} height={8} rx={1} fill="#d97706" />
            <rect x={-9} y={14} width={18} height={8} rx={1} fill="#d97706" />
            <circle cx={0} cy={0} r={4} fill={blown ? '#ef4444' : '#22c55e'} />
          </g>
        );
      }

      case 'contactor_poles':
      case 'contactor_coil':
      case 'relay_coil': {
        const is3P = component.type === 'contactor_poles';
        const isRelay = component.type === 'relay_coil';
        const w = is3P ? 116 : 64;
        const pulledIn = is3P ? active : energized;
        const xs = is3P ? [-40, 0, 40] : [0];
        return (
          <g>
            {/* Shadow */}
            <rect x={-w / 2 + 3} y={-32} width={w} height={70} rx={5} fill="#0f172a" opacity={0.22} />
            {/* Industrial dark charcoal contactor casing */}
            <rect
              x={-w / 2}
              y={-35}
              width={w}
              height={70}
              rx={5}
              fill={isRelay ? '#1e293b' : '#27272a'}
              stroke="#09090b"
              strokeWidth={1.4}
            />
            {/* Front beveled face */}
            <rect
              x={-w / 2 + 5}
              y={-18}
              width={w - 10}
              height={36}
              rx={3}
              fill={isRelay ? '#334155' : '#3f3f46'}
              stroke="#52525b"
              strokeWidth={1}
            />
            {/* Brass Terminals */}
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-32} stroke="#94a3b8" strokeWidth={2.5} />
                <line x1={x} y1={32} x2={x} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
                <circle cx={x} cy={-27} r={4.5} fill="#d97706" stroke="#78350f" strokeWidth={0.9} />
                <circle cx={x} cy={27} r={4.5} fill="#d97706" stroke="#78350f" strokeWidth={0.9} />
              </g>
            ))}
            {/* Moving Armature Window & Plunger Flag */}
            <rect x={-16} y={-10} width={32} height={20} rx={2} fill="#18181b" stroke="#71717a" strokeWidth={0.9} />
            <rect
              x={-11}
              y={pulledIn ? -5 : -8}
              width={22}
              height={12}
              rx={2}
              fill={pulledIn ? '#0ea5e9' : '#e4e4e7'}
              stroke="#0f172a"
              strokeWidth={0.8}
            />
            {pulledIn && <circle cx={19} cy={-12} r={3} fill="#22c55e" />}
            {simRunning && runtime?.fault && <circle cx={19} cy={-12} r={3.5} fill="#ef4444" />}
            <text x={0} y={16} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fill="#a1a1aa">
              {is3P ? `AC3 ${component.props.ratedAmps ?? 25}A` : `${component.props.coilVoltage ?? '220V AC'}`}
            </text>
          </g>
        );
      }

      case 'aux_no':
      case 'aux_nc':
      case 'timer_no':
      case 'timer_nc':
      case 'overload_nc':
      case 'overload_no': {
        const isNc = component.type.endsWith('_nc');
        const closed =
          component.type === 'aux_no' || component.type === 'timer_no' || component.type === 'overload_no'
            ? active
            : component.type === 'overload_nc'
            ? (simRunning ? Boolean(runtime?.active) : true)
            : (simRunning ? Boolean(runtime?.active) : true);
        return (
          <g>
            <rect x={-23} y={-31} width={50} height={66} rx={4} fill="#0f172a" opacity={0.16} />
            <rect x={-26} y={-34} width={52} height={68} rx={4} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.3} />
            <line x1={0} y1={-40} x2={0} y2={-30} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={30} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            <circle cx={0} cy={-26} r={4.5} fill="#d97706" />
            <circle cx={0} cy={26} r={4.5} fill="#d97706" />
            <rect x={-18} y={-15} width={36} height={30} rx={3} fill="#1e293b" />
            {/* Internal contact animation */}
            <line x1={0} y1={-12} x2={0} y2={-5} stroke="#94a3b8" strokeWidth={2} />
            <line x1={0} y1={5} x2={0} y2={12} stroke="#94a3b8" strokeWidth={2} />
            <line
              x1={0}
              y1={6}
              x2={closed ? 0 : -10}
              y2={-6}
              stroke={closed ? '#22c55e' : '#f59e0b'}
              strokeWidth={2.4}
            />
            <text x={0} y={22} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#334155">
              {isNc ? 'NC' : 'NO'}
            </text>
          </g>
        );
      }

      case 'overload_power': {
        const tripped = simRunning && runtime?.fault === 'overload_tripped';
        const thermalPct = Math.min(100, runtime?.thermalLoadPct ?? 0);
        const xs = [-40, 0, 40];
        return (
          <g>
            <rect x={-56} y={-32} width={118} height={70} rx={5} fill="#0f172a" opacity={0.18} />
            <rect x={-59} y={-35} width={118} height={70} rx={5} fill="#27272a" stroke={tripped ? '#ef4444' : '#09090b'} strokeWidth={1.4} />
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-32} stroke="#b45309" strokeWidth={3} />
                <line x1={x} y1={32} x2={x} y2={40} stroke="#b45309" strokeWidth={3} />
                <circle cx={x} cy={27} r={4.5} fill="#d97706" />
              </g>
            ))}
            <rect x={-48} y={-20} width={96} height={38} rx={3} fill="#3f3f46" stroke="#52525b" strokeWidth={1} />
            {/* Dial */}
            <circle cx={-20} cy={-2} r={11} fill="#18181b" stroke="#a1a1aa" strokeWidth={1.2} />
            <line x1={-20} y1={-2} x2={-13} y2={-8} stroke="#f59e0b" strokeWidth={2} />
            {/* Reset & Test buttons */}
            <rect x={6} y={-11} width={14} height={14} rx={2} fill="#2563eb" />
            <rect x={26} y={-11} width={14} height={14} rx={2} fill="#dc2626" />
            {/* Trip & Thermal indicator */}
            <rect x={6} y={7} width={34} height={8} rx={2} fill={tripped ? '#ef4444' : '#18181b'} />
            {!tripped && thermalPct > 5 && (
              <rect x={6} y={7} width={(34 * thermalPct) / 100} height={8} rx={2} fill={thermalPct > 70 ? '#ef4444' : '#f59e0b'} />
            )}
            <text x={23} y={13} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#ffffff">
              {tripped ? 'TRIP' : `${component.props.tripCurrent ?? 10}A`}
            </text>
          </g>
        );
      }

      case 'timer_on':
      case 'timer_off': {
        const delay = component.props.delaySeconds ?? 4;
        const elapsed = runtime?.elapsedSeconds ?? 0;
        return (
          <g>
            <rect x={-28} y={-32} width={60} height={70} rx={5} fill="#0f172a" opacity={0.18} />
            <rect x={-30} y={-35} width={60} height={70} rx={5} fill="#334155" stroke="#0f172a" strokeWidth={1.4} />
            <line x1={0} y1={-40} x2={0} y2={-32} stroke="#94a3b8" strokeWidth={2.5} />
            <line x1={0} y1={32} x2={0} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
            {/* Digital OLED / Dial Faceplate */}
            <rect x={-23} y={-23} width={46} height={46} rx={3} fill="#0f172a" stroke="#475569" strokeWidth={1} />
            <circle cx={-15} cy={-16} r={2.5} fill={energized ? '#22c55e' : '#334155'} />
            <circle cx={15} cy={-16} r={2.5} fill={active ? '#f59e0b' : '#334155'} />
            <text x={0} y={-4} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">
              {component.type === 'timer_on' ? 'TON' : 'TOF'}
            </text>
            <text x={0} y={11} textAnchor="middle" fontSize={11} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#4ade80' : '#38bdf8'}>
              {simRunning ? `${elapsed.toFixed(1)}s` : `${delay}s`}
            </text>
          </g>
        );
      }

      case 'motor_3ph':
      case 'motor_3ph_sd': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 12;
        const running = energized && runtime?.direction !== 'none';
        const dirClass =
          spinning ? (runtime?.direction === 'ccw' ? 'animate-motor-ccw' : 'animate-motor-cw') : '';
        return (
          <g>
            {/* Top wires to junction box */}
            <line x1={-40} y1={-40} x2={-18} y2={-22} stroke="#b45309" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={40} y1={-40} x2={18} y2={-22} stroke="#7c3aed" strokeWidth={2.5} />
            {component.type === 'motor_3ph_sd' && (
              <>
                <line x1={-40} y1={40} x2={-18} y2={22} stroke="#7c3aed" strokeWidth={2.5} />
                <line x1={0} y1={40} x2={0} y2={24} stroke="#b45309" strokeWidth={2.5} />
                <line x1={40} y1={40} x2={18} y2={22} stroke="#0284c7" strokeWidth={2.5} />
              </>
            )}
            {/* Cast-iron motor shadow & mounting feet */}
            <rect x={-32} y={24} width={64} height={9} rx={2} fill="#334155" />
            <circle cx={2} cy={4} r={30} fill="#0f172a" opacity={0.22} />
            {/* Ribbed Blue Industrial Motor Housing */}
            <circle cx={0} cy={2} r={29} fill="#1d4ed8" stroke={runtime?.fault ? '#dc2626' : '#1e3a8a'} strokeWidth={2} />
            <circle cx={0} cy={2} r={23} fill="#1e40af" stroke="#60a5fa" strokeWidth={0.8} strokeDasharray="3 2" />
            {/* Cooling Fan / Shaft Rotor */}
            <g style={{ transformOrigin: '0px 2px' }} className={dirClass}>
              <circle cx={0} cy={2} r={17} fill="#0f172a" stroke="#334155" strokeWidth={1} />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <rect
                  key={deg}
                  x={-2}
                  y={-15}
                  width={4}
                  height={12}
                  rx={1.5}
                  fill={running ? '#38bdf8' : '#94a3b8'}
                  transform={`rotate(${deg} 0 2)`}
                />
              ))}
              <circle cx={0} cy={2} r={6} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
            </g>
            {/* Top Junction Box */}
            <rect x={-14} y={-28} width={28} height={11} rx={2} fill="#1e3a8a" stroke="#93c5fd" strokeWidth={0.8} />
            {simRunning && (running || rpm > 0) && (
              <text x={0} y={44} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={running ? '#059669' : '#64748b'}>
                {rpm} RPM · {runtime?.currentAmps ?? 0}A{component.type === 'motor_3ph_sd' && runtime?.windingMode && runtime.windingMode !== 'none' ? ` (${runtime.windingMode === 'star' ? 'Y' : 'Δ'})` : ''}
              </text>
            )}
          </g>
        );
      }

      case 'motor_1ph': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 12;
        const running = energized;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            <circle cx={2} cy={2} r={24} fill="#0f172a" opacity={0.2} />
            <circle cx={0} cy={0} r={24} fill="#0369a1" stroke="#0c4a6e" strokeWidth={2} />
            <g style={{ transformOrigin: '0px 0px' }} className={spinning ? 'animate-motor-cw' : ''}>
              <circle cx={0} cy={0} r={14} fill="#0f172a" />
              {[0, 90, 180, 270].map((deg) => (
                <rect
                  key={deg}
                  x={-2}
                  y={-12}
                  width={4}
                  height={10}
                  rx={1}
                  fill={running ? '#4ade80' : '#94a3b8'}
                  transform={`rotate(${deg} 0 0)`}
                />
              ))}
              <circle cx={0} cy={0} r={5} fill="#e2e8f0" />
            </g>
            {simRunning && (running || rpm > 0) && (
              <text x={0} y={36} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={running ? '#059669' : '#64748b'}>
                {rpm} RPM · {runtime?.currentAmps ?? 0}A
              </text>
            )}
          </g>
        );
      }

      case 'vfd_inverter': {
        const hz = simRunning ? runtime?.outputFreqHz ?? 0 : component.props.vfdFreqHz ?? 50;
        const active = simRunning && Boolean(runtime?.active);
        const dir = runtime?.direction ?? 'none';
        return (
          <g>
            {/* Top 3-phase input leads */}
            <line x1={-40} y1={-60} x2={-40} y2={-46} stroke="#b45309" strokeWidth={2.5} />
            <line x1={0} y1={-60} x2={0} y2={-46} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={40} y1={-60} x2={40} y2={-46} stroke="#7c3aed" strokeWidth={2.5} />
            {/* Bottom U/V/W motor output leads */}
            <line x1={-40} y1={46} x2={-40} y2={60} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={46} x2={0} y2={60} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={40} y1={46} x2={40} y2={60} stroke="#eab308" strokeWidth={2.5} />
            {/* Control leads */}
            <line x1={62} y1={-20} x2={80} y2={-20} stroke="#16a34a" strokeWidth={2} />
            <line x1={62} y1={20} x2={80} y2={20} stroke="#f97316" strokeWidth={2} />
            <line x1={-80} y1={0} x2={-62} y2={0} stroke="#64748b" strokeWidth={2} />

            {/* Chassis shadow & body */}
            <rect x={-60} y={-44} width={124} height={92} rx={6} fill="#0f172a" opacity={0.22} />
            <rect x={-62} y={-46} width={124} height={92} rx={6} fill="#1e293b" stroke={energized ? '#38bdf8' : '#475569'} strokeWidth={1.8} />
            {/* Cooling vents top/bottom */}
            {[-48, -36, -24, -12, 0, 12, 24, 36, 48].map((vx) => (
              <line key={vx} x1={vx} y1={-42} x2={vx} y2={-36} stroke="#475569" strokeWidth={2} />
            ))}
            {/* Front keypad panel */}
            <rect x={-48} y={-32} width={96} height={66} rx={4} fill="#0f172a" stroke="#334155" strokeWidth={1} />
            {/* 7-Segment LED Display */}
            <rect x={-38} y={-26} width={76} height={24} rx={2.5} fill="#020617" stroke="#1e293b" strokeWidth={1} />
            <text x={0} y={-9} textAnchor="middle" fontSize={12} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#ef4444' : energized ? '#f97316' : '#475569'}>
              {simRunning ? (energized ? `${hz.toFixed(1)}Hz` : 'OFF') : `${(component.props.vfdFreqHz ?? 50).toFixed(1)}Hz`}
            </text>
            {/* Status LEDs */}
            <circle cx={-32} cy={6} r={3} fill={active ? '#22c55e' : energized ? '#f59e0b' : '#475569'} />
            <text x={-25} y={8.5} fontSize={6.5} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">RUN</text>
            <circle cx={6} cy={6} r={3} fill={dir === 'ccw' ? '#f59e0b' : dir === 'cw' ? '#38bdf8' : '#475569'} />
            <text x={13} y={8.5} fontSize={6.5} fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              {dir === 'ccw' ? 'REV' : 'FWD'}
            </text>
            {/* Tactile Keypad Buttons */}
            <rect x={-36} y={16} width={22} height={11} rx={2} fill="#16a34a" />
            <text x={-25} y={24} textAnchor="middle" fontSize={6} fontWeight={700} fill="#fff">RUN</text>
            <rect x={-10} y={16} width={22} height={11} rx={2} fill="#dc2626" />
            <text x={1} y={24} textAnchor="middle" fontSize={6} fontWeight={700} fill="#fff">STOP</text>
            <rect x={16} y={16} width={22} height={11} rx={2} fill="#334155" />
            <text x={27} y={24} textAnchor="middle" fontSize={6} fontWeight={700} fill="#e2e8f0">SET</text>
          </g>
        );
      }

      case 'servo_drive': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : component.props.targetRpm ?? 1500;
        const active = simRunning && Boolean(runtime?.active);
        return (
          <g>
            <line x1={-40} y1={-60} x2={-40} y2={-46} stroke="#b45309" strokeWidth={2.5} />
            <line x1={0} y1={-60} x2={0} y2={-46} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={40} y1={-60} x2={40} y2={-46} stroke="#7c3aed" strokeWidth={2.5} />
            <line x1={-60} y1={46} x2={-60} y2={60} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={-20} y1={46} x2={-20} y2={60} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={20} y1={46} x2={20} y2={60} stroke="#eab308" strokeWidth={2.5} />
            <line x1={60} y1={46} x2={60} y2={60} stroke="#10b981" strokeWidth={2.5} />
            <line x1={60} y1={-20} x2={80} y2={-20} stroke="#22c55e" strokeWidth={2} />
            <line x1={60} y1={20} x2={80} y2={20} stroke="#f59e0b" strokeWidth={2} />

            {/* Brushed Metallic Silver/Dark Servo Amp Body */}
            <rect x={-60} y={-46} width={120} height={92} rx={5} fill="#cbd5e1" stroke={active ? '#0ea5e9' : '#475569'} strokeWidth={1.8} />
            <rect x={-52} y={-40} width={104} height={80} rx={3} fill="#1e293b" />
            <rect x={-42} y={-32} width={84} height={24} rx={2} fill="#020617" stroke="#38bdf8" strokeWidth={0.8} />
            <text x={0} y={-16} textAnchor="middle" fontSize={10.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#38bdf8' : energized ? '#fbbf24' : '#64748b'}>
              {simRunning ? (active ? `${rpm} RPM` : energized ? 'READY' : 'OFF') : 'SERVO'}
            </text>
            {/* CN1/CN2 Encoder & I/O Connectors */}
            <rect x={-40} y={2} width={28} height={28} rx={2} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
            <text x={-26} y={19} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">CN1</text>
            <rect x={-4} y={2} width={28} height={28} rx={2} fill="#065f46" stroke="#10b981" strokeWidth={1} />
            <text x={10} y={19} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fill="#6ee7b7">ENC</text>
            <circle cx={38} cy={10} r={4} fill={active ? '#22c55e' : energized ? '#f59e0b' : '#475569'} />
            <text x={38} y={25} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fill="#cbd5e1">SON</text>
          </g>
        );
      }

      case 'servo_motor': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 8;
        const dirClass = spinning ? (runtime?.direction === 'ccw' ? 'animate-motor-ccw' : 'animate-motor-cw') : '';
        return (
          <g>
            <line x1={-60} y1={-40} x2={-38} y2={-22} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={-20} y1={-40} x2={-15} y2={-22} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={20} y1={-40} x2={15} y2={-22} stroke="#eab308" strokeWidth={2.5} />
            <line x1={60} y1={-40} x2={38} y2={-22} stroke="#10b981" strokeWidth={2.5} />

            {/* Square Flange Black Servo Body */}
            <rect x={-48} y={-24} width={96} height={50} rx={6} fill="#0f172a" stroke={runtime?.fault ? '#ef4444' : active ? '#38bdf8' : '#334155'} strokeWidth={1.8} />
            <rect x={-40} y={-18} width={80} height={38} rx={4} fill="#1e293b" />
            {/* Rear Encoder Cap */}
            <rect x={24} y={-14} width={16} height={30} rx={2} fill="#065f46" stroke="#10b981" strokeWidth={1} />
            {/* Shaft / Rotor */}
            <g style={{ transformOrigin: '-12px 1px' }} className={dirClass}>
              <circle cx={-12} cy={1} r={14} fill="#0f172a" stroke="#64748b" strokeWidth={1.2} />
              <line x1={-12} y1={-11} x2={-12} y2={13} stroke={active ? '#38bdf8' : '#94a3b8'} strokeWidth={2.5} />
              <line x1={-24} y1={1} x2={0} y2={1} stroke={active ? '#38bdf8' : '#94a3b8'} strokeWidth={2.5} />
              <circle cx={-12} cy={1} r={5} fill="#e2e8f0" />
            </g>
            {simRunning && (
              <text x={0} y={36} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={runtime?.fault ? '#ef4444' : active ? '#0284c7' : '#64748b'}>
                {runtime?.fault ? 'ENC FAULT' : `${rpm} RPM · ${runtime?.positionDeg ?? 0}°`}
              </text>
            )}
          </g>
        );
      }

      case 'stepper_driver': {
        const micro = component.props.microsteps ?? 8;
        const pulseHz = component.props.pulseFreqHz ?? 1600;
        return (
          <g>
            <line x1={-60} y1={-60} x2={-60} y2={-46} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={-20} y1={-60} x2={-20} y2={-46} stroke="#0f172a" strokeWidth={2.5} />
            <line x1={20} y1={-60} x2={20} y2={-46} stroke="#16a34a" strokeWidth={2} />
            <line x1={60} y1={-60} x2={60} y2={-46} stroke="#f59e0b" strokeWidth={2} />
            <line x1={62} y1={0} x2={80} y2={0} stroke="#38bdf8" strokeWidth={2} />
            <line x1={-60} y1={46} x2={-60} y2={60} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={-20} y1={46} x2={-20} y2={60} stroke="#334155" strokeWidth={2.5} />
            <line x1={20} y1={46} x2={20} y2={60} stroke="#16a34a" strokeWidth={2.5} />
            <line x1={60} y1={46} x2={60} y2={60} stroke="#475569" strokeWidth={2.5} />

            {/* Anodized Black Aluminum Heatsink Driver */}
            <rect x={-64} y={-46} width={128} height={92} rx={5} fill="#09090b" stroke={active ? '#22c55e' : energized ? '#38bdf8' : '#3f3f46'} strokeWidth={1.8} />
            {/* Heatsink fins */}
            {[-54, -44, -34, 34, 44, 54].map((fx) => (
              <line key={fx} x1={fx} y1={-40} x2={fx} y2={40} stroke="#27272a" strokeWidth={3} />
            ))}
            <rect x={-28} y={-36} width={56} height={72} rx={3} fill="#18181b" stroke="#3f3f46" strokeWidth={1} />
            {/* DIP Switch Bank */}
            <rect x={-20} y={-28} width={40} height={16} rx={2} fill="#dc2626" />
            {[-14, -6, 2, 10].map((dx, i) => (
              <rect key={dx} x={dx} y={i % 2 === 0 ? -25 : -20} width={5} height={7} rx={1} fill="#f8fafc" />
            ))}
            <text x={0} y={2} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#e2e8f0">
              1/{micro} STEP
            </text>
            <text x={0} y={14} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">
              {pulseHz} Hz
            </text>
            <circle cx={-12} cy={26} r={3.2} fill={energized ? '#22c55e' : '#475569'} />
            <circle cx={12} cy={26} r={3.2} fill={active ? '#38bdf8' : '#475569'} />
          </g>
        );
      }

      case 'stepper_motor': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 4;
        const deg = runtime?.positionDeg ?? 0;
        return (
          <g>
            <line x1={-60} y1={-40} x2={-36} y2={-22} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={-20} y1={-40} x2={-12} y2={-22} stroke="#334155" strokeWidth={2.5} />
            <line x1={20} y1={-40} x2={12} y2={-22} stroke="#16a34a" strokeWidth={2.5} />
            <line x1={60} y1={-40} x2={36} y2={-22} stroke="#475569" strokeWidth={2.5} />

            {/* NEMA Stepper Laminated Square Stack */}
            <rect x={-44} y={-24} width={88} height={50} rx={5} fill="#18181b" stroke={active ? '#22c55e' : energized ? '#38bdf8' : '#52525b'} strokeWidth={1.8} />
            <rect x={-36} y={-16} width={72} height={34} rx={3} fill="#27272a" />
            {/* 4 Corner Mounting Bolts */}
            {[[-36, -16], [36, -16], [-36, 18], [36, 18]].map(([bx, by], idx) => (
              <circle key={idx} cx={bx} cy={by} r={2.5} fill="#94a3b8" />
            ))}
            {/* Rotating Stepper Shaft following positionDeg or spinning */}
            <g
              style={{ transformOrigin: '0px 1px', transform: `rotate(${deg}deg)` }}
              className={spinning ? (runtime?.direction === 'ccw' ? 'animate-motor-ccw' : 'animate-motor-cw') : ''}
            >
              <circle cx={0} cy={1} r={14} fill="#0f172a" stroke="#94a3b8" strokeWidth={1.2} />
              <line x1={0} y1={-12} x2={0} y2={14} stroke={active ? '#4ade80' : '#cbd5e1'} strokeWidth={2.6} />
              <circle cx={0} cy={1} r={4.5} fill="#e2e8f0" />
            </g>
            {simRunning && (
              <text x={0} y={36} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#16a34a' : '#64748b'}>
                {rpm} RPM · {deg}° ({runtime?.stepCount ?? 0}st)
              </text>
            )}
          </g>
        );
      }

      case 'inductor_coil': {
        const mh = component.props.inductanceMh ?? 10;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#b45309" strokeWidth={2.5} />
            <line x1={0} y1={22} x2={0} y2={40} stroke="#b45309" strokeWidth={2.5} />
            {/* Laminated Silicon Steel Core */}
            <rect x={-22} y={-22} width={44} height={44} rx={4} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={-14} y={-14} width={28} height={28} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
            {/* Copper Windings */}
            {[-9, -3, 3, 9].map((wy) => (
              <rect key={wy} x={-18} y={wy - 2} width={36} height={4} rx={1.5} fill={energized ? '#f59e0b' : '#b45309'} stroke="#78350f" strokeWidth={0.6} />
            ))}
            <text x={0} y={32} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#b45309">
              {mh}mH
            </text>
          </g>
        );
      }

      case 'heater_1ph':
      case 'heater_3ph': {
        const is3 = component.type === 'heater_3ph';
        const temp = Math.round(runtime?.temperature ?? 25);
        const xs = is3 ? [-40, 0, 40] : [0];
        return (
          <g>
            <rect x={is3 ? -54 : -24} y={-28} width={is3 ? 108 : 48} height={60} rx={5} fill="#0f172a" opacity={0.15} />
            <rect
              x={is3 ? -56 : -26}
              y={-30}
              width={is3 ? 112 : 52}
              height={58}
              rx={5}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={1.3}
            />
            {/* Heating tubes */}
            {xs.map((x, idx) => (
              <g key={idx}>
                <line x1={x} y1={-40} x2={x} y2={-24} stroke="#94a3b8" strokeWidth={2.5} />
                {!is3 && <line x1={x} y1={24} x2={x} y2={40} stroke="#94a3b8" strokeWidth={2.5} />}
                <rect
                  x={x - 6}
                  y={-22}
                  width={12}
                  height={44}
                  rx={6}
                  fill={energized ? '#f97316' : '#64748b'}
                  stroke={energized ? '#fde047' : '#334155'}
                  strokeWidth={1.5}
                />
              </g>
            ))}
            {simRunning && (
              <text x={0} y={38} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#ea580c' : '#64748b'}>
                {temp}°C
              </text>
            )}
          </g>
        );
      }

      case 'pilot_lamp': {
        const c = LAMP_COLORS[component.props.lampColor ?? 'green'] ?? LAMP_COLORS.green;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={22} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            {/* Metallic bezel */}
            <circle cx={2} cy={2} r={22} fill="#0f172a" opacity={0.2} />
            <circle cx={0} cy={0} r={22} fill="#94a3b8" stroke="#475569" strokeWidth={1.5} />
            <circle
              cx={0}
              cy={0}
              r={16}
              fill={energized ? c.main : c.dark}
              opacity={energized ? 1 : 0.45}
            />
            {energized && <circle cx={0} cy={0} r={9} fill={c.glow} opacity={0.85} />}
            {/* Glass specular highlight */}
            <ellipse cx={-5} cy={-6} rx={5} ry={3} fill="#ffffff" opacity={0.55} transform="rotate(-30 -5 -6)" />
          </g>
        );
      }

      case 'buzzer': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={22} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            <circle cx={0} cy={0} r={22} fill="#18181b" stroke="#dc2626" strokeWidth={2} />
            <circle cx={0} cy={0} r={14} fill="#27272a" />
            <circle cx={0} cy={0} r={5} fill={energized ? '#ef4444' : '#71717a'} />
            {energized && (
              <>
                <circle cx={0} cy={0} r={26} fill="none" stroke="#ef4444" strokeWidth={1.5} opacity={0.7} />
                <circle cx={0} cy={0} r={32} fill="none" stroke="#ef4444" strokeWidth={1} opacity={0.4} />
              </>
            )}
          </g>
        );
      }

      case 'pushbutton_no':
      case 'pushbutton_nc':
      case 'estop_nc': {
        const pressed = simRunning && Boolean(interactive?.pressedButtons[component.id]);
        const isStop = component.type !== 'pushbutton_no';
        const capColor = isStop ? '#dc2626' : '#16a34a';
        const capLight = isStop ? '#f87171' : '#4ade80';
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={22} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            {/* Chrome collar */}
            <circle cx={2} cy={2} r={22} fill="#0f172a" opacity={0.22} />
            <circle cx={0} cy={0} r={22} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
            <circle
              cx={0}
              cy={pressed ? 1 : -1}
              r={component.type === 'estop_nc' ? 18 : 15}
              fill={capColor}
              stroke="#0f172a"
              strokeWidth={1}
            />
            <ellipse cx={-4} cy={-5} rx={6} ry={3} fill={capLight} opacity={0.5} />
            <text x={0} y={3} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#ffffff">
              {component.type === 'estop_nc' ? 'STOP' : isStop ? 'OFF' : 'ON'}
            </text>
          </g>
        );
      }

      case 'selector_switch': {
        const pos = simRunning ? (interactive?.selectorPositions[component.id] ?? 0) : 0;
        const rot = pos === 1 ? -40 : pos === 2 ? 40 : 0;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-20} stroke="#475569" strokeWidth={2.5} />
            <line x1={-20} y1={20} x2={-20} y2={40} stroke="#475569" strokeWidth={2.5} />
            <line x1={20} y1={20} x2={20} y2={40} stroke="#475569" strokeWidth={2.5} />
            <circle cx={0} cy={0} r={21} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
            <circle cx={0} cy={0} r={16} fill="#1e293b" />
            <g transform={`rotate(${rot})`}>
              <rect x={-4} y={-14} width={8} height={28} rx={2} fill="#f8fafc" />
              <rect x={-2} y={-14} width={4} height={8} fill="#0284c7" />
            </g>
          </g>
        );
      }

      case 'proximity_sensor': {
        const triggered = simRunning && Boolean(interactive?.switches[component.id]);
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-24} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={20} y1={-40} x2={20} y2={-24} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#16a34a" strokeWidth={2.5} />
            {/* M18 Threaded Brass Cylinder */}
            <rect x={-14} y={-24} width={28} height={48} rx={3} fill="#d97706" stroke="#78350f" strokeWidth={1.3} />
            <rect x={-18} y={-8} width={36} height={7} rx={1} fill="#94a3b8" stroke="#475569" strokeWidth={0.8} />
            <rect x={-12} y={14} width={24} height={10} rx={2} fill="#0284c7" />
            <circle cx={0} cy={-16} r={3.5} fill={active ? '#22c55e' : energized ? '#f59e0b' : '#334155'} />
            {triggered && simRunning && (
              <circle cx={0} cy={26} r={5} fill="#22c55e" opacity={0.6} />
            )}
          </g>
        );
      }

      case 'limit_switch_no':
      case 'limit_switch_nc':
      case 'float_switch':
      case 'thermostat': {
        const isActive =
          component.type === 'thermostat'
            ? (simRunning ? Boolean(runtime?.active) : true)
            : (simRunning ? Boolean(interactive?.switches[component.id]) : false);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            <rect x={-20} y={-24} width={40} height={48} rx={4} fill="#334155" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={-15} y={-18} width={30} height={36} rx={2} fill="#475569" />
            {component.type === 'thermostat' ? (
              <>
                <circle cx={0} cy={0} r={12} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1} />
                <line x1={0} y1={0} x2={7} y2={-7} stroke="#dc2626" strokeWidth={2} />
                <text x={0} y={24} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill="#fde047">
                  {runtime?.temperature ?? 25}°C
                </text>
              </>
            ) : (
              <>
                <circle cx={0} cy={0} r={7} fill={isActive ? '#22c55e' : '#94a3b8'} />
                <line x1={0} y1={-16} x2={isActive ? -14 : -22} y2={-24} stroke="#cbd5e1" strokeWidth={3} />
                <circle cx={isActive ? -14 : -22} cy={-24} r={4} fill="#f59e0b" />
              </>
            )}
          </g>
        );
      }

      case 'counter': {
        const count = runtime?.count ?? 0;
        const preset = component.props.presetCount ?? 5;
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-28} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={20} y1={-40} x2={20} y2={-28} stroke="#f59e0b" strokeWidth={2.5} />
            <line x1={-20} y1={28} x2={-20} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={20} y1={28} x2={20} y2={40} stroke="#64748b" strokeWidth={2.5} />
            <rect x={-32} y={-28} width={66} height={58} rx={5} fill="#0f172a" opacity={0.2} />
            <rect x={-34} y={-30} width={68} height={58} rx={5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.5} />
            {/* 7-Segment LED Panel */}
            <rect x={-26} y={-20} width={52} height={28} rx={3} fill="#020617" stroke="#334155" strokeWidth={1} />
            <text x={0} y={-2} textAnchor="middle" fontSize={13} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#4ade80' : '#ef4444'}>
              {String(count).padStart(2, '0')}/{String(preset).padStart(2, '0')}
            </text>
            <rect x={-22} y={13} width={18} height={9} rx={2} fill="#334155" />
            <rect x={4} y={13} width={18} height={9} rx={2} fill="#0284c7" />
          </g>
        );
      }

      case 'voltmeter':
      case 'ammeter': {
        const isV = component.type === 'voltmeter';
        const val = isV ? `${runtime?.voltageReadout ?? 0}V` : `${runtime?.currentAmps ?? 0}A`;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            <rect x={-24} y={-24} width={48} height={48} rx={5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={-19} y={-19} width={38} height={38} rx={3} fill="#f8fafc" />
            <path d="M -12 4 A 14 14 0 0 1 12 4" fill="none" stroke="#94a3b8" strokeWidth={1.5} />
            <text x={0} y={12} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#0284c7' : '#334155'}>
              {simRunning ? val : isV ? 'V' : 'A'}
            </text>
          </g>
        );
      }

      case 'compressor_1ph': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 15;
        const fault = simRunning && Boolean(runtime?.fault);
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-20} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={40} y1={-40} x2={40} y2={-20} stroke="#d97706" strokeWidth={2.5} />
            {/* Copper suction/discharge stubs */}
            <path d="M -38 10 L -54 10 L -54 24" fill="none" stroke="#b45309" strokeWidth={4} strokeLinecap="round" />
            <path d="M 38 6 L 54 6 L 54 -6" fill="none" stroke="#d97706" strokeWidth={3.5} strokeLinecap="round" />
            {/* Mounting base */}
            <rect x={-44} y={24} width={88} height={7} rx={2} fill="#1e293b" />
            {/* Hermetic black compressor shell */}
            <rect x={-38} y={-24} width={76} height={50} rx={24} fill="#18181b" stroke={fault ? '#ef4444' : active ? '#22c55e' : '#3f3f46'} strokeWidth={1.8} />
            <ellipse cx={-12} cy={-8} rx={16} ry={7} fill="#3f3f46" opacity={0.45} />
            {/* Fusite C-R-S header box */}
            <rect x={-26} y={-24} width={52} height={14} rx={3} fill="#27272a" stroke="#52525b" strokeWidth={0.9} />
            <circle cx={-16} cy={-17} r={3} fill="#d97706" />
            <circle cx={0} cy={-17} r={3} fill="#d97706" />
            <circle cx={16} cy={-17} r={3} fill="#d97706" />
            {/* Animated internal rotor gauge */}
            <circle cx={0} cy={6} r={11} fill="#09090b" stroke="#52525b" strokeWidth={1} />
            <g style={{ transformOrigin: '0px 6px' }} className={spinning ? 'animate-motor-cw' : ''}>
              <line x1={0} y1={-3} x2={0} y2={15} stroke={active ? '#38bdf8' : '#71717a'} strokeWidth={2} />
              <line x1={-9} y1={6} x2={9} y2={6} stroke={active ? '#38bdf8' : '#71717a'} strokeWidth={2} />
            </g>
            {simRunning && (energized || rpm > 0) && (
              <text x={0} y={42} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={fault ? '#ef4444' : '#059669'}>
                {fault ? 'LRA / START ERR' : `${rpm} RPM · ${runtime?.currentAmps ?? 0}A`}
              </text>
            )}
          </g>
        );
      }

      case 'compressor_3ph': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 15;
        const fault = simRunning && Boolean(runtime?.fault);
        const dirClass = spinning ? (runtime?.direction === 'ccw' ? 'animate-motor-ccw' : 'animate-motor-cw') : '';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-22} stroke="#b45309" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={40} y1={-40} x2={40} y2={-22} stroke="#7c3aed" strokeWidth={2.5} />
            <path d="M -34 12 L -52 12 L -52 24" fill="none" stroke="#b45309" strokeWidth={4} strokeLinecap="round" />
            <path d="M 34 -4 L 52 -4 L 52 -16" fill="none" stroke="#d97706" strokeWidth={3.5} strokeLinecap="round" />
            <rect x={-42} y={25} width={84} height={8} rx={2} fill="#0f172a" />
            {/* Scroll industrial teal-blue body */}
            <rect x={-32} y={-28} width={64} height={54} rx={12} fill="#0f766e" stroke={fault ? '#ef4444' : '#115e59'} strokeWidth={1.8} />
            <rect x={-26} y={-24} width={52} height={14} rx={2} fill="#134e4a" stroke="#2dd4bf" strokeWidth={0.7} />
            <circle cx={0} cy={6} r={12} fill="#042f2e" stroke="#5eead4" strokeWidth={1} />
            <g style={{ transformOrigin: '0px 6px' }} className={dirClass}>
              <line x1={0} y1={-4} x2={0} y2={16} stroke={fault ? '#ef4444' : active ? '#2dd4bf' : '#64748b'} strokeWidth={2.2} />
              <line x1={-10} y1={6} x2={10} y2={6} stroke={fault ? '#ef4444' : active ? '#2dd4bf' : '#64748b'} strokeWidth={2.2} />
            </g>
            {/* Oil sight glass */}
            <circle cx={19} cy={17} r={3.5} fill="#fbbf24" stroke="#0f172a" strokeWidth={0.8} />
            {simRunning && (energized || rpm > 0) && (
              <text x={0} y={44} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={fault ? '#ef4444' : '#0d9488'}>
                {fault ? 'REV / FAULT' : `${rpm} RPM · ${runtime?.currentAmps ?? 0}A`}
              </text>
            )}
          </g>
        );
      }

      case 'compressor_inverter': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 15;
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-22} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={40} y1={-40} x2={40} y2={-22} stroke="#f59e0b" strokeWidth={2.5} />
            <rect x={-44} y={24} width={88} height={7} rx={2} fill="#334155" />
            {/* Compressor cylinder */}
            <rect x={-36} y={-12} width={72} height={38} rx={14} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
            {/* Top IPM Inverter Driver Module */}
            <rect x={-46} y={-28} width={92} height={22} rx={3} fill="#1e293b" stroke="#38bdf8" strokeWidth={1.1} />
            <circle cx={-34} cy={-17} r={3} fill={energized ? '#22c55e' : '#475569'} />
            <circle cx={34} cy={-17} r={3} fill={active ? '#38bdf8' : '#475569'} />
            <text x={0} y={-14} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#38bdf8">
              BLDC INV
            </text>
            <g style={{ transformOrigin: '0px 9px' }} className={spinning ? 'animate-motor-cw' : ''}>
              <circle cx={0} cy={9} r={10} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
              <line x1={0} y1={1} x2={0} y2={17} stroke={active ? '#38bdf8' : '#64748b'} strokeWidth={2} />
              <line x1={-8} y1={9} x2={8} y2={9} stroke={active ? '#38bdf8' : '#64748b'} strokeWidth={2} />
            </g>
            {simRunning && (energized || rpm > 0) && (
              <text x={0} y={42} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#0284c7">
                {rpm} RPM · {runtime?.currentAmps ?? 0}A
              </text>
            )}
          </g>
        );
      }

      case 'condenser_fan': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 15;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-26} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={26} x2={0} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            <circle cx={0} cy={0} r={26} fill="#1e293b" stroke="#475569" strokeWidth={2} />
            <circle cx={0} cy={0} r={22} fill="#0f172a" stroke="#64748b" strokeWidth={0.9} strokeDasharray="3 2" />
            <g style={{ transformOrigin: '0px 0px' }} className={spinning ? 'animate-motor-cw' : ''}>
              {[0, 90, 180, 270].map((deg) => (
                <ellipse
                  key={deg}
                  cx={0}
                  cy={-11}
                  rx={4.5}
                  ry={9}
                  fill={active ? '#38bdf8' : '#94a3b8'}
                  transform={`rotate(${deg} 0 0)`}
                />
              ))}
              <circle cx={0} cy={0} r={6} fill="#cbd5e1" stroke="#334155" strokeWidth={1} />
            </g>
            {simRunning && rpm > 0 && (
              <text x={0} y={37} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#0284c7">
                {rpm} RPM
              </text>
            )}
          </g>
        );
      }

      case 'evaporator_fan': {
        const rpm = simRunning ? runtime?.rpm ?? 0 : 0;
        const spinning = simRunning && rpm > 15;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            {/* Squirrel cage scroll housing */}
            <rect x={-26} y={-24} width={52} height={48} rx={10} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={-2} cy={2} r={17} fill="#0f172a" stroke="#38bdf8" strokeWidth={1} />
            <g style={{ transformOrigin: '-2px 2px' }} className={spinning ? 'animate-motor-cw' : ''}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <rect
                  key={deg}
                  x={-1.5}
                  y={-15}
                  width={3}
                  height={9}
                  rx={1}
                  fill={active ? '#7dd3fc' : '#64748b'}
                  transform={`rotate(${deg} -2 2)`}
                />
              ))}
              <circle cx={-2} cy={2} r={5} fill="#cbd5e1" />
            </g>
            {active && (
              <path d="M 18 -10 L 29 -10 M 18 0 L 32 0 M 18 10 L 29 10" stroke="#38bdf8" strokeWidth={1.8} strokeLinecap="round" />
            )}
          </g>
        );
      }

      case 'run_capacitor':
      case 'start_capacitor': {
        const isRun = component.type === 'run_capacitor';
        const uf = component.props.capacitanceUf ?? (isRun ? 35 : 120);
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-24} stroke="#b45309" strokeWidth={2.5} />
            <line x1={20} y1={-40} x2={20} y2={-24} stroke="#0284c7" strokeWidth={2.5} />
            {/* Dual faston lugs */}
            <rect x={-23} y={-26} width={6} height={8} fill="#d97706" />
            <rect x={17} y={-26} width={6} height={8} fill="#d97706" />
            {/* Cylinder body */}
            <rect
              x={-26}
              y={-18}
              width={52}
              height={50}
              rx={8}
              fill={isRun ? '#cbd5e1' : '#18181b'}
              stroke={energized ? '#0ea5e9' : '#475569'}
              strokeWidth={1.6}
            />
            <rect x={-26} y={-18} width={52} height={9} rx={3} fill={isRun ? '#94a3b8' : '#27272a'} />
            <text
              x={0}
              y={10}
              textAnchor="middle"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
              fill={isRun ? '#0f172a' : '#f8fafc'}
            >
              {uf}µF
            </text>
            <text
              x={0}
              y={23}
              textAnchor="middle"
              fontSize={7}
              fontFamily="IBM Plex Mono, monospace"
              fill={isRun ? '#334155' : '#94a3b8'}
            >
              {isRun ? '450VAC RUN' : '330V START'}
            </text>
          </g>
        );
      }

      case 'ptc_relay': {
        return (
          <g>
            <line x1={-20} y1={22} x2={-20} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={20} y1={22} x2={20} y2={40} stroke="#d97706" strokeWidth={2.5} />
            <rect x={-26} y={-22} width={52} height={44} rx={5} fill="#18181b" stroke="#09090b" strokeWidth={1.5} />
            <rect x={-20} y={-16} width={40} height={32} rx={3} fill="#27272a" />
            {/* PTC Ceramic Disc */}
            <circle cx={0} cy={0} r={10} fill={active ? '#f97316' : energized ? '#92400e' : '#52525b'} stroke="#a1a1aa" strokeWidth={1} />
            <text x={0} y={3} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#ffffff">
              PTC
            </text>
          </g>
        );
      }

      case 'defrost_timer': {
        const mode = runtime?.defrostMode ?? 'cool';
        const isDef = mode === 'defrost';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-26} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-26} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={-20} y1={26} x2={-20} y2={40} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={20} y1={26} x2={20} y2={40} stroke="#ea580c" strokeWidth={2.5} />
            <rect x={-50} y={-26} width={100} height={52} rx={5} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={-44} y={-20} width={88} height={40} rx={3} fill="#1e293b" />
            {/* Synchronous cam dial */}
            <circle cx={-16} cy={0} r={14} fill="#0f172a" stroke="#64748b" strokeWidth={1.2} />
            <line
              x1={-16}
              y1={0}
              x2={isDef ? -8 : -24}
              y2={isDef ? 8 : -8}
              stroke={isDef ? '#f97316' : '#38bdf8'}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <rect x={4} y={-14} width={36} height={28} rx={3} fill="#020617" stroke="#334155" strokeWidth={0.9} />
            <text x={22} y={-2} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={isDef ? '#fb923c' : '#38bdf8'}>
              {isDef ? 'DEFR' : 'COOL'}
            </text>
            <text x={22} y={10} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">
              {simRunning ? `${(runtime?.elapsedSeconds ?? 0).toFixed(0)}s` : 'TIMER'}
            </text>
          </g>
        );
      }

      case 'defrost_heater': {
        const temp = Math.round(runtime?.temperature ?? -6);
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-28} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={28} x2={0} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            {/* Rubber end caps + quartz glass heater tube */}
            <rect x={-16} y={-28} width={32} height={8} rx={2} fill="#1e293b" />
            <rect x={-16} y={20} width={32} height={8} rx={2} fill="#1e293b" />
            <rect
              x={-11}
              y={-20}
              width={22}
              height={40}
              rx={5}
              fill={energized ? '#fb923c' : '#bae6fd'}
              fillOpacity={energized ? 0.85 : 0.35}
              stroke={energized ? '#ea580c' : '#38bdf8'}
              strokeWidth={1.4}
            />
            <polyline
              points="-4,-16 4,-10 -4,-4 4,2 -4,8 4,14 -4,18"
              fill="none"
              stroke={energized ? '#fde047' : '#64748b'}
              strokeWidth={1.8}
            />
            {simRunning && (
              <text x={20} y={4} fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#ea580c' : '#0284c7'}>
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
            <line x1={0} y1={-40} x2={0} y2={-18} stroke="#854d0e" strokeWidth={2.5} />
            <line x1={0} y1={18} x2={0} y2={40} stroke="#0284c7" strokeWidth={2.5} />
            {/* Aluminum epoxy disc */}
            <circle cx={0} cy={0} r={19} fill="#cbd5e1" stroke={closed ? '#0284c7' : '#ef4444'} strokeWidth={1.8} />
            <circle cx={0} cy={0} r={13} fill="#1e293b" />
            <text x={0} y={3} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={closed ? '#38bdf8' : '#f87171'}>
              {closed ? 'CLSD' : 'OPEN'}
            </text>
          </g>
        );
      }

      case 'hp_lp_switch': {
        const ok = simRunning ? Boolean(runtime?.active) : true;
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#475569" strokeWidth={2.5} />
            {/* Flare bellows bottom */}
            <rect x={-16} y={18} width={8} height={9} fill="#d97706" />
            <rect x={8} y={18} width={8} height={9} fill="#d97706" />
            {/* Ranco style box */}
            <rect x={-26} y={-24} width={52} height={44} rx={4} fill="#334155" stroke={ok ? '#0f172a' : '#ef4444'} strokeWidth={1.6} />
            <rect x={-20} y={-18} width={16} height={24} rx={2} fill="#f8fafc" />
            <rect x={4} y={-18} width={16} height={24} rx={2} fill="#f8fafc" />
            <line x1={-12} y1={-14} x2={-12} y2={2} stroke="#0284c7" strokeWidth={2} />
            <line x1={12} y1={-14} x2={12} y2={2} stroke="#dc2626" strokeWidth={2} />
            <circle cx={0} cy={13} r={4} fill={ok ? '#22c55e' : '#ef4444'} />
          </g>
        );
      }

      case 'solenoid_valve': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={24} x2={0} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            {/* Copper pipe stubs */}
            <line x1={-32} y1={12} x2={32} y2={12} stroke="#b45309" strokeWidth={5} strokeLinecap="round" />
            {/* Brass valve body */}
            <rect x={-14} y={4} width={28} height={16} rx={3} fill="#d97706" stroke="#78350f" strokeWidth={1.2} />
            {/* Solenoid coil block */}
            <rect x={-18} y={-24} width={36} height={28} rx={3} fill={energized ? '#0284c7' : '#1e3a8a'} stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={0} cy={-10} r={4} fill={energized ? '#4ade80' : '#475569'} />
            <text x={0} y={0} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#ffffff">
              {energized ? 'OPEN' : 'SHUT'}
            </text>
          </g>
        );
      }

      case 'four_way_valve': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#475569" strokeWidth={2.5} />
            <line x1={0} y1={22} x2={0} y2={40} stroke="#2563eb" strokeWidth={2.5} />
            {/* Copper manifold tubes */}
            <line x1={-16} y1={10} x2={-16} y2={26} stroke="#b45309" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={10} x2={0} y2={26} stroke="#b45309" strokeWidth={4} strokeLinecap="round" />
            <line x1={16} y1={10} x2={16} y2={26} stroke="#b45309" strokeWidth={4} strokeLinecap="round" />
            <rect x={-26} y={-2} width={52} height={16} rx={7} fill="#d97706" stroke="#78350f" strokeWidth={1.3} />
            {/* Pilot solenoid */}
            <rect x={-15} y={-24} width={30} height={20} rx={3} fill="#18181b" stroke={energized ? '#f97316' : '#52525b'} strokeWidth={1.3} />
            <text x={0} y={-11} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#fb923c' : '#94a3b8'}>
              {energized ? 'HEAT' : 'COOL'}
            </text>
          </g>
        );
      }

      case 'ac_split_unit': {
        const temp = Math.round(runtime?.temperature ?? 30);
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-24} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={40} y1={-40} x2={40} y2={-24} stroke="#f59e0b" strokeWidth={2.5} />
            <rect x={-54} y={-24} width={108} height={46} rx={6} fill="#f8fafc" stroke={active ? '#0284c7' : '#94a3b8'} strokeWidth={1.6} />
            <rect x={-48} y={4} width={96} height={10} rx={2} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.8} />
            {/* Digital front display */}
            <rect x={14} y={-18} width={32} height={16} rx={3} fill="#0f172a" />
            <text x={30} y={-7} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#38bdf8' : '#64748b'}>
              {simRunning ? `${temp}°C` : 'AC'}
            </text>
            <circle cx={-38} cy={-10} r={3} fill={active ? '#22c55e' : energized ? '#f59e0b' : '#94a3b8'} />
            {active && (
              <path d="M -28 28 L -32 36 M 0 28 L 0 36 M 28 28 L 32 36" stroke="#38bdf8" strokeWidth={1.8} strokeLinecap="round" />
            )}
          </g>
        );
      }

      case 'fridge_unit': {
        const temp = Math.round(runtime?.temperature ?? 8);
        const isDef = runtime?.defrostMode === 'defrost';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-28} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-28} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={40} y1={-40} x2={40} y2={-28} stroke="#ea580c" strokeWidth={2.5} />
            <rect x={-32} y={-28} width={64} height={60} rx={5} fill="#cbd5e1" stroke={isDef ? '#f97316' : active ? '#0ea5e9' : '#64748b'} strokeWidth={1.6} />
            {/* Freezer / Fridge divider */}
            <line x1={-32} y1={-4} x2={32} y2={-4} stroke="#475569" strokeWidth={1.5} />
            {/* Door handles */}
            <rect x={-25} y={-22} width={3} height={14} rx={1} fill="#475569" />
            <rect x={-25} y={2} width={3} height={22} rx={1} fill="#475569" />
            {/* Display */}
            <rect x={-8} y={-22} width={34} height={14} rx={2} fill="#020617" />
            <text x={9} y={-12} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={isDef ? '#fb923c' : '#38bdf8'}>
              {simRunning ? `${temp}°C` : 'FRDG'}
            </text>
            <text x={6} y={15} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={isDef ? '#ea580c' : active ? '#0284c7' : '#475569'}>
              {isDef ? 'DEFROST' : active ? 'COOLING' : 'STANDBY'}
            </text>
          </g>
        );
      }

      case 'air_compressor': {
        const bar = runtime?.pressureBar ?? 0;
        const rpm = Math.round(runtime?.rpm ?? 0);
        const angle = active ? ((Date.now() / 16) % 360) : 0;
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-24} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-24} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={40} y1={0} x2={60} y2={0} stroke="#06b6d4" strokeWidth={3.5} />
            <rect x={-52} y={-24} width={96} height={54} rx={6} fill="#1e293b" stroke={active ? '#06b6d4' : '#475569'} strokeWidth={1.6} />
            {/* Blue motor body */}
            <rect x={-46} y={-14} width={44} height={36} rx={4} fill="#0284c7" stroke="#0369a1" strokeWidth={1.2} />
            {/* Finned compressor head */}
            <rect x={4} y={-18} width={34} height={38} rx={3} fill="#475569" stroke="#334155" strokeWidth={1.2} />
            {[-12, -5, 2, 9].map((fy) => (
              <line key={fy} x1={6} y1={fy} x2={36} y2={fy} stroke="#94a3b8" strokeWidth={1.6} />
            ))}
            {/* Belt pulley */}
            <g transform={`translate(-4, 4) rotate(${angle})`}>
              <circle cx={0} cy={0} r={9} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
              <line x1={-7} y1={0} x2={7} y2={0} stroke="#0f172a" strokeWidth={1.8} />
              <line x1={0} y1={-7} x2={0} y2={7} stroke="#0f172a" strokeWidth={1.8} />
            </g>
            <rect x={-44} y={10} width={40} height={11} rx={2} fill="#020617" />
            <text x={-24} y={18} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#22d3ee' : '#64748b'}>
              {simRunning ? `${bar.toFixed(1)}b` : `${rpm}`}
            </text>
          </g>
        );
      }

      case 'air_tank': {
        const bar = runtime?.pressureBar ?? 0;
        const maxBar = component.props.maxPressureBar ?? 10;
        const fillPct = Math.min(1, Math.max(0, bar / maxBar));
        return (
          <g>
            <line x1={-60} y1={0} x2={-46} y2={0} stroke="#06b6d4" strokeWidth={3.5} />
            <line x1={46} y1={0} x2={60} y2={0} stroke="#06b6d4" strokeWidth={3.5} />
            {/* Tank legs */}
            <rect x={-30} y={18} width={8} height={12} fill="#334155" />
            <rect x={22} y={18} width={8} height={12} fill="#334155" />
            {/* Blue ASME Pressure Vessel */}
            <rect x={-46} y={-22} width={92} height={44} rx={22} fill="#0369a1" stroke="#0c4a6e" strokeWidth={1.8} />
            <rect x={-38} y={-14} width={76} height={10} rx={5} fill="#38bdf8" opacity={0.28} />
            {/* Pressure bar indicator */}
            <rect x={-32} y={-2} width={64} height={14} rx={3} fill="#020617" />
            <rect x={-30} y={0} width={60 * fillPct} height={10} rx={2} fill="#06b6d4" />
            <text x={0} y={8} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#ffffff">
              {simRunning ? `${bar.toFixed(1)} bar` : 'AIR TANK'}
            </text>
          </g>
        );
      }

      case 'frl_unit': {
        const bar = runtime?.pressureBar ?? 0;
        return (
          <g>
            <line x1={-60} y1={0} x2={-48} y2={0} stroke="#06b6d4" strokeWidth={3.5} />
            <line x1={48} y1={0} x2={60} y2={0} stroke="#06b6d4" strokeWidth={3.5} />
            <rect x={-48} y={-14} width={96} height={22} rx={3} fill="#334155" stroke="#1e293b" strokeWidth={1.4} />
            {/* Filter Bowl */}
            <path d="M -40 8 L -22 8 L -25 28 L -37 28 Z" fill="#0ea5e9" opacity={0.45} stroke="#0369a1" strokeWidth={1.2} />
            {/* Regulator Top Knob */}
            <rect x={-10} y={-28} width={20} height={14} rx={2} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
            <circle cx={0} cy={-2} r={8} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.2} />
            <text x={0} y={1} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#0891b2">
              {bar.toFixed(0)}b
            </text>
            {/* Lubricator Bowl */}
            <path d="M 22 8 L 40 8 L 37 28 L 25 28 Z" fill="#f59e0b" opacity={0.45} stroke="#b45309" strokeWidth={1.2} />
          </g>
        );
      }

      case 'valve_3_2_sol':
      case 'valve_5_2_sol': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        const is52 = component.type === 'valve_5_2_sol';
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-18} stroke="#dc2626" strokeWidth={2} />
            <line x1={-40} y1={18} x2={-40} y2={40} stroke="#2563eb" strokeWidth={2} />
            <line x1={0} y1={-40} x2={0} y2={-18} stroke="#06b6d4" strokeWidth={3} />
            {is52 && <line x1={40} y1={-40} x2={40} y2={-18} stroke="#06b6d4" strokeWidth={3} />}
            <line x1={0} y1={18} x2={0} y2={40} stroke="#06b6d4" strokeWidth={3} />
            <line x1={40} y1={18} x2={40} y2={40} stroke="#64748b" strokeWidth={2.5} />
            {/* DIN Solenoid Coil */}
            <rect x={-54} y={-18} width={28} height={36} rx={3} fill="#18181b" stroke={energized ? '#22d3ee' : '#52525b'} strokeWidth={1.4} />
            <circle cx={-40} cy={-8} r={3.5} fill={energized ? '#22d3ee' : '#475569'} />
            {/* Anodized Aluminum Manifold */}
            <rect x={-24} y={-18} width={74} height={36} rx={4} fill="#94a3b8" stroke="#475569" strokeWidth={1.5} />
            <rect x={-18} y={-10} width={62} height={20} rx={2} fill="#0f172a" />
            <text x={13} y={3} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={sp === 'a' ? '#22d3ee' : '#cbd5e1'}>
              {is52 ? (sp === 'a' ? '5/2 -> A' : '5/2 -> B') : sp === 'a' ? '3/2 OPEN' : '3/2 EXH'}
            </text>
          </g>
        );
      }

      case 'valve_5_2_dbl': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        return (
          <g>
            <line x1={-60} y1={-40} x2={-60} y2={-18} stroke="#dc2626" strokeWidth={2} />
            <line x1={-60} y1={18} x2={-60} y2={40} stroke="#2563eb" strokeWidth={2} />
            <line x1={60} y1={-40} x2={60} y2={-18} stroke="#dc2626" strokeWidth={2} />
            <line x1={60} y1={18} x2={60} y2={40} stroke="#2563eb" strokeWidth={2} />
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke="#06b6d4" strokeWidth={3} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke="#06b6d4" strokeWidth={3} />
            <line x1={-20} y1={18} x2={-20} y2={40} stroke="#06b6d4" strokeWidth={3} />
            <line x1={20} y1={18} x2={20} y2={40} stroke="#64748b" strokeWidth={2.5} />
            {/* Left & Right Coils */}
            <rect x={-74} y={-18} width={28} height={36} rx={3} fill="#18181b" stroke={sp === 'a' ? '#22d3ee' : '#52525b'} strokeWidth={1.4} />
            <circle cx={-60} cy={-8} r={3.5} fill={sp === 'a' ? '#22d3ee' : '#475569'} />
            <rect x={46} y={-18} width={28} height={36} rx={3} fill="#18181b" stroke={sp === 'b' ? '#38bdf8' : '#52525b'} strokeWidth={1.4} />
            <circle cx={60} cy={-8} r={3.5} fill={sp === 'b' ? '#38bdf8' : '#475569'} />
            {/* Manifold Body */}
            <rect x={-44} y={-18} width={88} height={36} rx={4} fill="#94a3b8" stroke="#475569" strokeWidth={1.5} />
            <rect x={-36} y={-10} width={72} height={20} rx={2} fill="#0f172a" />
            <text x={0} y={3} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#22d3ee">
              {sp === 'a' ? 'PORT A' : 'PORT B'}
            </text>
          </g>
        );
      }

      case 'valve_manual': {
        const sp = runtime?.valveSpoolPos ?? 'b';
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke="#06b6d4" strokeWidth={3} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke="#06b6d4" strokeWidth={3} />
            <line x1={-20} y1={18} x2={-20} y2={40} stroke="#06b6d4" strokeWidth={3} />
            <line x1={20} y1={18} x2={20} y2={40} stroke="#64748b" strokeWidth={2.5} />
            <rect x={-36} y={-18} width={76} height={36} rx={4} fill="#475569" stroke="#1e293b" strokeWidth={1.5} />
            {/* Pivoting Lever Handle */}
            <line x1={-36} y1={0} x2={-54} y2={sp === 'a' ? -18 : 16} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" />
            <circle cx={-54} cy={sp === 'a' ? -18 : 16} r={6} fill={sp === 'a' ? '#06b6d4' : '#dc2626'} stroke="#0f172a" strokeWidth={1.2} />
            <rect x={-26} y={-10} width={56} height={20} rx={2} fill="#0f172a" />
            <text x={2} y={3} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={sp === 'a' ? '#22d3ee' : '#f8fafc'}>
              {sp === 'a' ? 'POS A' : 'POS B'}
            </text>
          </g>
        );
      }

      case 'flow_control_valve':
      case 'check_valve':
      case 'pressure_relief_valve': {
        const isPrv = component.type === 'pressure_relief_valve';
        const isFc = component.type === 'flow_control_valve';
        const isOil = runtime?.fluidMedium === 'oil' || component.props.medium === 'oil' || isPrv;
        if (isPrv) {
          // Cutaway spring-loaded pressure relief valve matching working-principle diagram
          const relieving = active;
          const pBar = runtime?.pressureBar ?? 0;
          const poppetShift = relieving ? 5 : 0;
          return (
            <g>
              <line x1={0} y1={-40} x2={0} y2={-20} stroke={pBar > 1 ? '#ea580c' : '#b45309'} strokeWidth={3.2} />
              <line x1={0} y1={20} x2={0} y2={40} stroke={relieving ? '#f59e0b' : '#b45309'} strokeWidth={3.2} />
              {/* Cast steel cutaway block */}
              <rect x={-32} y={-22} width={64} height={44} rx={4} fill="#64748b" stroke="#1e293b" strokeWidth={1.5} />
              {/* Left high-pressure P gallery */}
              <path d={`M -4 -22 L 4 -22 L 4 -4 L ${-6 + poppetShift} -4 L ${-6 + poppetShift} 6 L -22 6 L -22 -4 L -4 -4 Z`} fill={pBar > 1 ? '#ea580c' : '#d97706'} />
              {/* Bottom return gallery to T */}
              <rect x={-5} y={4} width={10} height={18} fill={relieving ? '#f59e0b' : '#fcd34d'} opacity={relieving ? 0.95 : 0.45} />
              {/* Spring & Poppet cutaway chamber */}
              <rect x={-8} y={-10} width={34} height={20} rx={2} fill="#1e293b" />
              {/* Cone poppet */}
              <polygon points={`${-6 + poppetShift},0 ${4 + poppetShift},-7 ${4 + poppetShift},7`} fill="#e2e8f0" stroke="#475569" strokeWidth={0.9} />
              {/* Compression spring coils */}
              <polyline
                points={`${4 + poppetShift},-5 ${8 + poppetShift},5 ${12 + poppetShift},-5 ${16 + poppetShift},5 ${20 + poppetShift},-5 ${23},0`}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth={1.5}
              />
              {/* Right adjusting screw */}
              <rect x={26} y={-5} width={10} height={10} rx={1} fill="#94a3b8" stroke="#334155" strokeWidth={1} />
              <rect x={-30} y={9} width={28} height={11} rx={2} fill="#020617" />
              <text x={-16} y={17} textAnchor="middle" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={relieving ? '#fb923c' : '#f8fafc'}>
                {component.props.setPressureBar ?? 140}b
              </text>
            </g>
          );
        }
        if (isFc) {
          // Cutaway One-Way Throttle Valve
          const pct = component.props.flowPct ?? 60;
          return (
            <g>
              <line x1={0} y1={-40} x2={0} y2={-18} stroke={isOil ? '#ea580c' : '#06b6d4'} strokeWidth={3} />
              <line x1={0} y1={18} x2={0} y2={40} stroke={isOil ? '#f59e0b' : '#06b6d4'} strokeWidth={3} />
              <rect x={-26} y={-20} width={50} height={40} rx={4} fill="#64748b" stroke="#1e293b" strokeWidth={1.4} />
              {/* Internal oil/air cutaway bore */}
              <rect x={-16} y={-16} width={28} height={32} rx={2} fill={isOil ? '#d97706' : '#0284c7'} opacity={0.85} />
              {/* Check ball + needle */}
              <circle cx={-7} cy={2} r={4.5} fill="#e2e8f0" stroke="#334155" strokeWidth={0.9} />
              <polygon points="-2,0 14,-4 14,4" fill="#cbd5e1" stroke="#334155" strokeWidth={0.9} />
              {/* Right knurled throttle adjustment knob */}
              <rect x={18} y={-9} width={11} height={18} rx={2} fill="#18181b" stroke="#475569" strokeWidth={1.1} />
              <rect x={-24} y={-18} width={28} height={11} rx={2} fill="#020617" />
              <text x={-10} y={-10} textAnchor="middle" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fbbf24">
                {pct}%
              </text>
            </g>
          );
        }
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-16} stroke="#06b6d4" strokeWidth={3} />
            <line x1={0} y1={16} x2={0} y2={40} stroke="#06b6d4" strokeWidth={3} />
            <rect x={-22} y={-18} width={44} height={36} rx={5} fill="#d97706" stroke="#451a03" strokeWidth={1.4} />
            <rect x={-18} y={-9} width={36} height={18} rx={2} fill="#0f172a" />
            <text x={0} y={3} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#f8fafc">
              CHECK
            </text>
          </g>
        );
      }

      case 'hydraulic_return_filter': {
        return (
          <g>
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#b45309" strokeWidth={3.2} />
            <line x1={0} y1={22} x2={0} y2={40} stroke="#f59e0b" strokeWidth={3.2} />
            {/* Cast aluminum filter top cap */}
            <rect x={-24} y={-24} width={48} height={12} rx={3} fill="#64748b" stroke="#1e293b" strokeWidth={1.3} />
            {/* Transparent cutaway oil bowl */}
            <rect x={-19} y={-12} width={38} height={32} rx={4} fill="#fef3c7" stroke="#94a3b8" strokeWidth={1.5} />
            <rect x={-17} y={-8} width={34} height={26} rx={3} fill={active ? '#f59e0b' : '#fbbf24'} opacity={0.8} />
            {/* Pleated filter cartridge inside */}
            <rect x={-10} y={-9} width={20} height={24} rx={2} fill="#78350f" stroke="#451a03" strokeWidth={1} />
            {[-6, -2, 2, 6].map((lx) => (
              <line key={lx} x1={lx} y1={-8} x2={lx} y2={14} stroke="#fcd34d" strokeWidth={1} opacity={0.75} />
            ))}
            {/* Bottom drain fitting */}
            <rect x={-12} y={18} width={24} height={6} rx={2} fill="#475569" />
            <rect x={-16} y={-23} width={32} height={9} rx={2} fill="#020617" />
            <text x={0} y={-16} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fbbf24">
              {active ? 'FILTER' : 'RET FLT'}
            </text>
          </g>
        );
      }

      case 'pressure_gauge': {
        const bar = runtime?.pressureBar ?? 0;
        const maxBar = component.props.maxPressureBar ?? 16;
        const ratio = Math.min(1, Math.max(0, bar / maxBar));
        const ang = (-135 + ratio * 270) * (Math.PI / 180);
        const nx = Math.sin(ang) * 15;
        const ny = -Math.cos(ang) * 15 - 6;
        return (
          <g>
            <line x1={0} y1={18} x2={0} y2={40} stroke="#06b6d4" strokeWidth={3} />
            <rect x={-5} y={14} width={10} height={10} fill="#d97706" />
            <circle cx={0} cy={-6} r={24} fill="#cbd5e1" stroke="#334155" strokeWidth={2} />
            <circle cx={0} cy={-6} r={19} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1} />
            <line x1={0} y1={-6} x2={nx} y2={ny} stroke="#dc2626" strokeWidth={2.2} strokeLinecap="round" />
            <circle cx={0} cy={-6} r={3} fill="#0f172a" />
            <text x={0} y={8} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#0284c7">
              {bar.toFixed(1)}b
            </text>
          </g>
        );
      }

      case 'pressure_switch': {
        return (
          <g>
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke="#dc2626" strokeWidth={2} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke="#2563eb" strokeWidth={2} />
            <line x1={0} y1={18} x2={0} y2={40} stroke="#06b6d4" strokeWidth={3} />
            <rect x={-26} y={-20} width={52} height={38} rx={4} fill="#334155" stroke={active ? '#22c55e' : '#0f172a'} strokeWidth={1.6} />
            <rect x={-20} y={-12} width={40} height={18} rx={2} fill="#020617" />
            <circle cx={14} cy={10} r={3} fill={active ? '#22c55e' : '#ef4444'} />
            <text x={0} y={0} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#38bdf8">
              {component.props.setPressureBar ?? 7.5}b
            </text>
          </g>
        );
      }

      case 'cylinder_single':
      case 'cylinder_double': {
        const isSingle = component.type === 'cylinder_single';
        const pct = runtime?.strokePct ?? 0;
        const isHyd = runtime?.fluidMedium === 'oil' || component.props.medium === 'oil';
        const pCol = isHyd ? '#ea580c' : '#06b6d4';
        if (!isSingle && isHyd) {
          // Cutaway Working-Principle Double-Acting Hydraulic Cylinder
          const pA = runtime?.pressureBar ?? 0;
          const pB = runtime?.pressureBarB ?? 0;
          const pistonX = -50 + (pct / 100) * 62; // travels -50 .. +12 inside [-58 .. +24]
          const capFill = pA > 1 ? '#ea580c' : '#d97706';
          const rodFill = pB > 1 ? '#ea580c' : '#fcd34d';
          return (
            <g>
              <line x1={-60} y1={18} x2={-60} y2={40} stroke={pA > 1 ? '#ea580c' : '#f59e0b'} strokeWidth={3.2} />
              <line x1={40} y1={18} x2={40} y2={40} stroke={pB > 1 ? '#ea580c' : '#f59e0b'} strokeWidth={3.2} />
              {/* Port bosses */}
              <rect x={-64} y={16} width={8} height={9} fill="#64748b" />
              <rect x={36} y={16} width={8} height={9} fill="#64748b" />
              {/* Outer steel cylinder barrel cutaway */}
              <rect x={-72} y={-24} width={118} height={44} rx={3} fill="#64748b" stroke="#1e293b" strokeWidth={1.6} />
              {/* Left & Right Oil Chambers inside cutaway window */}
              <rect x={-62} y={-16} width={Math.max(2, pistonX - (-62))} height={28} fill={capFill} opacity={0.92} />
              <rect x={pistonX + 9} y={-16} width={Math.max(2, 34 - (pistonX + 9))} height={28} fill={rodFill} opacity={0.86} />
              {/* Chrome Rod passing through front gland & extending */}
              <rect x={pistonX + 8} y={-5} width={54} height={10} rx={2} fill="#e2e8f0" stroke="#475569" strokeWidth={1.1} />
              {/* Steel Piston Head with dual seals */}
              <rect x={pistonX} y={-16} width={10} height={28} rx={1.5} fill="#cbd5e1" stroke="#334155" strokeWidth={1.2} />
              <line x1={pistonX + 3} y1={-16} x2={pistonX + 3} y2={12} stroke="#0f172a" strokeWidth={1.4} />
              <line x1={pistonX + 7} y1={-16} x2={pistonX + 7} y2={12} stroke="#0f172a" strokeWidth={1.4} />
              {/* End Caps */}
              <rect x={-72} y={-26} width={10} height={48} rx={2} fill="#334155" />
              <rect x={34} y={-26} width={12} height={48} rx={2} fill="#334155" />
              {/* Load Stop Bracket on Right */}
              <path d="M 66 14 L 78 14 L 78 -14 L 73 -14 L 73 9 L 66 9 Z" fill="#475569" stroke="#1e293b" strokeWidth={1} />
              {/* Live Stroke & Pressure badge */}
              <rect x={-44} y={-36} width={60} height={11} rx={2} fill="#020617" />
              <text x={-14} y={-28} textAnchor="middle" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
                {simRunning ? `${Math.round(pct)}% · ${Math.round(Math.max(pA, pB))}b` : `Ø${component.props.boreMm ?? 63}`}
              </text>
            </g>
          );
        }
        const rodShift = (pct / 100) * (isSingle ? 52 : 66);
        return (
          <g>
            {isSingle ? (
              <line x1={-40} y1={18} x2={-40} y2={40} stroke={pCol} strokeWidth={3} />
            ) : (
              <>
                <line x1={-60} y1={18} x2={-60} y2={40} stroke={pCol} strokeWidth={3} />
                <line x1={40} y1={18} x2={40} y2={40} stroke={pCol} strokeWidth={3} />
              </>
            )}
            {/* Chrome Extending Rod */}
            <rect x={isSingle ? -20 + rodShift : -22 + rodShift} y={-5} width={54} height={10} rx={2} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.2} />
            <rect x={isSingle ? 30 + rodShift : 28 + rodShift} y={-8} width={8} height={16} rx={1} fill="#334155" />
            {/* Aluminum/Steel Barrel */}
            <rect
              x={isSingle ? -58 : -72}
              y={-22}
              width={isSingle ? 88 : 116}
              height={40}
              rx={4}
              fill={isHyd ? '#c2410c' : '#94a3b8'}
              stroke="#334155"
              strokeWidth={1.6}
            />
            {/* Front & Rear End Caps */}
            <rect x={isSingle ? -58 : -72} y={-24} width={12} height={44} rx={2} fill="#334155" />
            <rect x={isSingle ? 18 : 32} y={-24} width={12} height={44} rx={2} fill="#334155" />
            {/* Stroke readout */}
            <rect x={isSingle ? -38 : -44} y={-10} width={50} height={20} rx={3} fill="#020617" />
            <text x={isSingle ? -13 : -19} y={3} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#38bdf8">
              {simRunning ? `${Math.round(pct)}%` : `Ø${component.props.boreMm ?? 50}`}
            </text>
          </g>
        );
      }

      case 'hydraulic_pump': {
        const bar = runtime?.pressureBar ?? 0;
        const angle = active ? ((Date.now() / 12) % 360) : 0;
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-22} stroke="#dc2626" strokeWidth={2.5} />
            <line x1={0} y1={-40} x2={0} y2={-22} stroke="#2563eb" strokeWidth={2.5} />
            <line x1={-40} y1={22} x2={-40} y2={40} stroke="#b45309" strokeWidth={3.5} />
            <line x1={40} y1={22} x2={40} y2={40} stroke={bar > 1 ? '#ea580c' : '#b45309'} strokeWidth={3.5} />
            {/* Motor base + mounting plate */}
            <rect x={-56} y={20} width={112} height={5} rx={1.5} fill="#334155" />
            {/* Left Blue-Slate Ribbed Drive Motor */}
            <rect x={-54} y={-20} width={44} height={40} rx={5} fill="#1e3a5f" stroke="#0f172a" strokeWidth={1.4} />
            {[-12, -4, 4, 12].map((ry) => (
              <line key={ry} x1={-50} y1={ry} x2={-14} y2={ry} stroke="#38bdf8" strokeWidth={1.1} opacity={0.45} />
            ))}
            {/* Flexible Shaft Coupling in Center */}
            <rect x={-10} y={-5} width={16} height={10} fill="#94a3b8" stroke="#334155" strokeWidth={1} />
            <rect x={-5} y={-8} width={6} height={16} rx={1} fill="#18181b" />
            {/* Right Cutaway Hydraulic Pump Housing */}
            <rect x={6} y={-22} width={48} height={44} rx={5} fill="#64748b" stroke={active ? '#f97316' : '#1e293b'} strokeWidth={1.6} />
            <circle cx={30} cy={0} r={16} fill="#92400e" stroke="#475569" strokeWidth={1.2} />
            <g transform={`translate(30, 0) rotate(${angle})`}>
              <line x1={-11} y1={0} x2={11} y2={0} stroke="#fb923c" strokeWidth={3} />
              <line x1={0} y1={-11} x2={0} y2={11} stroke="#fb923c" strokeWidth={3} />
              <circle cx={0} cy={0} r={4} fill="#e2e8f0" />
            </g>
            {/* Telemetry Pressure Pill */}
            <rect x={-48} y={4} width={34} height={12} rx={2} fill="#020617" />
            <text x={-31} y={13} textAnchor="middle" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
              {Math.round(bar)}b
            </text>
          </g>
        );
      }

      case 'hydraulic_tank': {
        const temp = Math.round(runtime?.temperature ?? 42);
        return (
          <g>
            <line x1={-40} y1={-40} x2={-40} y2={-18} stroke="#b45309" strokeWidth={3.5} />
            <line x1={40} y1={-40} x2={40} y2={-18} stroke="#f59e0b" strokeWidth={3.5} />
            {/* Cutaway Steel Tank Body */}
            <rect x={-56} y={-18} width={112} height={48} rx={3} fill="#334155" stroke="#1e293b" strokeWidth={1.6} />
            {/* Cutaway Window with Golden Amber Hydraulic Oil */}
            <rect x={-50} y={-12} width={100} height={36} rx={2} fill="#0f172a" />
            <rect x={-50} y={-2} width={100} height={26} rx={1.5} fill="#d97706" opacity={0.92} />
            <line x1={-50} y1={-2} x2={50} y2={-2} stroke="#fcd34d" strokeWidth={1.5} />
            {/* Left Submerged Suction Pipe + Oil Absorption Filter */}
            <line x1={-40} y1={-18} x2={-40} y2={11} stroke="#cbd5e1" strokeWidth={3} />
            <rect x={-47} y={9} width={14} height={13} rx={2} fill="#64748b" stroke="#1e293b" strokeWidth={1} />
            {[-44, -40, -36].map((mx) => (
              <line key={mx} x1={mx} y1={11} x2={mx} y2={20} stroke="#cbd5e1" strokeWidth={1} />
            ))}
            {/* Right Submerged Return Pipe */}
            <line x1={40} y1={-18} x2={40} y2={14} stroke="#fcd34d" strokeWidth={3} />
            {/* Oil Temp Overlay */}
            <rect x={-22} y={3} width={48} height={14} rx={2} fill="#020617" opacity={0.9} />
            <text x={2} y={13} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
              OIL {temp}°C
            </text>
          </g>
        );
      }

      case 'hydraulic_accumulator': {
        const bar = runtime?.pressureBar ?? 0;
        return (
          <g>
            <line x1={0} y1={20} x2={0} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            <rect x={-18} y={-26} width={36} height={48} rx={16} fill="#991b1b" stroke="#450a0a" strokeWidth={1.6} />
            <rect x={-14} y={-6} width={28} height={14} rx={2} fill="#020617" />
            <text x={0} y={4} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
              {Math.round(bar)}b
            </text>
          </g>
        );
      }

      case 'valve_4_3_hyd': {
        const sp = runtime?.valveSpoolPos ?? 'center';
        const spoolShift = sp === 'a' ? 9 : sp === 'b' ? -9 : 0;
        return (
          <g>
            <line x1={-60} y1={-40} x2={-60} y2={-18} stroke="#dc2626" strokeWidth={2} />
            <line x1={-60} y1={18} x2={-60} y2={40} stroke="#2563eb" strokeWidth={2} />
            <line x1={60} y1={-40} x2={60} y2={-18} stroke="#dc2626" strokeWidth={2} />
            <line x1={60} y1={18} x2={60} y2={40} stroke="#2563eb" strokeWidth={2} />
            <line x1={-20} y1={-40} x2={-20} y2={-18} stroke={sp === 'a' ? '#ea580c' : '#b45309'} strokeWidth={3.2} />
            <line x1={20} y1={-40} x2={20} y2={-18} stroke={sp === 'b' ? '#ea580c' : '#b45309'} strokeWidth={3.2} />
            <line x1={-20} y1={18} x2={-20} y2={40} stroke="#ea580c" strokeWidth={3.2} />
            <line x1={20} y1={18} x2={20} y2={40} stroke="#f59e0b" strokeWidth={3.2} />
            {/* Left & Right Black Solenoid Coils */}
            <rect x={-75} y={-19} width={27} height={38} rx={3} fill="#18181b" stroke={sp === 'a' ? '#f97316' : '#52525b'} strokeWidth={1.5} />
            <circle cx={-61} cy={-9} r={3.5} fill={sp === 'a' ? '#f97316' : '#475569'} />
            <rect x={48} y={-19} width={27} height={38} rx={3} fill="#18181b" stroke={sp === 'b' ? '#f97316' : '#52525b'} strokeWidth={1.5} />
            <circle cx={61} cy={-9} r={3.5} fill={sp === 'b' ? '#f97316' : '#475569'} />
            {/* Cutaway Steel Valve Manifold Block */}
            <rect x={-46} y={-19} width={92} height={38} rx={4} fill="#64748b" stroke="#1e293b" strokeWidth={1.5} />
            {/* Internal Cutaway Amber Oil Bore */}
            <rect x={-40} y={-11} width={80} height={22} rx={2} fill="#92400e" />
            {/* Active Port Passage Highlight */}
            <rect x={-24} y={-18} width={8} height={9} fill={sp === 'a' ? '#ea580c' : '#fbbf24'} />
            <rect x={16} y={-18} width={8} height={9} fill={sp === 'b' ? '#ea580c' : '#fbbf24'} />
            <rect x={-24} y={10} width={8} height={9} fill="#ea580c" />
            <rect x={16} y={10} width={8} height={9} fill="#fbbf24" />
            {/* Sliding Chrome 3-Land Spool */}
            <g transform={`translate(${spoolShift}, 0)`}>
              <rect x={-32} y={-3} width={64} height={6} rx={1.5} fill="#cbd5e1" stroke="#334155" strokeWidth={0.8} />
              <rect x={-26} y={-8} width={10} height={16} rx={1.5} fill="#e2e8f0" stroke="#334155" strokeWidth={0.9} />
              <rect x={-5} y={-8} width={10} height={16} rx={1.5} fill="#e2e8f0" stroke="#334155" strokeWidth={0.9} />
              <rect x={16} y={-8} width={10} height={16} rx={1.5} fill="#e2e8f0" stroke="#334155" strokeWidth={0.9} />
            </g>
            {/* Status Tag */}
            <rect x={-24} y={-30} width={48} height={11} rx={2} fill="#020617" />
            <text x={0} y={-22} textAnchor="middle" fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
              {sp === 'a' ? 'P→A · B→T' : sp === 'b' ? 'P→B · A→T' : '4/3 MID'}
            </text>
          </g>
        );
      }

      case 'hydraulic_motor': {
        const rpm = Math.round(runtime?.rpm ?? 0);
        const angle = Math.abs(rpm) > 5 ? ((Date.now() / 12) * (rpm >= 0 ? 1 : -1)) % 360 : 0;
        return (
          <g>
            <line x1={-40} y1={20} x2={-40} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            <line x1={40} y1={20} x2={40} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            <rect x={-46} y={-24} width={92} height={46} rx={8} fill="#9a3412" stroke="#431407" strokeWidth={1.6} />
            <circle cx={0} cy={-1} r={18} fill="#1e293b" stroke="#94a3b8" strokeWidth={1.4} />
            <g transform={`translate(0, -1) rotate(${angle})`}>
              <line x1={-13} y1={0} x2={13} y2={0} stroke="#fb923c" strokeWidth={3} />
              <line x1={0} y1={-13} x2={0} y2={13} stroke="#fb923c" strokeWidth={3} />
            </g>
            <rect x={-38} y={-22} width={76} height={11} rx={2} fill="#020617" />
            <text x={0} y={-14} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
              {rpm} RPM
            </text>
          </g>
        );
      }

      case 'water_tank': {
        const pBar = runtime?.pressureBar ?? 0;
        const level = simRunning ? Math.max(70, Math.min(95, 85 + Math.sin(Date.now() / 700) * 1.5)) : 88;
        const waterY = 34 - (level / 100) * 58;
        return (
          <g>
            {/* Discharge / Suction port OUT(40, 50) */}
            <line x1={40} y1={32} x2={40} y2={50} stroke="#0284c7" strokeWidth={4.5} />
            {/* Steel Tank Enclosure */}
            <rect x={-56} y={-42} width={112} height={80} rx={8} fill="#1e293b" stroke="#0f172a" strokeWidth={2} />
            <rect x={-56} y={-42} width={112} height={15} rx={6} fill="#0369a1" />
            <text x={0} y={-32} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#ffffff">
              خزان مياه الإطفاء
            </text>
            {/* Translucent Cutaway Water Sight Window */}
            <rect x={-48} y={-24} width={96} height={58} rx={4} fill="#0f172a" stroke="#38bdf8" strokeWidth={1} />
            <rect x={-47} y={waterY} width={94} height={Math.max(4, 34 - waterY)} rx={2} fill="#0284c7" opacity={0.9} />
            <line x1={-47} y1={waterY} x2={47} y2={waterY} stroke="#7dd3fc" strokeWidth={2} />
            {/* Live Tank Badge */}
            <rect x={-34} y={8} width={68} height={15} rx={3} fill="#020617" opacity={0.85} />
            <text x={0} y={18.5} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#38bdf8">
              H2O {Math.round(level)}% · {pBar.toFixed(1)}b
            </text>
          </g>
        );
      }

      case 'water_pump': {
        const pumping = simRunning && active;
        const bar = runtime?.pressureBar ?? 0;
        const flow = Math.round(runtime?.flowLpm ?? 0);
        const angle = pumping ? (Date.now() / 6) % 360 : 0;
        const linkTag = component.props.linkedMotorTag ?? 'M1';
        return (
          <g>
            {/* Suction IN(-45, 45) & Discharge OUT(45, -45) */}
            <line x1={-45} y1={24} x2={-45} y2={45} stroke="#0284c7" strokeWidth={4.5} />
            <line x1={45} y1={-24} x2={45} y2={-45} stroke={pumping ? '#38bdf8' : '#0284c7'} strokeWidth={4.5} />
            {/* Heavy Fire-Red Centrifugal Volute Housing */}
            <rect x={-52} y={24} width={104} height={7} rx={2} fill="#334155" />
            <rect x={-52} y={-28} width={104} height={54} rx={8} fill="#991b1b" stroke={pumping ? '#38bdf8' : '#450a0a'} strokeWidth={1.8} />
            {/* Cutaway Impeller Chamber */}
            <circle cx={-12} cy={-1} r={20} fill="#0c4a6e" stroke="#e2e8f0" strokeWidth={1.6} />
            <g transform={`translate(-12, -1) rotate(${angle})`}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <line
                  key={a}
                  x1={0}
                  y1={0}
                  x2={16 * Math.cos((a * Math.PI) / 180)}
                  y2={16 * Math.sin((a * Math.PI) / 180)}
                  stroke={pumping ? '#38bdf8' : '#94a3b8'}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                />
              ))}
              <circle cx={0} cy={0} r={5} fill="#f59e0b" />
            </g>
            {/* Status & Pressure Display */}
            <rect x={12} y={-22} width={36} height={42} rx={3} fill="#020617" stroke="#334155" strokeWidth={1} />
            <text x={30} y={-11} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#fbbf24">
              {linkTag}
            </text>
            <text x={30} y={1} textAnchor="middle" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pumping ? '#38bdf8' : '#94a3b8'}>
              {bar.toFixed(1)}b
            </text>
            <text x={30} y={13} textAnchor="middle" fontSize={5.8} fontFamily="IBM Plex Mono, monospace" fill={pumping ? '#22c55e' : '#64748b'}>
              {pumping ? `${flow}L` : 'IDLE'}
            </text>
          </g>
        );
      }

      case 'fire_hose': {
        const isOpen = Boolean(interactive?.switches[component.id]);
        const bar = runtime?.pressureBar ?? 0;
        const spraying = simRunning && isOpen && bar > 0.6;
        const flow = Math.round(runtime?.flowLpm ?? 0);
        const phase = simRunning ? (Date.now() / 65) % 18 : 0;
        return (
          <g>
            {/* Water Inlet Pipe IN(-65, 0) */}
            <line x1={-65} y1={0} x2={-46} y2={0} stroke={bar > 0.6 ? '#0ea5e9' : '#0284c7'} strokeWidth={5} />
            {/* Fire Hose Cabinet / Reel */}
            <rect x={-48} y={-36} width={58} height={72} rx={6} fill="#b91c1c" stroke="#7f1d1d" strokeWidth={1.8} />
            <circle cx={-19} cy={-4} r={21} fill="#dc2626" stroke="#fca5a5" strokeWidth={1.5} />
            <circle cx={-19} cy={-4} r={14} fill="#991b1b" stroke="#fecaca" strokeWidth={2.5} strokeDasharray="6 3" />
            <circle cx={-19} cy={-4} r={5} fill="#fbbf24" />
            {/* Interactive Valve Wheel / Handle */}
            <rect x={-42} y={20} width={46} height={13} rx={3} fill={isOpen ? '#15803d' : '#1e293b'} stroke={isOpen ? '#4ade80' : '#475569'} strokeWidth={1} />
            <text x={-19} y={29} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#ffffff">
              {isOpen ? 'OPEN فتح' : 'CLOSED إغلاق'}
            </text>
            {/* Brass Branchpipe Nozzle */}
            <polygon points="10,-7 34,-3 34,3 10,7" fill="#d97706" stroke="#92400e" strokeWidth={1.2} />
            <rect x={34} y={-4} width={6} height={8} rx={1} fill="#fbbf24" />
            {/* Animated High-Pressure Water Spray Jet */}
            {spraying && (
              <g>
                <path
                  d="M 40,0 L 66,-14 L 66,14 Z"
                  fill="#38bdf8"
                  opacity={0.28}
                />
                {[-9, -3, 3, 9].map((dy, i) => (
                  <line
                    key={i}
                    x1={40 + ((phase + i * 4) % 10)}
                    y1={dy * 0.25}
                    x2={64}
                    y2={dy * 1.4}
                    stroke={i % 2 === 0 ? '#7dd3fc' : '#e0f2fe'}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            )}
            {/* Live Pressure & Flow Badge */}
            <rect x={10} y={-34} width={52} height={22} rx={3} fill="#020617" stroke={spraying ? '#38bdf8' : '#334155'} strokeWidth={1} />
            <text x={36} y={-24} textAnchor="middle" fontSize={7} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={bar > 0.6 ? '#38bdf8' : '#94a3b8'}>
              {bar.toFixed(1)} BAR
            </text>
            <text x={36} y={-15} textAnchor="middle" fontSize={6} fontFamily="IBM Plex Mono, monospace" fill={spraying ? '#4ade80' : '#64748b'}>
              {spraying ? `${flow} L/m` : 'READY'}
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
        const outLabels = getPlcBrandOutLabels(brandId, component.type);
        const isExt12 = component.type === 'plc_s7_1200_ext';
        const wHalf = def.width / 2 - 2;
        const hHalf = def.height / 2 - 2;
        const powered = simRunning && energized;
        const run =
          powered &&
          component.props.runMode !== false &&
          component.props.runMode !== 'stop' &&
          !runtime?.fault;
        const topTerms = def.terminals.filter((t) => t.dy < 0);
        const botTerms = def.terminals.filter((t) => t.dy > 0);
        const plcMem = runtime?.plcMemory;
        const activeLang = (component.props.plcProgram?.activeLanguage ?? 'lad').toUpperCase();
        const isMiniScreenPlc = brandId === 'siemens_logo_8' || brandId === 'eaton_easy';

        return (
          <g>
            {/* PLC Body */}
            <rect
              x={-wHalf}
              y={-hHalf}
              width={wHalf * 2}
              height={hHalf * 2}
              rx={5}
              fill={brandId === 'siemens_logo_8' ? '#334155' : brandId === 'eaton_easy' ? '#1f2937' : '#1e293b'}
              stroke="#0f172a"
              strokeWidth={1.8}
            />
            <rect x={-wHalf + 4} y={-hHalf + 4} width={wHalf * 2 - 8} height={17} rx={2} fill="#334155" />
            <rect x={-wHalf + 4} y={hHalf - 21} width={wHalf * 2 - 8} height={17} rx={2} fill="#334155" />
            <rect x={-wHalf + 2} y={-hHalf + 2} width={wHalf * 2 - 4} height={4} rx={1.5} fill={brand.accentHex} />

            {/* Top Terminal Screws */}
            {topTerms.map((t) => (
              <g key={t.id}>
                <line x1={t.dx} y1={t.dy} x2={t.dx} y2={t.dy + 16} stroke="#64748b" strokeWidth={2} />
                <circle cx={t.dx} cy={t.dy + 16} r={2.8} fill="#d97706" />
              </g>
            ))}
            {/* Bottom Terminal Screws */}
            {botTerms.map((t) => (
              <g key={t.id}>
                <line x1={t.dx} y1={t.dy - 16} x2={t.dx} y2={t.dy} stroke="#64748b" strokeWidth={2} />
                <circle cx={t.dx} cy={t.dy - 16} r={2.8} fill="#d97706" />
              </g>
            ))}

            {/* Inner Faceplate */}
            <rect
              x={-wHalf + 8}
              y={-hHalf + 25}
              width={wHalf * 2 - 16}
              height={hHalf * 2 - 50}
              rx={3}
              fill="#0f172a"
              stroke="#334155"
              strokeWidth={1}
            />

            {isMiniScreenPlc ? (
              <>
                <text
                  x={-wHalf + 14}
                  y={-19}
                  fontSize={7.5}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={700}
                  fill={brandId === 'eaton_easy' ? '#f87171' : '#2dd4bf'}
                >
                  {brandId === 'eaton_easy' ? 'EATON easyE4' : 'LOGO! 8'}
                </text>
                {/* Built-in LCD Screen */}
                <rect
                  x={-wHalf + 14}
                  y={-14}
                  width={86}
                  height={30}
                  rx={2}
                  fill={powered ? (brandId === 'eaton_easy' ? '#172554' : '#14532d') : '#1e293b'}
                  stroke="#475569"
                  strokeWidth={0.8}
                />
                <text
                  x={-wHalf + 18}
                  y={-3}
                  fontSize={6.5}
                  fontFamily="IBM Plex Mono, monospace"
                  fill={powered ? (brandId === 'eaton_easy' ? '#93c5fd' : '#86efac') : '#64748b'}
                >
                  {run ? `RUN [${activeLang}]` : powered ? 'STOP MODE' : 'NO POWER'}
                </text>
                <text
                  x={-wHalf + 18}
                  y={8}
                  fontSize={6}
                  fontFamily="IBM Plex Mono, monospace"
                  fill={powered ? (brandId === 'eaton_easy' ? '#e0f2fe' : '#bbf7d0') : '#475569'}
                >
                  Q:{[0, 1, 2, 3].map((i) => (plcMem?.outputs[`Q${i}`] ? '1' : '0')).join('')} I:{[0, 1, 2, 3].map((i) => (plcMem?.inputs[`I${i}`] ? '1' : '0')).join('')}
                </text>
                {/* Cursor D-Pad + Status LED for Eaton */}
                <circle
                  cx={48}
                  cy={1}
                  r={9}
                  fill="#1e293b"
                  stroke={brandId === 'eaton_easy' ? '#dc2626' : '#475569'}
                  strokeWidth={1}
                />
                <text x={48} y={3} textAnchor="middle" fontSize={6} fill="#cbd5e1">OK</text>
                {brandId === 'eaton_easy' && (
                  <circle cx={63} cy={-16} r={2.8} fill={run ? '#22c55e' : powered ? '#f59e0b' : '#475569'} />
                )}
              </>
            ) : (
              <>
                <text x={-wHalf + 14} y={-18} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={brand.accentHex}>
                  {brand.modelCode}
                </text>
                <text x={-wHalf + 14} y={-7} fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">
                  LANG: {activeLang} • {isExt12 ? '6DI/12DO' : '6DI/4DO'}
                </text>
                {/* RUN / STOP / ERR LEDs */}
                <circle cx={isExt12 ? wHalf - 46 : 42} cy={-21} r={3.2} fill={run ? '#22c55e' : '#475569'} />
                <text x={isExt12 ? wHalf - 40 : 48} y={-19} fontSize={6} fill="#cbd5e1">RUN</text>
                <circle cx={isExt12 ? wHalf - 46 : 42} cy={-11} r={3.2} fill={powered && !run ? '#f59e0b' : '#475569'} />
                <text x={isExt12 ? wHalf - 40 : 48} y={-9} fontSize={6} fill="#cbd5e1">STOP</text>
                <circle cx={isExt12 ? wHalf - 46 : 42} cy={-1} r={3.2} fill={runtime?.fault || plcMem?.lastError ? '#ef4444' : '#475569'} />
                <text x={isExt12 ? wHalf - 40 : 48} y={1} fontSize={6} fill="#cbd5e1">ERR</text>
              </>
            )}

            {/* Live Input Channel LEDs */}
            <g transform={`translate(${-wHalf + 16}, ${isMiniScreenPlc ? 24 : 9})`}>
              {brand.inLabels.map((lbl, idx) => {
                const isHigh = powered && Boolean(plcMem?.inputs[`I${idx}`]);
                return (
                  <g key={lbl} transform={`translate(${idx * 14}, 0)`}>
                    <circle cx={3} cy={0} r={2.4} fill={isHigh ? '#22c55e' : '#334155'} />
                    <text x={3} y={7.5} textAnchor="middle" fontSize={4.8} fill="#cbd5e1">
                      {isMiniScreenPlc ? `I${idx + 1}` : `I${idx}`}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Live Output Channel LEDs */}
            <g transform={`translate(${isExt12 ? -42 : 18}, ${isMiniScreenPlc ? 24 : 9})`}>
              {outLabels.map((lbl, idx) => {
                const isHigh = run && Boolean(plcMem?.outputs[`Q${idx}`]);
                return (
                  <g key={lbl} transform={`translate(${idx * (isExt12 ? 17 : 14)}, 0)`}>
                    <circle cx={3} cy={0} r={2.4} fill={isHigh ? '#38bdf8' : '#334155'} />
                    <text x={3} y={7.5} textAnchor="middle" fontSize={4.6} fill="#cbd5e1">
                      {isMiniScreenPlc ? `Q${idx + 1}` : lbl.replace('Q', 'Q')}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>
        );
      }

      case 'hmi_touch': {
        const m0 = Boolean(interactive?.hmiBits?.M0);
        const m1 = Boolean(interactive?.hmiBits?.M1);
        return (
          <g>
            <rect x={-72} y={-48} width={144} height={96} rx={6} fill="#1e293b" stroke="#334155" strokeWidth={2} />
            <rect x={-62} y={-38} width={124} height={72} rx={3} fill="#030712" stroke="#0ea5e9" strokeWidth={0.9} />
            <rect x={-58} y={-34} width={116} height={12} fill="#0f172a" />
            <text x={-54} y={-25} fontSize={7} fontWeight={700} fill="#38bdf8">HMI TOUCH 7.0"</text>
            <circle cx={50} cy={-28} r={3} fill={energized ? '#22c55e' : '#64748b'} />
            <rect x={-56} y={-14} width={80} height={8} rx={2} fill="#1e293b" stroke="#475569" strokeWidth={0.6} />
            <rect x={-55} y={-13} width={energized ? 62 : 16} height={6} rx={1.5} fill={energized ? '#06b6d4' : '#334155'} />
            <text x={-56} y={3} fontSize={6} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">
              M0:{m0 ? 'ON' : 'OFF'}  M1:{m1 ? 'ON' : 'OFF'}
            </text>
            <text x={-56} y={13} fontSize={6} fontFamily="IBM Plex Mono, monospace" fill="#38bdf8">
              {energized ? 'ONLINE 24V' : 'NO 24V PWR'}
            </text>
            <rect x={30} y={-14} width={26} height={13} rx={2} fill={m0 ? '#22c55e' : '#166534'} />
            <text x={43} y={-5.5} textAnchor="middle" fontSize={5.8} fontWeight={700} fill="#ffffff">M0</text>
            <rect x={30} y={4} width={26} height={13} rx={2} fill={m1 ? '#ef4444' : '#991b1b'} />
            <text x={43} y={12.5} textAnchor="middle" fontSize={5.8} fontWeight={700} fill="#ffffff">M1</text>
            <line x1={-45} y1={48} x2={-45} y2={50} stroke="#ef4444" strokeWidth={2} />
            <line x1={0} y1={48} x2={0} y2={50} stroke="#3b82f6" strokeWidth={2} />
            <line x1={45} y1={48} x2={45} y2={50} stroke="#10b981" strokeWidth={2} />
          </g>
        );
      }

      case 'digital_display': {
        const valText = simRunning ? (energized ? runtime?.displayValueStr ?? '0' : 'OFF') : '8888';
        const unit = component.props.displayUnit ?? 'V';
        return (
          <g>
            {/* Panel meter housing */}
            <rect x={-53} y={-38} width={106} height={76} rx={5} fill="#1e293b" stroke="#0f172a" strokeWidth={1.8} />
            {/* Recessed OLED display glass */}
            <rect x={-45} y={-28} width={90} height={42} rx={3} fill="#020617" stroke="#334155" strokeWidth={1} />
            <text x={-40} y={-18} fontSize={6} fontFamily="IBM Plex Mono, monospace" fill="#38bdf8">
              CH1 • {unit}
            </text>
            <circle cx={38} cy={-20} r={2.5} fill={energized ? '#22c55e' : '#475569'} />
            <text
              x={0}
              y={6}
              textAnchor="middle"
              fontSize={18}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
              fill={energized ? '#22d3ee' : simRunning ? '#475569' : '#0ea5e9'}
            >
              {valText}
            </text>
            <text x={0} y={24} textAnchor="middle" fontSize={6.5} fill="#94a3b8">
              DIGITAL DISPLAY
            </text>
            {[-35, -10, 15, 40].map((tx) => (
              <g key={tx}>
                <line x1={tx} y1={32} x2={tx} y2={40} stroke="#64748b" strokeWidth={2} />
                <circle cx={tx} cy={32} r={2.4} fill="#d97706" />
              </g>
            ))}
          </g>
        );
      }

      case 'time_clock': {
        const clkSec = runtime?.clockTimeSec ?? 8 * 3600;
        const hrs = Math.floor((clkSec / 3600) % 24);
        const mins = Math.floor((clkSec % 3600) / 60);
        const hhmm = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
        const relayOn = simRunning && active;
        return (
          <g>
            {/* DIN-rail modular housing */}
            <rect x={-48} y={-48} width={96} height={96} rx={5} fill="#cbd5e1" stroke="#475569" strokeWidth={1.8} />
            <rect x={-42} y={-34} width={84} height={68} rx={3} fill="#1e293b" />
            {/* Backlit LCD */}
            <rect x={-36} y={-28} width={72} height={34} rx={2} fill={energized ? '#14532d' : '#0f172a'} stroke="#475569" strokeWidth={0.8} />
            <text x={0} y={-10} textAnchor="middle" fontSize={14} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#86efac' : '#64748b'}>
              {hhmm}
            </text>
            <text x={0} y={2} textAnchor="middle" fontSize={6} fontFamily="IBM Plex Mono, monospace" fill={energized ? '#bbf7d0' : '#475569'}>
              ON {component.props.clockStartHour ?? 8}:00 - {component.props.clockStopHour ?? 17}:00
            </text>
            {/* Relay State Badge */}
            <circle cx={-22} cy={18} r={4} fill={relayOn ? '#22c55e' : '#475569'} />
            <text x={-14} y={20} fontSize={7} fontWeight={700} fill={relayOn ? '#4ade80' : '#94a3b8'}>
              {relayOn ? 'OUT ON' : 'OUT OFF'}
            </text>
            {[-30, 30].map((tx) => (
              <circle key={`top-${tx}`} cx={tx} cy={-43} r={2.8} fill="#d97706" />
            ))}
            {[-30, 0, 30].map((tx) => (
              <circle key={`bot-${tx}`} cx={tx} cy={43} r={2.8} fill="#d97706" />
            ))}
          </g>
        );
      }

      case 'hour_meter': {
        const clk = runtime?.clockTimeSec ?? 10 * 3600 + 10 * 60;
        const hrsAngle = (((clk / 3600) % 12) / 12) * 360;
        const minAngle = (((clk % 3600) / 60) / 60) * 360;
        const secAngle = ((clk % 60) / 60) * 360;
        const hrsText = ((runtime?.elapsedSeconds ?? 0) / 3600).toFixed(2).padStart(5, '0');
        return (
          <g>
            {/* Square Panel Mount Bezel */}
            <rect x={-43} y={-43} width={86} height={86} rx={6} fill="#1e293b" stroke="#0f172a" strokeWidth={1.8} />
            {/* Round Analog Clock Dial */}
            <circle cx={0} cy={-6} r={27} fill="#f8fafc" stroke="#475569" strokeWidth={2} />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1={0}
                y1={-29}
                x2={0}
                y2={deg % 90 === 0 ? -24 : -26.5}
                stroke="#0f172a"
                strokeWidth={deg % 90 === 0 ? 1.8 : 0.9}
                transform={`rotate(${deg} 0 -6)`}
              />
            ))}
            {/* Hour Hand */}
            <line
              x1={0}
              y1={-6}
              x2={0}
              y2={-20}
              stroke="#0f172a"
              strokeWidth={2.4}
              strokeLinecap="round"
              transform={`rotate(${hrsAngle} 0 -6)`}
            />
            {/* Minute Hand */}
            <line
              x1={0}
              y1={-6}
              x2={0}
              y2={-26}
              stroke="#334155"
              strokeWidth={1.6}
              strokeLinecap="round"
              transform={`rotate(${minAngle} 0 -6)`}
            />
            {/* Second Hand */}
            <line
              x1={0}
              y1={-2}
              x2={0}
              y2={-28}
              stroke="#ef4444"
              strokeWidth={0.9}
              transform={`rotate(${secAngle} 0 -6)`}
            />
            <circle cx={0} cy={-6} r={2.2} fill="#ef4444" />
            {/* Hour Counter Roll Window */}
            <rect x={-26} y={24} width={52} height={13} rx={2} fill="#020617" stroke="#475569" strokeWidth={0.8} />
            <text x={0} y={33} textAnchor="middle" fontSize={7.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={energized ? '#4ade80' : '#cbd5e1'}>
              {hrsText} h
            </text>
          </g>
        );
      }

      case 'programming_pc': {
        return (
          <g>
            {/* Desk Base / Keyboard */}
            <polygon points="-60,26 60,26 52,44 -52,44" fill="#334155" stroke="#1e293b" strokeWidth={1.2} />
            <rect x={-44} y={30} width={88} height={7} rx={1} fill="#475569" />
            <rect x={-16} y={39} width={32} height={3} rx={1} fill="#64748b" />
            {/* Widescreen Workstation Monitor */}
            <rect x={-56} y={-44} width={112} height={68} rx={4} fill="#0f172a" stroke="#475569" strokeWidth={1.6} />
            <rect x={-50} y={-38} width={100} height={56} rx={2} fill="#020617" />
            {/* Header Tab Bar */}
            <rect x={-50} y={-38} width={100} height={10} fill="#0c4a6e" />
            <text x={0} y={-30.5} textAnchor="middle" fontSize={5.5} fontWeight={700} fill="#e0f2fe">
              PLC IDE • LAD / FBD / ST
            </text>
            {/* Live Ladder + Code Split on Screen */}
            <line x1={-44} y1={-22} x2={-44} y2={12} stroke="#38bdf8" strokeWidth={1.4} />
            <line x1={10} y1={-22} x2={10} y2={12} stroke="#38bdf8" strokeWidth={1.4} />
            <line x1={-44} y1={-12} x2={-26} y2={-12} stroke="#22c55e" strokeWidth={1.2} />
            <line x1={-20} y1={-12} x2={-2} y2={-12} stroke="#22c55e" strokeWidth={1.2} />
            <circle cx={3} cy={-12} r={4} fill="none" stroke="#eab308" strokeWidth={1.2} />
            <line x1={-44} y1={4} x2={10} y2={4} stroke="#38bdf8" strokeWidth={1.1} />
            {/* Mini ST Code lines on right pane */}
            <rect x={14} y={-22} width={32} height={34} rx={1} fill="#0f172a" />
            <line x1={17} y1={-16} x2={40} y2={-16} stroke="#a855f7" strokeWidth={1.3} />
            <line x1={17} y1={-10} x2={44} y2={-10} stroke="#38bdf8" strokeWidth={1.3} />
            <line x1={17} y1={-4} x2={36} y2={-4} stroke="#22c55e" strokeWidth={1.3} />
            <line x1={17} y1={2} x2={42} y2={2} stroke="#f59e0b" strokeWidth={1.3} />
          </g>
        );
      }

      case 'burner_flame': {
        const flameFiring = Boolean(simRunning && (active || energized));
        return (
          <g>
            {/* Burner main cast casing */}
            <rect x={-74} y={-48} width={90} height={96} rx={6} fill="#dc2626" stroke="#991b1b" strokeWidth={1.8} />
            {/* Combustion blast tube extending to the right */}
            <rect x={16} y={-26} width={58} height={52} rx={2} fill="#334155" stroke="#1e293b" strokeWidth={1.5} />
            <line x1={74} y1={-26} x2={74} y2={26} stroke="#94a3b8" strokeWidth={2} />
            {/* Burner inspection port glass */}
            <circle cx={-30} cy={0} r={14} fill="#1e293b" stroke="#f59e0b" strokeWidth={2} />
            {/* Dynamic Flame */}
            {flameFiring ? (
              <g transform="translate(48, 0)">
                {/* Flame glow behind */}
                <ellipse cx={20} cy={0} rx={24} ry={16} fill="#f97316" opacity={0.35} />
                <path d="M 0,-14 Q 25,-8 40,0 Q 25,8 0,14 Q 10,0 0,-14 Z" fill="#ea580c" />
                <path d="M 6,-9 Q 22,-5 32,0 Q 22,5 6,9 Q 14,0 6,-9 Z" fill="#facc15" />
                <path d="M 12,-4 Q 20,0 24,0 Q 20,0 12,4 Z" fill="#38bdf8" />
              </g>
            ) : (
              <circle cx={-30} cy={0} r={6} fill="#334155" />
            )}
            {flameFiring && <circle cx={-30} cy={0} r={9} fill="#facc15" opacity={0.8} />}
            {/* Control & transformer box on top */}
            <rect x={-64} y={-42} width={50} height={16} rx={2} fill="#1e293b" />
            <text x={-39} y={-31} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#f8fafc">
              RIELLO / WEISHAUPT
            </text>
            <text x={-39} y={24} textAnchor="middle" fontSize={6.5} fill="#fef2f2">
              {flameFiring ? 'شعلة نشطة 🔥' : 'جاهز للتشغيل'}
            </text>
          </g>
        );
      }

      case 'flame_sensor': {
        const flameDetected = Boolean(simRunning && (active || energized));
        return (
          <g>
            {/* Sensor tube */}
            <rect x={-14} y={-28} width={28} height={56} rx={4} fill="#475569" stroke="#1e293b" strokeWidth={1.5} />
            {/* Optical quartz lens on top */}
            <path d="M -10,-28 A 10 7 0 0 1 10,-28 Z" fill={flameDetected ? '#38bdf8' : '#94a3b8'} stroke="#0284c7" strokeWidth={1} />
            {/* Mounting flange */}
            <rect x={-20} y={0} width={40} height={6} rx={1} fill="#334155" />
            {/* Status Indicator LED */}
            <circle cx={0} cy={16} r={4} fill={flameDetected ? '#3b82f6' : '#64748b'} />
            <text x={0} y={-8} textAnchor="middle" fontSize={5.5} fontWeight={700} fill="#f8fafc">
              UV FLAME
            </text>
          </g>
        );
      }

      case 'load_cell': {
        const isLive = Boolean(simRunning && (active || energized));
        return (
          <g>
            {/* Machined stainless steel cantilever shear-beam body */}
            <rect x={-45} y={-24} width={90} height={48} rx={4} fill="#cbd5e1" stroke="#334155" strokeWidth={1.8} />
            {/* Chamfered edge highlight */}
            <rect x={-43} y={-22} width={86} height={44} rx={3} fill="none" stroke="#f1f5f9" strokeWidth={1} />

            {/* Central double-hole shear strain relief cutouts */}
            <rect x={-16} y={-5} width={32} height={10} rx={5} fill="#1e293b" />
            <circle cx={-10} cy={0} r={6} fill="#0f172a" stroke="#475569" strokeWidth={1} />
            <circle cx={10} cy={0} r={6} fill="#0f172a" stroke="#475569" strokeWidth={1} />
            {/* Strain gauge bridge circuit outline inside cutout */}
            <polygon points="0,-4 4,0 0,4 -4,0" fill="none" stroke={isLive ? '#38bdf8' : '#64748b'} strokeWidth={1.2} />

            {/* Left rigid mounting bolt counterbores */}
            <circle cx={-33} cy={-11} r={4.5} fill="#475569" stroke="#1e293b" strokeWidth={1.2} />
            <circle cx={-33} cy={9} r={4.5} fill="#475569" stroke="#1e293b" strokeWidth={1.2} />
            <circle cx={-33} cy={-11} r={2.5} fill="#1e293b" />
            <circle cx={-33} cy={9} r={2.5} fill="#1e293b" />

            {/* Right load application hardened button */}
            <rect x={22} y={-28} width={16} height={6} rx={2} fill="#94a3b8" stroke="#334155" strokeWidth={1.2} />
            {/* Mechanical Force Loading Vector Arrow F ↓ */}
            <path
              d="M 30,-34 L 30,-22 M 27,-25 L 30,-22 L 33,-25"
              fill="none"
              stroke="#ef4444"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x={30} y={-36} textAnchor="middle" fontSize={6} fontWeight={800} fill="#dc2626">
              F ↓
            </text>

            {/* Laser etched badge */}
            <rect x={-18} y={-21} width={36} height={9} rx={1.5} fill="#0f172a" />
            <text x={0} y={-14.5} textAnchor="middle" fontSize={5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#38bdf8">
              STRAIN LOAD CELL
            </text>

            {/* Status LED */}
            <circle cx={-33} cy={-1} r={2.5} fill={isLive ? '#22c55e' : '#64748b'} stroke="#0f172a" strokeWidth={0.8} />

            {/* Terminal labels at bottom */}
            <text x={-33} y={21} textAnchor="middle" fontSize={5} fontWeight={700} fill="#b91c1c">+EXC</text>
            <text x={-11} y={21} textAnchor="middle" fontSize={5} fontWeight={700} fill="#1e293b">-EXC</text>
            <text x={11} y={21} textAnchor="middle" fontSize={5} fontWeight={700} fill="#15803d">+SIG</text>
            <text x={33} y={21} textAnchor="middle" fontSize={5} fontWeight={700} fill="#475569">-SIG</text>
          </g>
        );
      }

      case 'diesel_pump': {
        const pumping = simRunning && active;
        const angle = pumping ? (Date.now() / 6) % 360 : 0;
        const rpm = Math.round(runtime?.rpm ?? 0);
        const bar = runtime?.pressureBar ?? 0;
        return (
          <g>
            {/* Diesel Engine / 24V Starter Block */}
            <rect x={-54} y={-36} width={58} height={72} rx={6} fill={pumping ? '#b91c1c' : '#991b1b'} stroke={pumping ? '#f59e0b' : '#450a0a'} strokeWidth={1.8} />
            {/* Engine Cooling Fins */}
            {[-24, -12, 0, 12, 24].map((y) => (
              <line key={y} x1={-54} y1={y} x2={4} y2={y} stroke="#7f1d1d" strokeWidth={1.3} />
            ))}
            <rect x={-48} y={-28} width={46} height={16} rx={2} fill="#020617" />
            <text x={-25} y={-17} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={pumping ? '#4ade80' : '#94a3b8'}>
              {pumping ? `${rpm} RPM` : 'DIESEL OFF'}
            </text>
            {/* Gear / Fuel Injection Pump Head */}
            <rect x={6} y={-28} width={48} height={56} rx={4} fill="#334155" stroke="#1e293b" strokeWidth={1.5} />
            {/* Spinning Pump Impeller */}
            <g transform={`translate(30, -2) rotate(${angle})`}>
              <circle cx={0} cy={0} r={12} fill="#475569" stroke="#94a3b8" strokeWidth={1.5} />
              <line x1={-10} y1={0} x2={10} y2={0} stroke="#f59e0b" strokeWidth={2.4} />
              <line x1={0} y1={-10} x2={0} y2={10} stroke="#f59e0b" strokeWidth={2.4} />
            </g>
            {/* Running Pilot & Pressure Readout */}
            <circle cx={-44} cy={22} r={3.5} fill={pumping ? '#22c55e' : '#475569'} />
            <text x={-20} y={24} textAnchor="middle" fontSize={6} fontWeight={700} fill="#fef3c7">
              {pumping ? 'RUN' : 'STBY'}
            </text>
            <text x={30} y={22} textAnchor="middle" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#f59e0b">
              {pumping ? `${(bar || 8.5).toFixed(1)}b` : 'DIESEL'}
            </text>
          </g>
        );
      }

      case 'air_blower': {
        const blowing = simRunning && active;
        const angle = blowing ? (Date.now() / 6) % 360 : 0;
        return (
          <g>
            {/* Centrifugal Fan Spiral Housing */}
            <path
              d="M -30,-30 C 10,-45 45,-15 45,15 C 45,40 10,42 -15,40 L -15,45 L -45,45 L -45,0 C -45,-20 -40,-25 -30,-30 Z"
              fill="#059669"
              stroke="#047857"
              strokeWidth={1.8}
            />
            {/* Center Air Inlet */}
            <circle cx={10} cy={6} r={20} fill="#1e293b" stroke="#10b981" strokeWidth={1.5} />
            {/* Spinning Fan Blades */}
            <g transform={`translate(10, 6) rotate(${angle})`}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line
                  key={a}
                  x1={0}
                  y1={0}
                  x2={16 * Math.cos((a * Math.PI) / 180)}
                  y2={16 * Math.sin((a * Math.PI) / 180)}
                  stroke="#34d399"
                  strokeWidth={2}
                />
              ))}
            </g>
            <text x={-20} y={-10} fontSize={6} fontWeight={700} fill="#f8fafc">
              FORCED DRAFT
            </text>
          </g>
        );
      }

      case 'fuel_tank': {
        return (
          <g>
            {/* Main Diesel Storage Tank */}
            <rect x={-52} y={-42} width={104} height={84} rx={10} fill="#475569" stroke="#1e293b" strokeWidth={2} />
            {/* Sight Glass tube on the right */}
            <rect x={28} y={-30} width={12} height={60} rx={2} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
            {/* Diesel fluid inside sight glass */}
            <rect x={30} y={-15} width={8} height={43} rx={1} fill="#d97706" />
            {/* Tank Label and Capacity */}
            <text x={-6} y={-12} textAnchor="middle" fontSize={8} fontWeight={700} fill="#f8fafc">
              خزان ديزل 2000L
            </text>
            <text x={-6} y={4} textAnchor="middle" fontSize={6.5} fill="#fde68a">
              DIESEL FUEL TANK
            </text>
            {/* High / Low level float markers */}
            <circle cx={-30} cy={-24} r={3.5} fill="#22c55e" />
            <text x={-22} y={-22} fontSize={6} fill="#e2e8f0">HI</text>
            <circle cx={-30} cy={16} r={3.5} fill="#ef4444" />
            <text x={-22} y={18} fontSize={6} fill="#e2e8f0">LO</text>
          </g>
        );
      }

      case 'electric_hoist': {
        const hoisting = simRunning && active;
        return (
          <g>
            {/* Hoist Trolley / Motor Assembly */}
            <rect x={-70} y={-48} width={80} height={96} rx={6} fill="#eab308" stroke="#ca8a04" strokeWidth={2} />
            {/* Motor cooling fins */}
            {[-24, -8, 8, 24].map((y) => (
              <line key={y} x1={-70} y1={y} x2={10} y2={y} stroke="#ca8a04" strokeWidth={1.5} />
            ))}
            {/* Wire Cable Drum on Right */}
            <rect x={14} y={-36} width={54} height={72} rx={4} fill="#1e293b" stroke="#334155" strokeWidth={1.5} />
            {/* Wound steel wire grooves */}
            {[-24, -16, -8, 0, 8, 16, 24].map((y) => (
              <line key={y} x1={18} y1={y} x2={64} y2={y} stroke="#94a3b8" strokeWidth={2} />
            ))}
            {/* Hanging steel cable & Crane Hook */}
            <line x1={40} y1={36} x2={40} y2={56} stroke="#64748b" strokeWidth={3} />
            <path
              d="M 40,56 C 40,64 30,66 30,60 C 30,55 45,55 45,63 C 45,70 34,70 34,64"
              fill="none"
              stroke="#475569"
              strokeWidth={3}
              strokeLinecap="round"
            />
            {/* Capacity text */}
            <rect x={-62} y={-38} width={64} height={18} rx={2} fill="#1e293b" />
            <text x={-30} y={-26} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#facc15">
              CRANE 5 TON
            </text>
            <text x={-30} y={-14} textAnchor="middle" fontSize={6} fill="#ffffff">
              {hoisting ? 'تشغيل الرفع ⚡' : 'فرامل أوتوماتيكية'}
            </text>
          </g>
        );
      }

      case 'forklift_controller_48v': {
        const hasPower = simRunning && Boolean(energized);
        const sasActive = simRunning && Boolean(active) && !runtime?.fault;
        const volts = simRunning ? Math.round(runtime?.appliedVoltage ?? (hasPower ? 48 : 0)) : 48;
        return (
          <g>
            {/* Curtis/Toyota Heavy Cast Aluminum Inverter Base */}
            <rect x={-88} y={-58} width={176} height={116} rx={6} fill="#18181b" stroke={sasActive ? '#22c55e' : '#3f3f46'} strokeWidth={2} />
            {/* Extruded cooling fins along top */}
            {[-82, -68, -54, -40, -26, -12, 2, 16, 30, 44, 58, 72].map((fx) => (
              <line key={fx} x1={fx} y1={-58} x2={fx} y2={-46} stroke="#71717a" strokeWidth={1.5} />
            ))}
            {/* Top high-current busbars & control inputs */}
            {[-70, -45, -15, 15, 45, 70].map((tx) => (
              <g key={tx}>
                <line x1={tx} y1={-60} x2={tx} y2={-46} stroke="#e4e4e7" strokeWidth={2.2} />
                <circle cx={tx} cy={-46} r={3} fill="#d97706" />
              </g>
            ))}
            {/* Bottom power outputs */}
            {[-50, -15, 20, 55].map((tx) => (
              <g key={tx}>
                <line x1={tx} y1={46} x2={tx} y2={60} stroke="#e4e4e7" strokeWidth={2.2} />
                <circle cx={tx} cy={46} r={3} fill="#d97706" />
              </g>
            ))}
            {/* Center Toyota SAS Badge */}
            <rect x={-78} y={-32} width={156} height={64} rx={4} fill="#09090b" stroke="#27272a" strokeWidth={1} />
            <rect x={-74} y={-28} width={80} height={18} rx={2} fill="#ea580c" />
            <text x={-34} y={-16} textAnchor="middle" fontSize={8} fontWeight={700} fill="#ffffff">
              TOYOTA SAS 48V
            </text>
            <text x={-72} y={3} fontSize={6.5} fill="#a1a1aa">
              HYDRAULIC PUMP & MAST ECU
            </text>
            <text x={-72} y={15} fontSize={6} fill="#71717a">
              MOSFET CHOPPER 48V / 400A
            </text>
            {/* System Status Indicators */}
            <circle cx={42} cy={-20} r={4} fill={sasActive ? '#22c55e' : hasPower ? '#eab308' : '#71717a'} />
            <text x={50} y={-17} fontSize={6.5} fontWeight={700} fill={sasActive ? '#22c55e' : hasPower ? '#eab308' : '#71717a'}>
              {sasActive ? 'SAS OK' : hasPower ? 'WAIT' : 'OFF'}
            </text>
            <circle cx={42} cy={-8} r={4} fill={sasActive ? '#f59e0b' : '#71717a'} />
            <text x={50} y={-5} fontSize={6.5} fontWeight={700} fill="#f59e0b">PUMP</text>
            <circle cx={42} cy={4} r={4} fill={runtime?.fault ? '#ef4444' : '#71717a'} />
            <text x={50} y={7} fontSize={6.5} fontWeight={700} fill="#ef4444">FAULT</text>
            <rect x={38} y={14} width={34} height={12} rx={2} fill="#27272a" />
            <text x={55} y={22} textAnchor="middle" fontSize={6} fontFamily="IBM Plex Mono, monospace" fill={hasPower ? '#38bdf8' : '#64748b'}>
              {volts}.0 V
            </text>
          </g>
        );
      }

      case 'hydraulic_tilt_cyl': {
        const strokePct = simRunning ? (runtime?.strokePct ?? 50) : 50;
        const rodExt = (strokePct / 100) * 24;
        const tiltDeg = strokePct >= 50 ? ((strokePct - 50) / 50) * 6 : ((strokePct - 50) / 50) * 10;
        const oilActive = simRunning && Boolean(active || energized);
        return (
          <g>
            {/* Base mounting clevis ear (pivots on chassis) */}
            <circle cx={-68} cy={0} r={10} fill="#334155" stroke="#1e293b" strokeWidth={1.5} />
            <circle cx={-68} cy={0} r={4.5} fill="#0f172a" />
            {/* Heavy-duty Cylinder Barrel */}
            <rect x={-58} y={-18} width={76} height={36} rx={4} fill="#1e293b" stroke={oilActive ? '#f97316' : '#334155'} strokeWidth={1.8} />
            {/* Hydraulic Ports FWD(A) & BCK(B) at bottom */}
            <line x1={-50} y1={18} x2={-50} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            <line x1={50} y1={18} x2={50} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            {/* Chrome Piston Rod extending towards mast */}
            <rect x={18} y={-8} width={28 + rodExt} height={16} rx={2} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1} />
            {/* Rod end clevis mounting eye (attaches to mast) */}
            <circle cx={46 + rodExt} cy={0} r={10} fill="#334155" stroke="#1e293b" strokeWidth={1.5} />
            <circle cx={46 + rodExt} cy={0} r={4.5} fill="#0f172a" />
            <text x={-20} y={-4} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#f8fafc">
              MAST TILT
            </text>
            <text x={-20} y={7} textAnchor="middle" fontSize={6} fontFamily="IBM Plex Mono, monospace" fill="#fb923c">
              {tiltDeg >= 0 ? `+${tiltDeg.toFixed(1)}°` : `${tiltDeg.toFixed(1)}°`}
            </text>
          </g>
        );
      }

      case 'hydraulic_sideshift_cyl': {
        const strokePct = simRunning ? (runtime?.strokePct ?? 50) : 50;
        const shiftPx = ((strokePct - 50) / 50) * 18;
        const shiftMm = Math.round(((strokePct - 50) / 50) * 100);
        const oilActive = simRunning && Boolean(active || energized);
        return (
          <g>
            {/* Outer Carriage Backplate Rail */}
            <rect x={-74} y={-24} width={148} height={48} rx={4} fill="#18181b" stroke="#3f3f46" strokeWidth={1.6} />
            <line x1={-66} y1={-16} x2={66} y2={-16} stroke="#52525b" strokeWidth={2} strokeDasharray="4,3" />
            {/* Hydraulic Ports RGT(A) & LFT(B) */}
            <line x1={-50} y1={24} x2={-50} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            <line x1={50} y1={24} x2={50} y2={40} stroke="#ea580c" strokeWidth={3.5} />
            {/* Fixed Cylinder Body */}
            <rect x={-36} y={-10} width={72} height={20} rx={3} fill="#ea580c" stroke={oilActive ? '#fde047' : '#9a3412'} strokeWidth={1.4} />
            {/* Sliding Chrome Rod & Fork Carriage Brackets */}
            <g transform={`translate(${shiftPx}, 0)`}>
              <rect x={-52} y={-5} width={104} height={10} rx={2} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1} />
              <rect x={-48} y={-18} width={10} height={36} rx={1.5} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
              <rect x={38} y={-18} width={10} height={36} rx={1.5} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
            </g>
            <rect x={-26} y={-8} width={52} height={16} rx={2} fill="#09090b" opacity={0.88} />
            <text x={0} y={2} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill="#fb923c">
              {shiftMm > 0 ? `+${shiftMm}mm ►` : shiftMm < 0 ? `◄ ${shiftMm}mm` : '0 mm'}
            </text>
          </g>
        );
      }

      case 'forklift_mast_forks': {
        const liftPct = simRunning ? (runtime?.strokePct ?? 0) : 0;
        const shiftPct = simRunning ? (runtime?.sideShiftPct ?? 50) : 50;
        const tiltPct = simRunning ? (runtime?.tiltPct ?? 50) : 50;

        const liftMm = Math.round((liftPct / 100) * 4500);
        const shiftMm = Math.round(((shiftPct - 50) / 50) * 100);
        const tiltDeg = tiltPct >= 50 ? ((tiltPct - 50) / 50) * 6 : ((tiltPct - 50) / 50) * 10;

        // Visual kinematics in SVG space (forks face RIGHT)
        const liftPx = (liftPct / 100) * 106; // max vertical travel up the mast
        const innerMastRisePx = Math.max(0, (liftPct - 35) / 65) * 42; // 2-stage telescopic mast
        const shiftPx = ((shiftPct - 50) / 50) * 20; // lateral travel in Front View inset
        const frontLiftPx = (liftPct / 100) * 24;
        const pumpActive = simRunning && Boolean(active || (runtime?.pressureBar ?? 0) > 2);
        const pulseOn = simRunning && Math.floor(Date.now() / 380) % 2 === 0;

        const portXs = [-125, -75, -25, 25, 75, 125];
        const portLabels = ['▲رفع', '▼نزل', '►جنب', '◄جنب', '↷أمام', '↶خلف'];

        return (
          <g>
            {/* Studio Industrial Floor Backdrop Plate */}
            <rect x={-168} y={-143} width={336} height={286} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={2} />
            <rect x={-164} y={-139} width={328} height={252} rx={8} fill="#111827" />

            {/* Subtle Workshop Grid Lines */}
            <line x1={-158} y1={96} x2={158} y2={96} stroke="#334155" strokeWidth={2} />
            <line x1={-158} y1={98} x2={158} y2={98} stroke="#f59e0b" strokeWidth={1} strokeDasharray="8,6" opacity={0.45} />

            {/* Top-Left Live 3-Axis Digital Telemetry Strip */}
            <g transform="translate(-156, -132)">
              <rect x={0} y={0} width={174} height={46} rx={4} fill="#09090b" stroke="#27272a" strokeWidth={1} />
              <text x={8} y={13} fontSize={7.5} fontWeight={700} fill="#fb923c">
                TOYOTA 8FB · 48V MAST
              </text>
              <text x={8} y={26} fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fill="#38bdf8">
                LIFT: {liftMm}mm ({Math.round(liftPct)}%)
              </text>
              <text x={8} y={38} fontSize={6.8} fontFamily="IBM Plex Mono, monospace" fill="#facc15">
                SHFT: {shiftMm >= 0 ? `+${shiftMm}` : shiftMm}mm · TILT: {tiltDeg >= 0 ? `+${tiltDeg.toFixed(1)}` : tiltDeg.toFixed(1)}°
              </text>
            </g>

            {/* Top-Right Front Carriage Inset — Crystal-Clear Side-Shift Visualization */}
            <g transform="translate(46, -132)">
              <rect x={0} y={0} width={112} height={96} rx={5} fill="#09090b" stroke="#475569" strokeWidth={1.2} />
              <text x={56} y={11} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#94a3b8">
                منظور أمامي (حركة الجنب)
              </text>
              {/* Fixed Carriage Mast Window */}
              <rect x={14} y={18} width={84} height={62} rx={3} fill="#18182b" stroke="#334155" strokeWidth={1} />
              {/* Center alignment tick */}
              <line x1={56} y1={18} x2={56} y2={80} stroke="#475569" strokeWidth={0.8} strokeDasharray="2,2" />
              {/* Moving Side-Shift Carriage + Twin Steel Forks */}
              <g transform={`translate(${56 + shiftPx}, ${68 - frontLiftPx})`}>
                {/* Side-Shift Hydraulic Cylinder Bar */}
                <rect x={-24} y={-22} width={48} height={6} rx={1.5} fill="#ea580c" />
                <rect x={-30} y={-20} width={60} height={2.5} fill="#e2e8f0" />
                {/* Carriage Backrest Grid */}
                <rect x={-26} y={-28} width={52} height={24} rx={2} fill="none" stroke="#64748b" strokeWidth={1.6} />
                <line x1={-13} y1={-28} x2={-13} y2={-4} stroke="#475569" strokeWidth={1} />
                <line x1={0} y1={-28} x2={0} y2={-4} stroke="#475569" strokeWidth={1} />
                <line x1={13} y1={-28} x2={13} y2={-4} stroke="#475569" strokeWidth={1} />
                {/* Twin Steel Forks (Front cross-section + perspective blades) */}
                <rect x={-19} y={-8} width={7} height={15} rx={1} fill="#cbd5e1" stroke="#334155" strokeWidth={0.8} />
                <rect x={12} y={-8} width={7} height={15} rx={1} fill="#cbd5e1" stroke="#334155" strokeWidth={0.8} />
                {/* Euro Pallet sitting on front forks */}
                <rect x={-22} y={-20} width={44} height={12} rx={1} fill="#b45309" stroke="#78350f" strokeWidth={0.8} opacity={0.9} />
                <line x1={-22} y1={-12} x2={22} y2={-12} stroke="#fcd34d" strokeWidth={1} opacity={0.7} />
              </g>
              {/* Side-shift left/right arrow indicators */}
              <text x={56} y={91} textAnchor="middle" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fill={shiftMm !== 0 ? '#facc15' : '#94a3b8'}>
                {shiftMm < 0 ? `◄ يسار ${shiftMm}mm` : shiftMm > 0 ? `يمين +${shiftMm}mm ►` : 'مركز 0mm'}
              </text>
            </g>

            {/* === MAIN SIDE-PROFILE TOYOTA 8FB 48V FORKLIFT === */}
            {/* ROPS Overhead Safety Cage */}
            <path
              d="M -112,48 L -98,-12 L -30,-12 L -20,48"
              fill="none"
              stroke="#27272a"
              strokeWidth={5.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <line x1={-100} y1={-12} x2={-28} y2={-12} stroke="#18181b" strokeWidth={7} strokeLinecap="round" />

            {/* Flashing Amber Strobe Safety Beacon on Roof */}
            <rect x={-72} y={-21} width={10} height={6} rx={2} fill="#18181b" />
            <circle
              cx={-67}
              cy={-23}
              r={5}
              fill={simRunning && (pulseOn || pumpActive) ? '#f59e0b' : '#78350f'}
              stroke="#fbbf24"
              strokeWidth={1}
            />
            {/* Front LED Work Headlight */}
            <rect x={-28} y={-8} width={7} height={7} rx={1.5} fill={simRunning ? '#fef08a' : '#475569'} />

            {/* Operator Suspension Seat & Steering Column */}
            <path d="M -86,42 L -86,20 L -78,18" fill="none" stroke="#27272a" strokeWidth={5} strokeLinecap="round" />
            <rect x={-86} y={38} width={22} height={8} rx={2} fill="#18181b" />
            {/* Steering Wheel & 3-Spool Cabin Levers */}
            <line x1={-38} y1={48} x2={-46} y2={20} stroke="#3f3f46" strokeWidth={3.5} />
            <line x1={-54} y1={18} x2={-38} y2={22} stroke="#18181b" strokeWidth={3.5} strokeLinecap="round" />
            {/* 3 Mini Hydraulic Levers */}
            <line x1={-32} y1={46} x2={-34} y2={28} stroke="#94a3b8" strokeWidth={2} />
            <circle cx={-34} cy={27} r={2.2} fill="#ea580c" />
            <line x1={-27} y1={46} x2={-27} y2={28} stroke="#94a3b8" strokeWidth={2} />
            <circle cx={-27} cy={27} r={2.2} fill="#facc15" />
            <line x1={-22} y1={46} x2={-20} y2={28} stroke="#94a3b8" strokeWidth={2} />
            <circle cx={-20} cy={27} r={2.2} fill="#38bdf8" />

            {/* Lower Chassis Frame & 48V Battery Bay */}
            <rect x={-96} y={48} width={86} height={28} rx={3} fill="#18181b" stroke="#3f3f46" strokeWidth={1.2} />
            <rect x={-86} y={53} width={44} height={18} rx={2} fill="#27272a" stroke="#52525b" strokeWidth={1} />
            <text x={-64} y={65} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#fb923c">
              48V Li/Pb
            </text>

            {/* Signature Toyota Safety Orange Counterweight */}
            <path
              d="M -138,76 C -144,54 -138,38 -118,38 L -90,38 L -90,78 L -132,78 Z"
              fill="#ea580c"
              stroke="#9a3412"
              strokeWidth={1.5}
            />
            <rect x={-136} y={72} width={130} height={8} rx={2} fill="#18181b" />
            <text x={-114} y={58} textAnchor="middle" fontSize={7} fontWeight={800} fill="#ffffff" letterSpacing={0.6}>
              TOYOTA
            </text>

            {/* Industrial Tires (Rear Steer & Front Drive) */}
            {/* Rear Wheel */}
            <circle cx={-114} cy={80} r={16} fill="#09090b" stroke="#334155" strokeWidth={2} />
            <circle cx={-114} cy={80} r={8.5} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
            <circle cx={-114} cy={80} r={3} fill="#18181b" />
            {/* Front Large Drive Wheel */}
            <circle cx={-16} cy={76} r={20} fill="#09090b" stroke="#334155" strokeWidth={2.2} />
            <circle cx={-16} cy={76} r={10.5} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
            <circle cx={-16} cy={76} r={3.5} fill="#18181b" />

            {/* Articulating Mast Tilt Hydraulic Cylinder (Chassis -> Mast) */}
            <rect x={-48} y={56} width={28} height={9} rx={2} fill="#334155" stroke="#0f172a" strokeWidth={1} />
            <line
              x1={-20}
              y1={60.5}
              x2={4 + Math.sin((tiltDeg * Math.PI) / 180) * 18}
              y2={60.5}
              stroke="#e2e8f0"
              strokeWidth={4.5}
              strokeLinecap="round"
            />

            {/* === TILTING TELESCOPIC MAST + CARRIAGE + STEEL FORKS ("سكاكين الرفع") === */}
            <g transform={`translate(10, 74) rotate(${tiltDeg})`}>
              {/* Outer Fixed Steel Mast Rail */}
              <rect x={-6} y={-112} width={11} height={116} rx={1.5} fill="#1e293b" stroke="#475569" strokeWidth={1.4} />
              {/* Inner Telescopic Mast Stage (rises at high lift) */}
              <g transform={`translate(0, ${-innerMastRisePx})`}>
                <rect x={-3} y={-110} width={7} height={110} rx={1} fill="#334155" stroke="#64748b" strokeWidth={1} />
                {/* Central Chrome Lift Cylinder & Chain Pulley */}
                <rect x={-1.5} y={-98} width={3} height={96} fill="#cbd5e1" />
                <circle cx={2} cy={-105} r={4.5} fill="#ea580c" stroke="#18181b" strokeWidth={1} />
              </g>

              {/* Moving Fork Carriage + Backrest + Forged Steel Forks + Wooden Pallet */}
              <g transform={`translate(7, ${-liftPx})`}>
                {/* Load Backrest & Side-Shift Carriage Frame */}
                <rect x={-2} y={-34} width={7} height={36} rx={1.5} fill="#ea580c" stroke="#7c2d12" strokeWidth={1} />
                <rect x={1} y={-46} width={3} height={16} fill="#334155" />

                {/* Forged Steel Fork Blade ("سكين الرفع") */}
                <path
                  d="M 4,-26 L 8,-26 L 8,-5 L 78,-5 L 78,-1 L 4,0 Z"
                  fill="#cbd5e1"
                  stroke="#334155"
                  strokeWidth={1.2}
                  strokeLinejoin="round"
                />

                {/* Loaded Wooden Euro-Pallet & Cargo Box */}
                <g transform="translate(12, -5)">
                  {/* Pallet Deck */}
                  <rect x={0} y={-8} width={58} height={7} rx={1} fill="#d97706" stroke="#78350f" strokeWidth={0.9} />
                  <rect x={3} y={-4} width={8} height={3} fill="#78350f" />
                  <rect x={25} y={-4} width={8} height={3} fill="#78350f" />
                  <rect x={47} y={-4} width={8} height={3} fill="#78350f" />
                  {/* Industrial Cargo Box */}
                  <rect x={4} y={-32} width={50} height={24} rx={2} fill="#ca8a04" stroke="#713f12" strokeWidth={1} />
                  <line x1={4} y1={-20} x2={54} y2={-20} stroke="#a16207" strokeWidth={1} />
                  <text x={29} y={-14} textAnchor="middle" fontSize={6.5} fontWeight={800} fill="#422006">
                    1500 kg
                  </text>
                </g>
              </g>
            </g>

            {/* Bottom Hydraulic Manifold Strip (6 labeled ports matching terminal coordinates) */}
            <rect x={-152} y={114} width={304} height={24} rx={4} fill="#18181b" stroke="#3f3f46" strokeWidth={1.2} />
            {portXs.map((px, idx) => (
              <g key={px}>
                <line x1={px} y1={134} x2={px} y2={145} stroke="#ea580c" strokeWidth={3.2} />
                <circle cx={px} cy={133} r={3.5} fill="#fb923c" stroke="#18181b" strokeWidth={1} />
                <text x={px} y={125} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#e2e8f0">
                  {portLabels[idx]}
                </text>
              </g>
            ))}
          </g>
        );
      }

      case 'mechanical_gearbox': {
        const rpm = Math.round(runtime?.rpm ?? 0);
        const dirSign = runtime?.direction === 'ccw' ? -1 : 1;
        const ratio = component.props.gearRatio ?? 7.5;
        const outRpm = Math.round(rpm / Math.max(0.5, ratio));
        const inAngle = active && rpm > 5 ? ((Date.now() / 10) * dirSign) % 360 : 0;
        const outAngle = -inAngle / Math.max(1, ratio * 0.4);
        return (
          <g>
            {/* Top 3-Phase Terminals */}
            <line x1={-50} y1={-70} x2={-50} y2={-48} stroke="#9a3412" strokeWidth={2.5} />
            <line x1={0} y1={-70} x2={0} y2={-48} stroke="#0284c7" strokeWidth={2.5} />
            <line x1={50} y1={-70} x2={50} y2={-48} stroke="#7c3aed" strokeWidth={2.5} />
            {/* Ribbed Cast-Iron Gearbox Housing */}
            <rect x={-82} y={-48} width={164} height={106} rx={10} fill="#475569" stroke="#1e293b" strokeWidth={2} />
            <rect x={-76} y={-42} width={152} height={94} rx={8} fill="#334155" />
            {/* Perimeter Hex Bolts */}
            {[-70, -35, 0, 35, 70].map((bx) => (
              <g key={bx}>
                <circle cx={bx} cy={-38} r={2.5} fill="#cbd5e1" />
                <circle cx={bx} cy={48} r={2.5} fill="#cbd5e1" />
              </g>
            ))}
            {/* Cutaway Gearbox Oil & Meshing Helical Gears Window */}
            <rect x={-64} y={-28} width={128} height={64} rx={6} fill="#0f172a" stroke="#94a3b8" strokeWidth={1.3} />
            {/* Input Pinion Gear */}
            <g transform={`translate(-32, -6) rotate(${inAngle})`}>
              <circle cx={0} cy={0} r={16} fill="#94a3b8" stroke="#e2e8f0" strokeWidth={2} strokeDasharray="4,3" />
              <circle cx={0} cy={0} r={6} fill="#334155" stroke="#cbd5e1" strokeWidth={1.5} />
              <line x1={-12} y1={0} x2={12} y2={0} stroke="#0f172a" strokeWidth={2} />
            </g>
            {/* Output Bull Helical Gear */}
            <g transform={`translate(18, 6) rotate(${outAngle})`}>
              <circle cx={0} cy={0} r={25} fill="#64748b" stroke="#cbd5e1" strokeWidth={2.5} strokeDasharray="5,3" />
              <circle cx={0} cy={0} r={14} fill="#475569" stroke="#94a3b8" strokeWidth={1.5} />
              <circle cx={0} cy={0} r={7} fill="#d97706" />
              <line x1={-18} y1={0} x2={18} y2={0} stroke="#0f172a" strokeWidth={2.2} />
              <line x1={0} y1={-18} x2={0} y2={18} stroke="#0f172a" strokeWidth={2.2} />
            </g>
            {/* Splined Output Shaft Boss & Brass Sight Plug */}
            <rect x={54} y={0} width={34} height={14} rx={2} fill="#cbd5e1" stroke="#334155" strokeWidth={1.2} />
            <circle cx={-52} cy={22} r={5} fill="#d97706" stroke="#fde68a" strokeWidth={1} />
            {/* Digital Telemetry Pill */}
            <rect x={-56} y={39} width={112} height={14} rx={2} fill="#020617" />
            <text x={0} y={49} textAnchor="middle" fontSize={7.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700} fill={active ? '#38bdf8' : '#94a3b8'}>
              {simRunning ? `${rpm}→${outRpm} RPM` : `HELICAL ${ratio}:1`}
            </text>
          </g>
        );
      }
    }
  };

  return (
    <g>
      <g transform={`rotate(${component.rotation})`}>{renderHardware()}</g>

      {/* Terminal screw dots & clear export terminal numbers */}
      {def.terminals.map((t) => {
        const r = rotateOffset(t.dx, t.dy, component.rotation);
        const lx = r.dx === 0 ? 10 : r.dx + (r.dx < 0 ? 8 : -8);
        const ly = r.dy === 0 ? -7 : r.dy + (r.dy < 0 ? 12 : -6);
        return (
          <g key={t.id} pointerEvents="none">
            <circle
              cx={r.dx}
              cy={r.dy}
              r={isExport ? 2.9 : 2.5}
              fill={isExport ? '#b45309' : '#d97706'}
              stroke="#0f172a"
              strokeWidth={isExport ? 1 : 0.7}
            />
            {isExport &&
              component.type !== 'supply_3ph' &&
              component.type !== 'supply_1ph' &&
              component.type !== 'supply_dc48' &&
              component.type !== 'supply_dc24' &&
              component.type !== 'supply_dc12' && (
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize={8.5}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={700}
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth={2.6}
                  style={{ paintOrder: 'stroke' }}
                >
                  {t.label}
                </text>
              )}
          </g>
        );
      })}

      {/* Tag & Label */}
      {component.tag && (
        <text
          x={def.width / 2 + 8}
          y={-4}
          textAnchor="start"
          fontSize={isExport ? 12 : 11}
          fontFamily="IBM Plex Mono, monospace"
          fontWeight={700}
          fill={isExport ? '#000000' : energized || active ? '#0284c7' : 'currentColor'}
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
          fill={isExport ? '#1e293b' : '#64748b'}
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
