/* TEST DRIVER (only loaded with ?drive=1): plays the existing haunted-room-playtest with real KeyboardEvents on the page,
 * exactly the key presses a player would make, and reports progress to the parent with postMessage. Not used in normal play. */
(function(){
'use strict';
if(!/[?&]drive=1/.test(location.search)) return;
var H=window.__haunted,S=function(){return H.S;},sleep=function(ms){return new Promise(function(r){setTimeout(r,ms);});};
function log(m){ try{ parent.postMessage({type:'drive-log',msg:m},'*'); }catch(e){} }
function key(code,down){ window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:code,key:code,bubbles:true,cancelable:true})); }
async function tap(code,ms){ key(code,true); await sleep(ms||70); key(code,false); }
async function until(fn,ms,label){ var t0=Date.now(); while(Date.now()-t0<(ms||8000)){ if(fn()) return true; await sleep(30); } log('TIMEOUT '+label); return false; }
async function walk(tx,ty,tol,ms){
  tol=tol||10; var t0=Date.now();
  while(Date.now()-t0<(ms||14000)){ var p=S().p,dx=tx-p.x,dy=ty-p.y; if(Math.abs(dx)<tol&&Math.abs(dy)<tol) break;
    key('ArrowRight',dx>tol); key('ArrowLeft',dx<-tol); key('ArrowDown',dy>tol); key('ArrowUp',dy<-tol); await sleep(12); }
  ['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].forEach(function(k){ key(k,false); });
}
async function type(text){ var inp=document.getElementById('cmd'); inp.value=text; inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true})); await sleep(120); }
function lastLog(){ var l=S().log; return l.slice(-4).join(' / '); }
async function run(){
  await until(function(){ return S().mode==='room'; },5000,'room'); log('backstage: room, exit locked='+!S().stopped);
  await walk(230,400,12); await tap('KeyE'); await until(function(){ return S().mode==='terminal'; },3000,'terminal'); log('terminal open');
  await type('open the door'); log('asked for the door -> '+lastLog());
  await type('stop the show'); log('stop too early -> '+lastLog()+' stopped='+S().stopped);
  await tap('Escape'); await until(function(){ return S().mode==='room'; },3000,'room again');
  await walk(700,392,10); await tap('KeyE'); await until(function(){ return S().mode==='stage'; },3000,'stage'); log('puppet stage open, puppet at '+Math.round(S().pup.x)+','+Math.round(S().pup.y));
  key('ArrowLeft',true); await until(function(){ return S().pup.x<=655; },9000,'puppet left'); key('ArrowLeft',false);
  key('ArrowDown',true); await until(function(){ return S().puppetOK||S().pup.y>=585; },6000,'puppet down'); key('ArrowDown',false);
  log('puppet on its mark='+S().puppetOK);
  await tap('Escape'); await until(function(){ return S().mode==='room'; },3000,'room 3');
  await walk(230,400,12); await tap('KeyE'); await until(function(){ return S().mode==='terminal'; },3000,'terminal 2');
  await type('stop the show'); log('stop show -> '+lastLog()+' stopped='+S().stopped);
  await until(function(){ return S().mode==='room'&&S().stopped; },9000,'curtain done'); log('curtain down, exit unlocked');
  await walk(1195,520,12,20000); key('ArrowRight',true); await until(function(){ return S().mode==='done'; },6000,'exit'); key('ArrowRight',false); log('through the exit: mode='+S().mode);
}
run();
})();
