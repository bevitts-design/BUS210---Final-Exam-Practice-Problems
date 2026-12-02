(() => {
  const legacy = /^#(TVM|Bonds|Equities|WACC)(?:-application(?:-title)?)?$/
  if (legacy.test(location.hash)) {
    location.replace('practice.html' + location.hash)
    return
  }

  const blue='#285084', red='#a22737'
  const pen=getComputedStyle(document.documentElement).getPropertyValue('--pen')
  const renderers={
    'tvm-line': (g) => {
      const slots=[.08,.29,.50,.71,.92]
      g.arrow(.05,.43,.965,.43)
      slots.forEach((x,i)=>{g.tick(x,.43);g.label(String(i),x,.53)})
      g.label('Today',.08,.71);g.label('Compounding',.5,.26)
      g.arrow(.88,.72,.22,.72,red);g.label('Discounting',.55,.91)
    },
    'bond-line': (g) => {
      const slots=[.055,.198,.341,.484,.627,.770,.913]
      g.arrow(.035,.50,.98,.50)
      slots.forEach((x,i)=>{
        g.tick(x,.50);g.label(String(i),x,.61)
        if(i>0)g.label(i===6?'$25 + $1,000':'$25',i===6?.884:x,.28,i===6?red:blue,g.small)
      })
      g.label('Today',.055,.83);g.label('Coupon periods',.56,.83)
    },
    'bond-curve': (g) => {
      g.arrow(.12,.78,.12,.12);g.arrow(.12,.78,.94,.78)
      g.label('Bond price',.16,.15,blue,g.small,'left')
      g.label('Required yield',.95,.94,blue,g.small,'right')
      g.curve(.22,.21,.35,.48,.55,.65,.86,.68)
      g.label('Higher yield',.78,.31,red,g.small)
      g.arrow(.80,.40,.80,.61,red)
    },
    'capm-flow': (g) => {
      const items=[[.18,'Market risk premium','6.5%'],[.5,'Multiply by beta','1.2'],[.82,'Add risk-free rate','4.5%']]
      for (const [x, title, value] of items) {g.label(title,x,.26,red,g.small);g.label(value,x,.52)}
      g.arrow(.27,.48,.40,.48);g.arrow(.60,.48,.72,.48)
      g.underline(.22,.87,.78,.87)
      g.label('Required return = 12.30%',.5,.83,blue,g.large)
    },
    'dividend-line': (g) => {
      const ticks=[[.10,'Year 0','$18.78'],[.63,'Year 3','$25.00'],[.91,'Year 4','First $0.50']]
      g.arrow(.045,.44,.98,.44)
      for(const [x,date,cash] of ticks){g.tick(x,.44);g.label(date,x,.56);g.label(cash,x,.26,x===.10?red:blue)}
      g.arrow(.63,.76,.12,.76,red);g.label('Discount three years',.39,.93)
    },
    'project-line': (g) => {
      const slots=[.11,.37,.62,.88]
      g.arrow(.055,.45,.97,.45)
      slots.forEach((x,i)=>{g.tick(x,.45);g.label(String(i),x,.58)})
      g.label('Initial outlay',.12,.25,red,g.small)
      g.label('Future cash flows',.62,.25)
      g.arrow(.88,.76,.13,.76,red);g.label('Discount at the hurdle',.51,.93)
    }
  }

  function render(figure){
    const canvas=figure.querySelector('canvas'), fallback=figure.querySelector('pre')
    const ctx=canvas.getContext('2d')
    if(!ctx) return
    canvas.hidden=false
    const {width:w,height:h}=canvas.getBoundingClientRect()
    if (w<=0 || h<=0){canvas.hidden=true;return}
    const dpr=Math.min(devicePixelRatio||1,2)
    canvas.width=w*dpr;canvas.height=h*dpr
    ctx.scale(dpr,dpr)
    ctx.lineJoin='round';ctx.lineCap='round'
    const pt=(x,y)=>[x*w,y*h]
    const stroke=(points,color,width=1.55)=>{
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width
      for(const [i,p] of points.entries()) (i?ctx.lineTo(...p):ctx.moveTo(...p))
      ctx.stroke()
    }
    const g={
      small:w<380?12:16,large:w<380?18:22,
      arrow(a,b,c,d,color=blue){
        const [x,y]=pt(a,b),[ex,ey]=pt(c,d)
        stroke([[x,y],[(x+ex)/2,(y+ey)/2+.56],[ex,ey]],color)
        const r=Math.atan2(ey-y,ex-x)
        stroke([[ex-7*Math.cos(r-.56),ey-7*Math.sin(r-.56)],[ex,ey],[ex-7*Math.cos(r+.56),ey-7*Math.sin(r+.56)]],color)
      },
      tick(x,y){
        const [px,py]=pt(x,y)
        stroke([[px-.3,py-5],[px+.2,py+5]],blue)
      },
      label(text,x,y,color=blue,size=(w<380?13:18),align='center'){
        ctx.font=`700 ${size}px ${pen}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle'
        const [px,py]=pt(x,y)
        const half=ctx.measureText(text).width/2
        ctx.fillText(text,align==='center'?Math.min(w-half-2,Math.max(half+2,px)):px,py)
      },
      curve(x,y,a,b,c,d,e,f){
        ctx.beginPath();ctx.strokeStyle=blue;ctx.lineWidth=2
        ctx.moveTo(...pt(x,y));ctx.bezierCurveTo(...pt(a,b),...pt(c,d),...pt(e,f));ctx.stroke()
      },
      underline(a,b,c,d){stroke([pt(a,b),pt((a+c)/2,b+.01),pt(c,d)],red,1.4)}
    }
    const renderer=renderers[figure.dataset.sketch]
    if(!renderer) return
    renderer(g)
    fallback.hidden=true
  }
  const figures=[...document.querySelectorAll('.sketch')]
  const draw=()=>figures.forEach(render)
  if(document.fonts) document.fonts.ready.then(draw)
  else draw()
  let frame
  addEventListener('resize',()=>{ cancelAnimationFrame(frame);frame=requestAnimationFrame(draw) })
  addEventListener('hashchange',setCurrent)
  addEventListener('beforeprint',draw)
  function setCurrent(){
    const hash=location.hash
    document.querySelectorAll('.contents a').forEach(link=>{
      if(link.hash===hash)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
  }
  setCurrent()
})()
