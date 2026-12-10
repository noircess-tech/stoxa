import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BarChart3, Building2, Check, ClipboardList, LayoutGrid, Package, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { publicPaths, registrationPaths } from '../../constants/routePaths.js'
import MobileBrand from './MobileBrand.jsx'

const pages = [
  { eyebrow: 'YOUR BUSINESS, CONNECTED', title: 'Everything works better together.', description: 'Connect your teams, business applications and daily operations in one workspace.', type: 'workspace' },
  { eyebrow: 'BUILT FOR CONTROL', title: 'Your information. Your control.', description: 'Keep business records organised and control who can access your workspace.', type: 'security' },
  { eyebrow: 'READY FOR WHAT’S NEXT', title: 'Take your business further.', description: 'Manage inventory, sales, people and more with the applications included in your plan.', type: 'applications' },
]
function WelcomeArtwork({ type }) {
  return <div className={'stoxa-welcome-art stoxa-welcome-art--' + type} aria-hidden="true">
    <div className="stoxa-welcome-orbit orbit-one" /><div className="stoxa-welcome-orbit orbit-two" />
    {type === 'workspace' ? <>
      <div className="stoxa-welcome-dashboard">
        <div className="stoxa-welcome-dashboard-top"><LayoutGrid size={18} /><span>Workspace</span><span className="stoxa-art-dot" /></div>
        <div className="stoxa-welcome-dashboard-body">
          <div className="stoxa-art-bars">{[38,66,48,85,63,96,79].map((height,i)=><i key={i} style={{height:height+'%'}} />)}</div>
          <div className="stoxa-art-lines"><i/><i/><i/></div>
        </div>
        <div className="stoxa-art-mini-grid"><div><Package size={19}/><i/></div><div><ClipboardList size={19}/><i/></div></div>
      </div>
      <div className="stoxa-art-float art-float-top"><BarChart3 size={25}/></div>
      <div className="stoxa-art-float art-float-bottom"><Check size={25}/></div>
    </> : type === 'security' ? <>
      <div className="stoxa-art-document"><i/><i/><i/><i/></div>
      <div className="stoxa-art-shield"><ShieldCheck size={72} strokeWidth={1.5}/></div>
      <div className="stoxa-art-float art-float-bottom"><Check size={25}/></div>
    </> : <div className="stoxa-art-app-grid">
      {[['Operations',Building2],['Inventory',Package],['People',Users],['Insights',BarChart3]].map(([label,Icon])=><div key={label}><Icon size={29} strokeWidth={1.7}/><span>{label}</span></div>)}
    </div>}
  </div>
}
export default function WelcomeScreen() {
  const [step,setStep] = useState(0)
  const touch = useRef(null)
  const slide = pages[step]
  const last = step === pages.length-1
  function move(delta) { setStep(value=>Math.max(0,Math.min(pages.length-1,value+delta))) }
  return <main className="stoxa-mobile-entry stoxa-welcome">
    <div className="stoxa-welcome-inner">
      <header className="stoxa-welcome-header">
        <MobileBrand compact/>
        {!last && <button className="stoxa-entry-quiet" type="button" onClick={()=>setStep(pages.length-1)}>Skip</button>}
      </header>
      <section className="stoxa-welcome-slide" aria-label="Introduction"
        onTouchStart={event=>{const point=event.touches[0];touch.current=point?{x:point.clientX,y:point.clientY}:null}}
        onTouchCancel={()=>{touch.current=null}}
        onTouchEnd={event=>{const point=event.changedTouches[0], start=touch.current;touch.current=null;if(!start||!point)return;const dx=point.clientX-start.x,dy=point.clientY-start.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)}}>
        <WelcomeArtwork type={slide.type}/>
        <div className="stoxa-welcome-copy" key={slide.type} aria-live="polite">
          <p className="stoxa-entry-eyebrow">{slide.eyebrow}</p>
          <h1>{slide.title}</h1>
          <p>{slide.description}</p>
        </div>
      </section>
      <footer className="stoxa-welcome-actions">
        <nav className="stoxa-welcome-dots" aria-label="Introduction pages">
          {pages.map((page,i)=><button type="button" key={page.type} aria-label={'Page '+(i+1)+' of '+pages.length} aria-current={i===step?'step':undefined} onClick={()=>setStep(i)}><span/></button>)}
        </nav>
        <div className="stoxa-welcome-main-action">
          {step>0 && <button type="button" className="stoxa-entry-back" aria-label="Previous page" onClick={()=>move(-1)}><ArrowLeft size={21}/></button>}
          {last ? <Link className="stoxa-entry-primary" to={registrationPaths.account}>Create account <ArrowRight size={20}/></Link> : <button type="button" className="stoxa-entry-primary" onClick={()=>move(1)}>{step===0?'Get started':'Next'} <ArrowRight size={20}/></button>}
        </div>
        <Link to={publicPaths.signIn} className="stoxa-entry-secondary">Sign in</Link>
        {!last&&<Link className="stoxa-entry-text" to={registrationPaths.account}>Create account</Link>}
        <p className="stoxa-entry-credit">Powered by NOIRCESS</p>
      </footer>
    </div>
  </main>
}
