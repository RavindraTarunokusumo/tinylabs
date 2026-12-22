"use client"
import {useEffect,useRef,useState} from 'react'

export function useVisible(){
 const node=useRef(null)
 const [visible,show]=useState(false)
 useEffect(()=>{
   if(!('IntersectionObserver' in window)){show(true);return}
   const io=new IntersectionObserver(([entry])=>show(entry.isIntersecting),{threshold:.1})
   if(node.current)io.observe(node.current)
   return ()=>io.disconnect()
 },[])
 return [node,visible]
}

export function Motion({change,paused}){
 useEffect(()=>{
  if(paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return
  const targets=document.querySelectorAll('.journalFigure,.graph,.explain>div,.card,.matchBox,.heroart,.past,.outcomeBars,.scoreTicket')
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    const t=entry.target
    if(entry.isIntersecting){
     t.classList.add('arrived')
     t.classList.remove('waiting')
    }
    t.classList.toggle('away',!entry.isIntersecting)
   }
  },{rootMargin:'0px 0px -3% 0px'})
  targets.forEach(t=>{
   if(!t.classList.contains('arrived')&&t.getBoundingClientRect().top>window.innerHeight*.95)t.classList.add('waiting')
   observer.observe(t)
  })
  let frame=0
  const scenes=document.querySelectorAll('.matchBox,.picture')
  function scroll(){
   if(frame)return
   frame=requestAnimationFrame(()=>{
    frame=0
    scenes.forEach(t=>{
     const {top,height}=t.getBoundingClientRect()
     const factor=Math.min(1,Math.max(-1,(top+height/2-window.innerHeight/2)/(window.innerHeight/2)))
     t.style.setProperty('--shift',factor*10+'px')
    })
   })
  }
  scroll()
  window.addEventListener('scroll',scroll,{passive:true})
  return ()=>{
    observer.disconnect()
    window.removeEventListener('scroll',scroll)
    cancelAnimationFrame(frame)
    targets.forEach(t=>t.classList.remove('waiting','away'))
    scenes.forEach(t=>t.style.removeProperty('--shift'))
  }
 },[change,paused])
 return null
}

export function lean(e){
 if(e.pointerType!=='mouse'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const t=e.currentTarget, r=t.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5
 t.style.setProperty('--lean',x*7+'deg')
 t.style.setProperty('--bob',y*12+'px')
 t.style.setProperty('--glance',x*7+'px')
}
export function reset(e){
 for(const prop of ['--lean','--bob','--glance'])e.currentTarget.style.removeProperty(prop)
}
