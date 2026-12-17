let context,master,mix,wood,noiseBuffer,volume=.9

export function setVolume(value){
 volume=Math.max(0,Math.min(1,value))
 if(master)master.gain.setTargetAtTime(volume,context.currentTime,.008)
}
function gain(output,value){
 const node=context.createGain()
 node.gain.value=value
 node.connect(output)
 return node
}
function saturate(output,drive){
 const node=context.createWaveShaper()
 node.curve=Float32Array.from({length:2049},(_,i)=>.98*Math.tanh(drive*(i/1024-1)))
 node.oversample='2x'
 node.connect(output)
 return node
}
function setup(){
 master=gain(context.destination,volume)
 const compressor=context.createDynamicsCompressor()
 compressor.threshold.value=-12
 compressor.knee.value=8
 compressor.ratio.value=5
 compressor.attack.value=.002
 compressor.release.value=.16
 // Leave headroom for simultaneous check and capture transients.
 compressor.connect(saturate(master,1.35))
 mix=gain(compressor,.85)
 wood=saturate(mix,2.4)

 // Reuse one noise bed and one short stereo room for the entire session.
 const rate=context.sampleRate
 noiseBuffer=context.createBuffer(1,rate,rate)
 const data=noiseBuffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const room=context.createConvolver(),impulse=context.createBuffer(2,Math.floor(rate*.47),rate)
 for(let ch=0;ch<2;ch++){
  const samples=impulse.getChannelData(ch)
  for(let i=Math.floor(.012*rate);i<samples.length;i++){
   samples[i]=(Math.random()*2-1)*(1-i/samples.length)**4
  }
 }
 room.buffer=impulse
 wood.connect(room)
 room.connect(gain(mix,.28))
}
export function unlock(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 try{
  context??=new Audio({latencyHint:'interactive'})
  if(context.state!=='running')context.resume().catch(()=>{})
  if(!master)setup()
 }catch{
  // A browser can deny audio. Retry on the next gesture.
  context=master=null
 }
}

function vary(amount){return 1+amount*(2*Math.random()-1)}

// Schedule every layer on the audio clock, including the delayed signature.
export function sound(type,piece=0,power=1,check=false,mate=false){
 if(!master||!volume)return
 const now=context.currentTime,pitch=vary(.045),level=vary(.06)
 function envelope(source,bus,delay,duration,peak,attack){
  const t=now+delay,node=gain(bus,0),g=node.gain
  source.connect(node)
  g.setValueAtTime(0,t)
  g.linearRampToValueAtTime(peak*level,t+attack)
  g.exponentialRampToValueAtTime(peak*.001,t+duration)
  return t
 }
 function tone(bus,delay,hz,end,duration,peak,wave='sine',attack=.002){
  const o=context.createOscillator()
  o.type=wave
  const t=envelope(o,bus,delay,duration,peak,attack)
  o.frequency.setValueAtTime(hz*pitch,t)
  o.frequency.exponentialRampToValueAtTime(end*pitch,t+Math.min(duration*.65,.28))
  o.start(t);o.stop(t+duration)
 }
 function noise(bus,delay,hz,end,q,duration,peak,attack=.001){
  const s=context.createBufferSource(),filter=context.createBiquadFilter()
  s.buffer=noiseBuffer
  filter.type='bandpass';filter.Q.value=q
  const t=envelope(filter,bus,delay,duration,peak,attack)
  filter.frequency.setValueAtTime(hz*pitch,t)
  filter.frequency.exponentialRampToValueAtTime(end*pitch,t+duration)
  s.connect(filter);s.start(t,Math.random()*(1-duration));s.stop(t+duration)
 }
 function signature(kind,k){
  const t=.105
  switch(kind){
   case 4: // Xe – rolling thunder
    for(let i=0;i<3;i++){
     noise(wood,t+i*.115,290-i*55,62,.55,.68,k*2.6,.022)
     tone(mix,t+i*.115,85-i*9,38,.46,k*.36,'triangle',.015)
    }
    break
   case 6: // Mã – sweeping wind
    noise(wood,t,2450,170,.85,.44,k*1.45,.093)
    break
   case 5: // Pháo – blast and rumble
    noise(wood,t,3700,90,.45,.55,k*1.85)
    tone(wood,t,155,32,.52,k*.72,'triangle')
    break
   case 7: // Tốt – inharmonic metal strike
    for(const f of [790,1260,2080,3130])tone(mix,t,f,f*.994,.44,k*135/f)
    break
   case 1: // Tướng – beating, detuned growl
    for(const f of [71,76,114])tone(wood,t,f,39,.81,k*.27,'sawtooth',.07)
    noise(wood,t,840,160,1.6,.76,k*1.55,.085)
    break
   default: // Sĩ, Tượng – scattering crystal
    for(let i=0;i<8;i++){
     const f=(1170+320*i)*vary(.08)
     tone(mix,t+i*.023,f,f*1.015,.39,k*.095)
    }
  }
 }
 function drum(t,k){
  noise(mix,t,820,320,1,.13,k*.83)
  tone(mix,t,166,58,.52,k*.89)
  tone(mix,t,248,158,.34,k*.34,'triangle')
 }
 function gong(t,k){
  noise(wood,t,1350,390,1,.23,k*.94)
  for(const [i,f] of [174,177,268,403,593,942,1437].entries()){
   const hz=f*(mate?.73:1)
   tone(mix,t,hz*1.03,hz,(mate?3:1.7)-i*.14,k*.37/(1+i*.46),'sine',.024)
  }
 }
 if(type==='tap')return tone(mix,0,650,485,.075,.095)
 if(type==='chat'){
  tone(mix,0,740,740,.17,.055)
  return tone(mix,.065,988,988,.22,.045)
 }
 const capture=type==='capture',k=.7+.3*power
 // Contact tick, resonant hardwood face and the hollow board underneath.
 const bus=capture?wood:mix,hit=capture?k:.67
 noise(bus,0,2250,1550,1.6,.055,hit*1.65)
 tone(bus,0,610,495,.082,hit*.31)
 tone(bus,.003,123,64,.19,hit*.78)
 if(capture){
  noise(wood,0,3900,960,.78,.094,k*1.62)
  noise(wood,.017,1260,580,1.2,.13,k*1.3)
  tone(mix,0,60,35,.42,k*1.18)
  tone(wood,.006,190,77,.32,k*.61,'triangle')
  signature(Math.abs(piece),k)
 }
 if(mate){
  for(let i=0;i<7;i++)drum(.04+i*.074,.43+i*.09)
  drum(.59,1.23);gong(.59,1.55)
 }else if(check){
  drum(.044,1);gong(.17,1)
 }
}

export function vibrate(capture,power,check,mate){
 const pulse=ms=>Math.round(ms*(.75+.5*power))
 const pattern=mate?[80,40,80,40,160,60,220]:check?[60,40,60]:
  capture?[pulse(40),30,pulse(80)]:15
 try{window.navigator?.vibrate?.(pattern)}catch{}
}
