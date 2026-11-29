import React, { useState } from 'react';
import { Icon, Button, Badge } from './ui.jsx';

function Desk({ x, y, color = '#b5c9b5', person, index = 0 }) {
  return <g transform={`translate(${x},${y})`} className="office-desk">
    <ellipse cx="8" cy="34" rx="39" ry="15" fill="#263e36" opacity=".07" />
    <path d="M-32 0v19M24 13v19M40-4v19" stroke="#8e9c92" strokeWidth="4" />
    <path d="M-38-4 2-25 46-4 6 18Z" fill="#f4f2e9" stroke="#c4cec1" strokeWidth="1.3" />
    <path d="M-38-4v5L6 23l40-22v-5L6 18Z" fill="#d6ddcf" />
    <path d="M-8-13 8-21 24-13 8-5Z" fill="#798e86" />
    <path d="M-9-14v-17l18-8v18Z" fill="#344e48" />
    <path d="M-6-17v-11l12-6v11Z" fill={color} />
    <path d="M-9-14 8-6l17-8v3L8 0-9-10Z" fill="#9bada1" />
    <path d="M15 0 25-5 32-1 22 4Z" fill="#d6c3a2" />
    <g className={`office-person person-${index % 4}`} style={{ animationDelay: `${index * -2.3}s` }}>
      <ellipse cx="-6" cy="29" rx="15" ry="7" fill="#355345" opacity=".13" />
      <path d="M-15 16v13l11 6 12-6V16" fill="#657d73" />
      <path d="M-17 8q10-9 20 0l3 14-12 6-12-7Z" fill={person?.color || '#c5b59e'} />
      <path d="M-12 24v10M0 27v9" stroke="#3b514c" strokeWidth="5" strokeLinecap="round" />
      <circle cx="-7" cy="1" r="8" fill="#dfb99c" />
      <path d="M-15 1q-4-13 8-13 10 1 9 11l-5-5-10 3Z" fill="#4b443d" />
    </g>
  </g>;
}
function Plant({ x, y }) { return <g transform={`translate(${x},${y})`}><ellipse cy="12" rx="12" ry="6" fill="#658271" opacity=".15" /><path d="M-9-2h18l-3 17H-5Z" fill="#d5c4aa" /><path d="M0 0v-24" stroke="#577960" strokeWidth="3" /><ellipse cx="-8" cy="-18" rx="6" ry="12" transform="rotate(-35 -8 -18)" fill="#7e9d71" /><ellipse cx="8" cy="-24" rx="6" ry="12" transform="rotate(35 8 -24)" fill="#9ab585" /><ellipse cy="-29" rx="5" ry="12" fill="#65896a" /></g>; }
export default function Office({ state, compact = false, onEmployee, onExpand }) {
  const [zoom, setZoom] = useState(1); const [selected, setSelected] = useState(null);
  const desks = [[164,145],[238,181],[333,110],[408,147],[172,242],[247,278],[353,217],[428,254],[520,188],[535,283],[322,334],[440,355]];
  const count = Math.min(desks.length, state.employees.length + (state.officeDesks || 0));
  return <div className={`office-card ${compact ? 'office-compact' : ''}`}>
    <div className="office-toolbar"><div><span className="floor-label"><Icon name="Building2" size={16} /> FLOOR 01</span><span className="office-location">San Francisco headquarters</span></div><Badge dot>{state.employees.length} in the office</Badge></div>
    <div className="office-canvas"><div className="office-grid" /><svg viewBox="50 15 610 425" role="img" aria-label="Isometric office with employees at desks, research area and server room" style={{ transform: `scale(${zoom})` }}>
      <defs><pattern id="floorTiles" width="42" height="24" patternUnits="userSpaceOnUse" patternTransform="matrix(1,.48,-1,.48,330,55)"><rect width="42" height="42" fill="#e4e9dd" /><path d="M42 0H0V42" fill="none" stroke="#d5ddcf" strokeWidth=".8" /></pattern><linearGradient id="wallL" x2="0" y2="1"><stop stopColor="#f2f3e9" /><stop offset="1" stopColor="#dce4d6" /></linearGradient></defs>
      <path d="M75 236 337 88 642 237 379 403Z" fill="#486451" opacity=".10" transform="translate(0,14)" />
      <path d="M75 218 337 70 642 219 379 385Z" fill="url(#floorTiles)" stroke="#c6d0bf" strokeWidth="2" />
      <path d="M75 218v-92L337-22v92Z" fill="url(#wallL)" />
      <path d="M337 70V-22L642 127v92Z" fill="#cdd9c7" />
      <path d="M75 218v10l304 167 263-166v-10L379 385Z" fill="#bccab4" />
      <path d="M95 125 204 63v61L95 187Z" fill="#9ebcb3" stroke="#fafbf3" strokeWidth="5" />
      <path d="M149 94v62M95 156l109-63" stroke="#f7f8ef" strokeWidth="4" />
      <path d="M224 53 315 1v63l-91 52Z" fill="#a6c3ba" stroke="#f9faf2" strokeWidth="5" />
      <path d="M270 27v63" stroke="#f7f8ef" strokeWidth="4" />
      <path d="M365 16 473 69v53l-108-53Z" fill="#f3f4e9" stroke="#b8c8b1" strokeWidth="3" />
      <text x="382" y="52" fill="#56705b" fontSize="12" fontWeight="700" transform="rotate(26 382 52)">ATLAS</text>
      <path d="M496 84 595 132v54l-99-49Z" fill="#81968b" />
      <path d="M505 99 582 137M505 112 582 150M505 125 582 163" stroke="#c5d4c2" strokeWidth="3" />
      <path d="M113 216 302 109M300 321 559 174" stroke="#bacab5" strokeWidth="3" strokeDasharray="5 5" />
      <g transform="translate(115,206)"><path d="M-15 0 18-18 50-2 17 16Z" fill="#a5b797" /><path d="M-15 0v-13l32 16v13Z" fill="#8fa17f" /><path d="M-15-13v-12l32 16v12Z" fill="#b7c7a7" /><path d="M17 3l33-18v13L17 16Z" fill="#9eaf8e" /></g>
      {desks.slice(0, count).map(([x,y], i) => <g key={i} onClick={() => { const e = state.employees[i]; if(e) { setSelected(e); onEmployee?.(e); } }} role={state.employees[i] ? 'button' : undefined} tabIndex={state.employees[i] ? 0 : undefined} aria-label={state.employees[i] ? `View ${state.employees[i].name}` : 'Empty desk'} onKeyDown={e => { if(e.key === 'Enter' && state.employees[i]) { setSelected(state.employees[i]); onEmployee?.(state.employees[i]); } }}><Desk x={x} y={y} person={state.employees[i]} index={i} color={i % 3 === 0 ? '#b3d5b7' : i % 3 === 1 ? '#b2cdd8' : '#d4c4dd'} /></g>)}
      <Plant x={105} y={239} /><Plant x={594} y={231} /><Plant x={359} y={354} /><Plant x={328} y={96} />
      <g transform="translate(548,204)"><path d="M-15-45 5-55 25-45v57L5 23-15 12Z" fill="#526b61" /><path d="M5-35v58l20-11v-57Z" fill="#3e574e" /><path d="M-10-35l10 5M-10-22l10 5M-10-9l10 5M-10 4l10 5" stroke="#a7d6aa" strokeWidth="3" /><circle cx="14" cy="-26" r="2" fill="#c5efa3" /><circle cx="14" cy="-12" r="2" fill="#c5efa3" /></g>
      <g transform="translate(370,311)"><path d="M-38 0 0-22 43 0 4 23Z" fill="#f2f0df" stroke="#c4cfba" /><path d="M-38 0v8l42 23 39-23v-8L4 23Z" fill="#c5cfb8" /><path d="M-28 5v17M32 10v17" stroke="#8e9f86" strokeWidth="4" /><path d="M-12-3 2-11 17-3 3 5Z" fill="#b7c7d1" /><circle cx="-17" cy="2" r="4" fill="#d4b793" /></g>
      <text x="151" y="303" fill="#78917b" fontSize="9" fontWeight="700" letterSpacing="2" transform="rotate(28 151 303)">RESEARCH & DEVELOPMENT</text>
      <text x="455" y="306" fill="#78917b" fontSize="9" fontWeight="700" letterSpacing="2" transform="rotate(-28 455 306)">ENGINEERING</text>
    </svg><div className="office-zoom"><button aria-label="Zoom out" onClick={() => setZoom(z => Math.max(.8,z-.1))}><Icon name="Minus" size={16} /></button><span>{Math.round(zoom*100)}%</span><button aria-label="Zoom in" onClick={() => setZoom(z => Math.min(1.3,z+.1))}><Icon name="Plus" size={16} /></button></div>{compact && <button className="office-expand" onClick={onExpand} aria-label="Open office"><Icon name="Expand" size={16} /></button>}</div>
    <div className="office-footer"><span><span className="legend-dot" />Workstation <span className="legend-dot lavender" />Research <span className="legend-dot blue" />Engineering</span><span>{selected ? `${selected.name} · ${selected.department}` : 'A little room for a big idea.'}</span></div>
  </div>;
}
