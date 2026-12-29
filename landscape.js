// A procedural parallax study. No model output is used here.
(() => {
  const canvas=document.querySelector('#scene');
  const ctx=canvas.getContext('2d');
  const angle=document.querySelector('#angle'), time=document.querySelector('#moment');
  const {sin,cos,exp,PI}=Math;
  let seed=7712;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const envelope=(x,c,w)=>exp(-(((x-c)/w)**2));
  const ridges=[];
  for(let i=0;i<7;i++){
    const line=new Path2D();
    const points=[];
    const base=377+34*i;
    const left=i%2===0;
    const peak=left ? 390-i*72 : 846+i*72;
    for(let x=-400;x<=1600;x+=2){
      let high=(140+20*i)*envelope(x,peak,230+i*22)+150*envelope(x,peak+(left?-240:240),380);
      high+=70*envelope(x,peak+(left?130:-130),57);
      const y=base-high*(.74+.095*sin(x*.029+i*11)+.08*cos(x*.014+i)+.035*sin(x*.071)+.021*sin(x*.18+i)+.045*rand());
      line.lineTo(x,y);
      for(let j=0;j<5;j++)points.push([x+rand()*6,y+rand()**3*(base-y),rand()*2.4+.4]);
    }
    line.lineTo(1600,base);line.lineTo(-400,base);line.closePath();
    ridges.push({line,points,base});
  }
  const colors=['#8a8883','#687782','#526773','#365362','#253f50','#193342','#102532'];
  const ripples=Array.from({length:5200},()=>[rand(),rand(),rand(),rand()]);
  const stars=Array.from({length:550},()=>[rand()*1200,rand()*340,rand()*1.7]);
  function paint(){
    const t=Number(time.value)/100,a=Number(angle.value)/100;
    const sx=580+170*t, sy=98+340*t*t;
    const sky=ctx.createLinearGradient(0,0,0,700);
    sky.addColorStop(0,'#102636');sky.addColorStop(.22,'#587584');sky.addColorStop(.51,'#fbbe8a');sky.addColorStop(.54,'#ffcf9c');sky.addColorStop(.81,'#244557');sky.addColorStop(1,'#0b1720');
    ctx.fillStyle=sky;ctx.fillRect(0,0,1200,700);
    const halo=ctx.createRadialGradient(sx,sy,10,sx,sy,460);
    halo.addColorStop(0,'#ffdaa6');halo.addColorStop(.38,'#ffbc7777');halo.addColorStop(1,'#ff996600');
    ctx.fillStyle=halo;ctx.fillRect(0,0,1200,700);
    ctx.fillStyle='#fff4cd';ctx.beginPath();ctx.arc(sx,sy,60,0,2*PI);ctx.fill();
    ctx.fillStyle='#fff7d695';
    for(const [x,y,r] of stars)ctx.fillRect(x,y,r,r);
    for(const [u,v,w,j] of ripples){
      const x=u*1200,y=368+v*330;
      const shining=Math.abs(x-sx+sin(y*.11-t*8)*12)<(35+v*150)*j;
      ctx.fillStyle=shining?'#ffe8bb99':'#a9cbd739';
      ctx.fillRect(x+8*cos(v*44+t*12),y,(3+w*22)*(.3+v),1+j*1.6);
    }
    ridges.forEach(({line,points,base},i)=>{
      ctx.save();
      ctx.translate(a*(6+i*i*5.4),0);
      ctx.fillStyle=colors[i];ctx.fill(line);
      ctx.fillStyle=i<3?'#ffe1b544':'#add9ec50';
      for(const [x,y,r] of points)if(y<base-2)ctx.fillRect(x,y,r,r);
      ctx.restore();
    });
    // A sail sits in front of the distant ridges and behind the foreground.
    ctx.save();ctx.translate(479+215*t+175*a,525+22*t);
    ctx.fillStyle='#1c2830';ctx.fill(new Path2D('M-51 0L47 -2L31 10H-32Z M-4 0V-110H-1V0Z'));
    ctx.fillStyle='#fff1cb';ctx.fill(new Path2D('M-8 -104 Q-18 -54 -44 -10 L-8 -6Z'));
    ctx.fillStyle='#c65136';ctx.fill(new Path2D('M2 -96 Q50 -54 36 -10 L2 -7Z'));
    for(let i=0;i<33;i++){
      ctx.fillStyle=i%2?'#fac08d88':'#16243266';
      ctx.fillRect(7*sin(i+8*t)-23,16+i*2.5,48-i,1.6);
    }
    ctx.restore();
    ctx.fillStyle='rgba(4,16,44,'+(t**4*.72)+')';ctx.fillRect(0,0,1200,700);
    for (let side of [-1,1]) {
      ctx.save();ctx.translate(side===-1?0:1200,0);ctx.scale(-side,1);
      const shore=new Path2D('M-400 240 Q-80 395 50 495 T465 710H-400 Z');
      ctx.translate(-side*305*a,-side*36);ctx.fillStyle='#0b1720';ctx.fill(shore);ctx.restore();
    }
  }
  let start=null,request;
  function update(){
    cancelAnimationFrame(request);request=requestAnimationFrame(paint);
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=[e.clientX,+angle.value]};
  canvas.onpointermove=e=>{
    if(!start || !canvas.hasPointerCapture(e.pointerId))return;
    angle.value=start[1]+(e.clientX-start[0])*220/canvas.clientWidth;update();
  };
  canvas.onlostpointercapture=()=>{start=null};
  angle.oninput=time.oninput=update;
  document.querySelector('#resetScene').onclick=()=>{angle.value=0;time.value=45;update()};
  paint();
})();
