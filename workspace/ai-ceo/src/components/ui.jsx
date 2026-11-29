import React, { useEffect, useRef } from 'react';
import { LayoutDashboard, Building2, Users, FlaskConical, Box, Layers, ChartNoAxesCombined, Landmark, Globe2, MessagesSquare, Sparkles, BriefcaseBusiness, ArrowUpRight, ArrowRight, ArrowDownRight, Plus, X, Check, ChevronRight, ChevronDown, Play, Pause, FastForward, SkipForward, CalendarDays, Settings2, Bell, Search, HelpCircle, Menu, Wallet, TrendingUp, TrendingDown, CircleDollarSign, Cpu, Server, MessageSquare, Code2, Braces, Workflow, Zap, Target, ShieldCheck, Clock3, MoreHorizontal, Circle, CheckCircle2, AlertTriangle, Trophy, RefreshCw, Download, Upload, Save, Rocket, Lightbulb, Heart, Repeat2, Send, ExternalLink, LockKeyhole, GraduationCap, UserPlus, Trash2, Monitor, Armchair, Expand, Minus, BookOpen, Volume2, Command, CircleHelp, CheckCheck, Activity, Bot, PanelLeftClose } from 'lucide-react';
const icons = { LayoutDashboard, Building2, Users, FlaskConical, Box, Layers, ChartNoAxesCombined, Landmark, Globe2, MessagesSquare, Sparkles, BriefcaseBusiness, ArrowUpRight, ArrowRight, ArrowDownRight, Plus, X, Check, ChevronRight, ChevronDown, Play, Pause, FastForward, SkipForward, CalendarDays, Settings2, Bell, Search, HelpCircle, Menu, Wallet, TrendingUp, TrendingDown, CircleDollarSign, Cpu, Server, MessageSquare, Code2, Braces, Workflow, Zap, Target, ShieldCheck, Clock3, MoreHorizontal, Circle, CheckCircle2, AlertTriangle, Trophy, RefreshCw, Download, Upload, Save, Rocket, Lightbulb, Heart, Repeat2, Send, ExternalLink, LockKeyhole, GraduationCap, UserPlus, Trash2, Monitor, Armchair, Expand, Minus, BookOpen, Volume2, Command, CircleHelp, CheckCheck, Activity, Bot, PanelLeftClose };
export function Icon({ name, size = 18, ...props }) { const C = icons[name] || Circle; return <C size={size} strokeWidth={1.7} aria-hidden="true" {...props} />; }
export function Button({ children, icon, variant = 'secondary', small, className = '', ...props }) { return <button className={`btn btn-${variant} ${small ? 'btn-small' : ''} ${className}`} {...props}>{icon && <Icon name={icon} size={small ? 15 : 17} />}{children}</button>; }
export function Badge({ children, tone = 'green', dot = false }) { return <span className={`badge badge-${tone}`}>{dot && <span className="status-dot" />}{children}</span>; }
export function Progress({ value, color = 'green', className = '' }) { return <div className={`progress ${color} ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>; }
export function Avatar({ person, size = 38 }) { return <span className="avatar" style={{ width: size, height: size, background: person.color || '#c8d8be', fontSize: size * 0.32 }}>{person.avatar || person.name?.split(' ').map(s => s[0]).join('')}</span>; }
export function Empty({ icon = 'Lightbulb', title, children, action }) { return <div className="empty"><span className="empty-icon"><Icon name={icon} size={28} /></span><h3>{title}</h3><p>{children}</p>{action}</div>; }
export function PageHeading({ eyebrow, title, description, children }) { return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div><div className="heading-actions">{children}</div></div>; }
export function SectionHeading({ title, subtitle, children }) { return <div className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</div>; }
export function Stat({ label, value, icon, detail, trend, spark, tone = '' }) { return <div className={`stat-card ${tone}`}><div className="stat-top"><span>{label}</span><Icon name={icon} size={18} /></div><div className="stat-value">{value}</div><div className="stat-bottom">{trend && <span className={trend.startsWith('−') ? 'negative' : 'positive'}><Icon name={trend.startsWith('−') ? 'ArrowDownRight' : 'ArrowUpRight'} size={14} />{trend}</span>}<span>{detail}</span></div>{spark && <div className="stat-spark">{spark}</div>}</div>; }
export function Modal({ title, subtitle, children, onClose, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const old = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ref.current?.focus();
    const handler = e => {
      if (e.key === 'Escape' && onClose) onClose();
      if (e.key === 'Tab') {
        const nodes = ref.current?.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]');
        if (!nodes?.length) return;
        const first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => { document.body.style.overflow = old; document.removeEventListener('keydown', handler); previous?.focus(); };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose?.(); }}><section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}><div className="modal-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{onClose && <button className="icon-btn" onClick={onClose} aria-label="Close dialog"><Icon name="X" size={21} /></button>}</div>{children}</section></div>;
}
export function Field({ label, hint, children }) { return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>; }
export function Notice({ children, tone = 'info', icon = 'Lightbulb' }) { return <div className={`notice notice-${tone}`}><Icon name={icon} size={19} /><div>{children}</div></div>; }
export function Tabs({ items, value, onChange }) { return <div className="tabs" role="tablist">{items.map(item => <button key={item.id} role="tab" aria-selected={value === item.id} className={value === item.id ? 'active' : ''} onClick={() => onChange(item.id)}>{item.label}{item.count !== undefined && <span>{item.count}</span>}</button>)}</div>; }
