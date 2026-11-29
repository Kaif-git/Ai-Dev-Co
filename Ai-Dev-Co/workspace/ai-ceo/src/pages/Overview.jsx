import React, { useState } from 'react';
import { Icon, Button, Badge, Progress, Stat, SectionHeading, Avatar } from '../components/ui.jsx';
import Office from '../components/Office.jsx';
import { CashChart } from '../components/Charts.jsx';
import { fmt, num, dateLabel, FIELDS } from '../simulation/data.js';
import { dailyRevenue, dailyCosts, runway, modelScore, marketShare, salaryTotal } from '../simulation/engine.js';

export default function Overview({ state, navigate, open, onEmployee }) {
  const [metric,setMetric] = useState('cash'); const [dismissed,setDismissed] = useState(false);
  const revenue = dailyRevenue(state), costs = dailyCosts(state), run = runway(state);
  const active = state.research.filter(r => r.status === 'active'); const training = state.models.filter(m => m.status === 'training');
  const live = state.products.filter(p => p.status === 'live'); const customers = live.reduce((a,p) => a+p.customers,0);
  const steps = [
    { label:'Bring great minds on board', done:state.milestones.hired, page:'employees', icon:'UserPlus' },
    { label:'Make a research breakthrough', done:state.milestones.researched, page:'research', icon:'FlaskConical' },
    { label:'Train your next AI model', done:state.milestones.trained, page:'models', icon:'Box' },
    { label:'Launch your first product', done:state.milestones.released, page:'products', icon:'Rocket' },
    { label:'Earn your first revenue', done:state.milestones.revenue, page:'finance', icon:'TrendingUp' },
  ];
  const completed = steps.filter(s => s.done).length;
  return <>
    <div className="overview-heading"><div><div className="eyebrow"><span className="tiny-sun">✳</span> YOUR COMPANY, AT A GLANCE</div><h1>Big ambition. <span>Real decisions.</span></h1><p>Welcome back, CEO. Let’s move the frontier forward.</p></div><Button variant="primary" icon="Plus" onClick={() => open(state.products.length ? 'train' : 'product')}>{state.products.length ? 'Train a model' : 'Build a product'}</Button></div>
    <div className="company-strip"><div className="company-monogram">a<span>↗</span></div><div><strong>{state.name}</strong><span>Private · Seed stage</span></div><div className="company-strip-divider" /><span className="strip-location"><Icon name="Globe2" size={15} />San Francisco, CA</span><div className="strip-right"><Badge dot>{state.outcome ? 'Run complete' : 'Company operational'}</Badge><span className="strip-day">DAY {String(state.day+1).padStart(3,'0')}</span></div></div>
    <div className="stats-grid">
      <Stat label="Cash reserves" value={fmt(state.cash)} icon="Wallet" detail={run === Infinity ? 'Cash-flow positive' : `${run} days of runway`} tone="stat-sage" />
      <Stat label="Company valuation" value={fmt(state.valuation)} icon="TrendingUp" detail={`${state.ownership}% founder ownership`} />
      <Stat label="Monthly revenue" value={fmt(revenue*30)} icon="ChartNoAxesCombined" detail={`${num(customers)} active customers`} />
      <Stat label="Board confidence" value={<>{Math.round(state.confidence)}<span className="value-unit">%</span></>} icon="BriefcaseBusiness" detail={state.confidence >= 65 ? 'The board is on your side' : state.confidence >= 35 ? 'Room to build trust' : 'Your position is at risk'} />
    </div>
    <div className="overview-main-grid">
      <div className="overview-left">
        <section className="panel office-overview"><SectionHeading title="Where the future gets built" subtitle="Your team. Your space. Your next big idea."><button className="text-link" onClick={() => navigate('office')}>Manage office <Icon name="ArrowUpRight" size={15} /></button></SectionHeading><Office state={state} compact onEmployee={onEmployee} onExpand={() => navigate('office')} /></section>
        <section className="panel cash-panel"><SectionHeading title="Financial health"><div className="segmented small">{[['cash','Cash'],['valuation','Valuation']].map(([id,label]) => <button key={id} className={metric===id?'active':''} onClick={()=>setMetric(id)}>{label}</button>)}</div></SectionHeading><div className="chart-summary"><strong>{fmt(metric==='cash'?state.cash:state.valuation)}</strong><span><span className={`legend-dot ${revenue>=costs?'':'amber'}`} />{revenue>=costs?'Sustainable operations':`${fmt(costs-revenue)} net daily burn`}</span><span className="chart-period">Last {Math.min(30,state.history.length)} days</span></div><CashChart history={state.history.slice(-30)} metric={metric} height={185} /><div className="chart-foot"><span><Icon name="ArrowUpRight" size={15} />{fmt(revenue*30)} monthly revenue</span><span><Icon name="ArrowDownRight" size={15} />{fmt(costs*30)} monthly costs</span><button className="text-link" onClick={()=>navigate('finance')}>View finances <Icon name="ArrowRight" size={14} /></button></div></section>
      </div>
      <div className="overview-right">
        <section className="mission-card"><div className="mission-top"><span className="eyebrow">THE BIG PICTURE</span><Icon name="Sparkles" size={21} /></div><h2>A small team.<br />An extraordinary mission.</h2><p>The race to AGI starts with the decisions you make today.</p><div className="mission-progress-label"><span>Your founding journey</span><strong>{completed} / 5</strong></div><Progress value={completed/5*100} /><div className="mission-steps">{steps.map(step=><button key={step.label} onClick={()=>navigate(step.page)} className={step.done?'done':''}><span className="step-check"><Icon name={step.done?'Check':step.icon} size={13} /></span><span>{step.label}</span><Icon name="ChevronRight" size={13} /></button>)}</div><div className="mission-footer"><Icon name="Target" size={16} />Build. Release. Learn. Repeat.</div></section>
        <section className="panel focus-panel"><SectionHeading title="In the works"><Badge tone="neutral">{active.length+training.length} active</Badge></SectionHeading>{active.slice(0,2).map(r=><button className="work-item" key={r.id} onClick={()=>navigate('research')}><span className="work-icon purple"><Icon name="FlaskConical" size={18} /></span><div><strong>{FIELDS.find(f=>f.id===r.field)?.name} research</strong><span>{r.team.length} researchers · {Math.round(r.progress)}% complete</span><Progress value={r.progress} color="purple" /></div><Icon name="ChevronRight" size={15} /></button>)}{training.slice(0,2).map(m=><button className="work-item" key={m.id} onClick={()=>navigate('models')}><span className="work-icon blue"><Icon name="Box" size={18} /></span><div><strong>{m.name}</strong><span>Training · {Math.round(m.progress)}% complete</span><Progress value={m.progress} color="blue" /></div><Icon name="ChevronRight" size={15} /></button>)}{!active.length&&!training.length&&<p className="muted small-text">Your next breakthrough starts with a new project.</p>}<button className="focus-add" onClick={()=>open('research')}><Icon name="Plus" size={16} />Start a research project</button></section>
        <section className="panel pulse-panel"><SectionHeading title="Industry pulse"><button className="icon-btn" onClick={()=>navigate('social')} aria-label="View social feed"><Icon name="ArrowUpRight" size={17} /></button></SectionHeading>{state.feed.slice(0,2).map(f=><div className="pulse-item" key={f.id}><Avatar person={f} size={29} /><div><strong>{f.author}<span>{dateLabel(f.day,{month:'short',day:'numeric'})}</span></strong><p>{f.text}</p></div></div>)}<button className="text-link" onClick={()=>navigate('market')}>See what your rivals are doing <Icon name="ArrowRight" size={14} /></button></section>
      </div>
    </div>
    <div className="bottom-note"><Icon name="ShieldCheck" size={14} /><span>Your progress is saved automatically on this device.</span><span>AI CEO · Systems prototype v0.1</span></div>
  </>;
}
