// Uygulama içi sesli/görüntülü arama sayfası (WebView veya iframe içinde çalışır).
// Görüntü ve ses WebRTC ile iki cihaz arasında doğrudan akar. Sinyal mesajları uygulama üzerinden (lib/signal.ts) taşınır.
// Sayfa ↔ uygulama: {t:"ready"}, {t:"start", mode, name, ice}, {t:"sig", d}, {t:"state", s, text}, {t:"end"}
export const CALL_PAGE = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{height:100%;background:#071b47;color:#fff;font-family:-apple-system,Roboto,"Segoe UI",sans-serif;overflow:hidden}
#rv{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;background:#071b47;display:none}
#lv{position:fixed;right:14px;top:calc(14px + env(safe-area-inset-top));width:104px;height:144px;object-fit:cover;border-radius:14px;border:2px solid rgba(255,255,255,.7);background:#0a2a66;display:none;transform:scaleX(-1);z-index:3}
#info{position:fixed;left:0;right:0;top:18%;text-align:center;z-index:2;padding:0 20px}
#av{width:112px;height:112px;border-radius:56px;background:#f4b70b;color:#071b47;font-size:42px;font-weight:900;display:flex;align-items:center;justify-content:center;margin:0 auto 18px}
#nm{font-size:24px;font-weight:800}
#st{margin-top:8px;font-size:16px;color:#c9d6f2}
#tm{margin-top:6px;font-size:15px;color:#f4b70b;font-variant-numeric:tabular-nums}
#bar{position:fixed;left:0;right:0;bottom:calc(28px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:22px;z-index:4}
.b{width:64px;height:64px;border-radius:32px;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:12px;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.b svg{width:26px;height:26px;fill:#fff}
.b.off{background:#fff}.b.off svg{fill:#071b47}
#end{background:#e5383b}
#snd{position:fixed;left:50%;top:calc(24px + env(safe-area-inset-top));transform:translateX(-50%);background:#f4b70b;color:#071b47;border:0;border-radius:20px;padding:10px 18px;font-weight:800;display:none;z-index:5}
body.vid #info{top:auto;bottom:130px}
body.vid #av{display:none}
body.vid.live #nm,body.vid.live #st{text-shadow:0 1px 4px rgba(0,0,0,.6)}
</style></head><body>
<video id="rv" autoplay playsinline></video>
<audio id="ra" autoplay></audio>
<video id="lv" autoplay playsinline muted></video>
<div id="info"><div id="av"></div><div id="nm"></div><div id="st">Hazırlanıyor…</div><div id="tm"></div></div>
<button id="snd">Sesi açmak için dokunun</button>
<div id="bar">
 <button class="b" id="mic" aria-label="Mikrofon"><svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg></button>
 <button class="b" id="cam" aria-label="Kamera" style="display:none"><svg viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/></svg></button>
 <button class="b" id="end" aria-label="Görüşmeyi bitir"><svg viewBox="0 0 24 24"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85a1 1 0 0 1-1.41 0L.29 13.08a1 1 0 0 1 0-1.41C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67a1 1 0 0 1 0 1.41l-2.48 2.49a1 1 0 0 1-1.41 0 11.3 11.3 0 0 0-2.67-1.85 1 1 0 0 1-.56-.9v-3.1A15 15 0 0 0 12 9z"/></svg></button>
</div>
<script>
(function(){
var $=function(i){return document.getElementById(i)};
var me=Math.random().toString(36).slice(2)+Date.now().toString(36), peer=null, pc=null, local=null, cfg=null, pend=[], helloT=null, clock=null, t0=0, done=false, live=false;
function out(m){var s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent!==window)window.parent.postMessage({__arama:s},"*");}
function state(s,text){$("st").textContent=text;out({t:"state",s:s,text:text});}
function send(d){d.from=me;out({t:"sig",d:d});}
function tick(){var x=Math.floor((Date.now()-t0)/1000);$("tm").textContent=String(Math.floor(x/60)).padStart(2,"0")+":"+String(x%60).padStart(2,"0");}
function play(el){var p=el.play&&el.play();if(p&&p.catch)p.catch(function(){$("snd").style.display="block";});}
$("snd").onclick=function(){$("snd").style.display="none";play($("rv"));play($("ra"));};
async function start(c){
  cfg=c;$("nm").textContent=c.name||"Görüşme";$("av").textContent=(c.name||"?").trim().charAt(0).toUpperCase();
  if(c.mode==="video"){document.body.classList.add("vid");$("cam").style.display="flex";}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){state("hata","Bu cihaz uygulama içi aramayı desteklemiyor.");return;}
  try{local=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:c.mode==="video"?{facingMode:"user",width:{ideal:640},height:{ideal:480}}:false});}
  catch(e){state("hata",c.mode==="video"?"Kamera ve mikrofon izni verilmedi. Telefon ayarlarından izin verip tekrar deneyin.":"Mikrofon izni verilmedi. Telefon ayarlarından izin verip tekrar deneyin.");return;}
  if(c.mode==="video"){$("lv").srcObject=local;$("lv").style.display="block";}
  state("bekleniyor",c.caller?"Aranıyor… karşı tarafın katılması bekleniyor":"Bağlanılıyor…");
  send({k:"hello"});helloT=setInterval(function(){if(!live)send({k:"hello",to:peer||undefined});},2000);
  setTimeout(function(){if(!live&&!done)state("bekleniyor","Henüz katılan olmadı. Beklemeye devam edebilir veya kapatabilirsiniz.");},60000);
}
function makePc(){
  pc=new RTCPeerConnection({iceServers:cfg.ice||[]});
  local.getTracks().forEach(function(t){pc.addTrack(t,local);});
  pc.onicecandidate=function(e){if(e.candidate)send({k:"ice",to:peer,c:e.candidate.toJSON()});};
  pc.ontrack=function(e){var s=e.streams[0];if(cfg.mode==="video"){$("rv").srcObject=s;$("rv").style.display="block";play($("rv"));}else{$("ra").srcObject=s;play($("ra"));}};
  pc.onconnectionstatechange=function(){var s=pc.connectionState;
    if(s==="connected"){if(!live){live=true;document.body.classList.add("live");t0=Date.now();clock=setInterval(tick,1000);tick();}state("bagli",cfg.mode==="video"?"":"Görüşme sürüyor");}
    else if(s==="disconnected")state("baglaniyor","Bağlantı zayıf, yeniden bağlanılıyor…");
    else if(s==="failed")state("hata","Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar arayın.");};
}
async function flush(){while(pend.length){try{await pc.addIceCandidate(pend.shift());}catch(e){}}}
async function onSig(d){
  if(!d||d.from===me||done||!local)return;
  if(d.to&&d.to!==me)return;
  if(peer&&d.from!==peer&&d.k!=="hello")return;
  try{
  if(d.k==="hello"){if(peer&&peer!==d.from)return;var isNew=!peer;peer=d.from;if(!live)state("baglaniyor","Bağlanılıyor…");if(isNew)send({k:"hello",to:peer});
    if(!pc&&me<peer){makePc();await pc.setLocalDescription(await pc.createOffer());send({k:"offer",to:peer,sdp:pc.localDescription.toJSON?pc.localDescription.toJSON():pc.localDescription});}}
  else if(d.k==="offer"){peer=d.from;if(!pc)makePc();await pc.setRemoteDescription(d.sdp);await pc.setLocalDescription(await pc.createAnswer());send({k:"answer",to:peer,sdp:pc.localDescription.toJSON?pc.localDescription.toJSON():pc.localDescription});flush();}
  else if(d.k==="answer"){if(pc&&!pc.remoteDescription){await pc.setRemoteDescription(d.sdp);flush();}}
  else if(d.k==="ice"){if(pc&&pc.remoteDescription){try{await pc.addIceCandidate(d.c);}catch(e){}}else pend.push(d.c);}
  else if(d.k==="bye"){finish("Karşı taraf görüşmeyi bitirdi");}
  }catch(e){state("hata","Bağlantı hatası: "+(e&&e.message||e));}
}
function finish(text){if(done)return;done=true;clearInterval(helloT);clearInterval(clock);
  if(local)local.getTracks().forEach(function(t){t.stop();});if(pc)try{pc.close();}catch(e){}
  $("rv").style.display="none";$("lv").style.display="none";document.body.classList.remove("vid");state("bitti",text);out({t:"end",text:text});}
$("end").onclick=function(){if(!done){send({k:"bye",to:peer||undefined});finish("Görüşme bitti");}else out({t:"end"});};
$("mic").onclick=function(){if(!local)return;var a=local.getAudioTracks()[0];if(!a)return;a.enabled=!a.enabled;$("mic").classList.toggle("off",!a.enabled);};
$("cam").onclick=function(){if(!local)return;var v=local.getVideoTracks()[0];if(!v)return;v.enabled=!v.enabled;$("cam").classList.toggle("off",!v.enabled);$("lv").style.visibility=v.enabled?"visible":"hidden";};
function inbound(m){if(typeof m==="string")m=JSON.parse(m);if(m.t==="start")start(m);else if(m.t==="sig")onSig(m.d);else if(m.t==="hangup")$("end").onclick();}
window.__in=inbound;
window.addEventListener("message",function(e){if(e.data&&e.data.__arama_in)inbound(e.data.__arama_in);});
window.addEventListener("pagehide",function(){if(!done)send({k:"bye",to:peer||undefined});});
out({t:"ready"});
})();
</script></body></html>`;
