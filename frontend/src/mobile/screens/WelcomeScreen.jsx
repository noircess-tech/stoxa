import { useRef, useState } from 'react'
import { BarChart3, Check, Database, Layers3, Package, ShoppingBag, Users, Zap, Target, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { publicPaths, registrationPaths } from '../../constants/routePaths.js'
import MobileBrand, { mobileBrandIcon } from './MobileBrand.jsx'

const modules = [['Inventory',Package],['Finance',Database],['Sales',ShoppingBag],['Human Capital',Users]]
const pages = [
  { title: 'Run your business', accent: 'on STOXA.', description: 'Streamline operations, connect processes, and control workflows across your organisation.', type: 'platform', items: [['Operations',Check],['Workflows',Check],['Control',Check]] },
  { title: 'Powerful business', accent: 'modules, all in one.', description: 'Manage key business areas with integrated modules for finance, sales, inventory, people, and more.', type: 'modules', items: modules },
  { title: 'Turn data into', accent: 'smarter decisions.', description: 'Get real-time insights, track performance across your operations, and fuel continuous growth.', type: 'insights', items: [['Real-time insights',Zap],['Performance tracking',Target],['Business growth',TrendingUp]] },
]
function WelcomeArtwork({ type }) {
  return <div className={'stoxa-welcome-art stoxa-violet-art stoxa-violet-art--'+type} aria-hidden="true">
    <div className="stoxa-violet-orbit"/><div className="stoxa-violet-orbit second"/>
    {type==='platform' ? <>
      {[[BarChart3,'one'],[Layers3,'two'],[Package,'three'],[Users,'four']].map(([Icon,position])=><div key={position} className={'stoxa-violet-tile '+position}><Icon size={40} strokeWidth={1.5}/></div>)}
      <div className="stoxa-violet-tile center"><img src={mobileBrandIcon} alt=""/></div>
    </> : type==='modules' ? <div className="stoxa-violet-stack">
      {modules.map(([label,Icon],i)=><div key={label} style={{'--i':i}}><Icon size={27} strokeWidth={1.6}/><span>{label}</span></div>)}
    </div> : <div className="stoxa-violet-insights">
      <div className="stoxa-violet-chart-title"><BarChart3 size={19}/> Business Insights</div>
      <div className="stoxa-violet-bars">{[18,30,41,53,48,69,81,94].map((height,i)=><i key={i} style={{height:height+'%'}}/>)}</div>
      <div className="stoxa-violet-chart-line"/><div className="stoxa-violet-chart-line short"/>
    </div>}
  </div>
}
export default function WelcomeScreen() {
  const [step,setStep]=useState(0)
  const touch=useRef(null)
  const slide=pages[step],last=step===pages.length-1
  function move(delta){setStep(value=>Math.max(0,Math.min(pages.length-1,value+delta)))}
  return <main className="stoxa-mobile-entry stoxa-welcome stoxa-violet-welcome">
    <div className="stoxa-welcome-inner">
      <header className="stoxa-welcome-header"><MobileBrand compact/>{!last&&<button className="stoxa-entry-quiet" type="button" onClick={()=>setStep(pages.length-1)}>Skip</button>}</header>
      <section className="stoxa-welcome-slide" aria-label="Introduction"
        onTouchStart={event=>{const p=event.touches[0];touch.current=p?{x:p.clientX,y:p.clientY}:null}}
        onTouchCancel={()=>{touch.current=null}}
        onTouchEnd={event=>{const p=event.changedTouches[0],s=touch.current;touch.current=null;if(!s||!p)return;const dx=p.clientX-s.x,dy=p.clientY-s.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)}}>
        <WelcomeArtwork type={slide.type}/>
        <div className="stoxa-welcome-copy" key={slide.type} aria-live="polite">
          <h1>{slide.title}<br/><span>{slide.accent}</span></h1>
          <p>{slide.description}</p>
        </div>
        <div className={'stoxa-violet-features '+(step===0?'chips':'')}>{slide.items.map(([label,Icon])=><div key={label}><Icon size={step===0?15:23} strokeWidth={1.7}/><span>{label}</span></div>)}</div>
      </section>
      <footer className="stoxa-welcome-actions">
        <nav className="stoxa-welcome-dots" aria-label="Introduction pages">{pages.map((page,i)=><button type="button" key={page.type} aria-label={'Page '+(i+1)+' of '+pages.length} aria-current={i===step?'step':undefined} onClick={()=>setStep(i)}><span/></button>)}</nav>
        <div className="stoxa-welcome-main-action">
          {step>0&&!last&&<button type="button" className="stoxa-entry-back" aria-label="Previous page" onClick={()=>move(-1)}>Back</button>}
          {last?<Link className="stoxa-entry-primary" to={registrationPaths.account}>Get Started</Link>:<button type="button" className="stoxa-entry-primary" onClick={()=>move(1)}>Next</button>}
        </div>
        {last&&<Link to={publicPaths.signIn} className="stoxa-entry-secondary">Sign In</Link>}
      </footer>
    </div>
  </main>
}
