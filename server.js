const express=require('express'),fs=require('fs'),path=require('path'),pino=require('pino'),sharp=require('sharp');
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,fetchLatestBaileysVersion,Browsers,downloadMediaMessage}=require('@whiskeysockets/baileys');
const app=express(),PORT=process.env.PORT||3000,OWNER='256731937679',BOT_LINK='https://handx-bot.onrender.com';
const sessions=new Map(),msgStore=new Map(),settings=new Map(),spam=new Map(),approved=new Set(),antiLink=new Set(),welcomeOn=new Set(),welcomeMsg=new Map(),goodbyeMsg=new Map();
const startTime=Date.now(),BAD=['fuck','shit','bitch','stupid','idiot'];
function S(n){if(!settings.has(n))settings.set(n,{mode:'public',autotyping:false,autorecording:false,autoreact:false,stickerreact:false,autostatusview:false,autostatusreact:false,anticall:false,videocall:false,voicecall:false,antidelete:true,pmpermit:false,chatbot:false,antibot:false,antigroupmention:false,antibadword:false,antispam:false,name:'HANDX BOT',img:'https://files.catbox.moe/4t5m5e.png'});return settings.get(n);}
const runtime=()=>{let s=Math.floor((Date.now()-startTime)/1000);return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m ${s%60}s`;};
const clean=j=>(j||'').split('@')[0].split(':')[0],onoff=v=>v?'✅':'❌';
function findStr(o,test){if(!o)return null;if(typeof o==='string')return test(o)?o:null;if(Array.isArray(o)){for(let x of o){let r=findStr(x,test);if(r)return r;}}if(typeof o==='object'){for(let k in o){let r=findStr(o[k],test);if(r)return r;}}return null;}

app.get('/',(req,res)=>res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>HANDX BOT V1</title>
<style>*{box-sizing:border-box;font-family:Arial}body{margin:0;background:#050505;color:#fff;padding-bottom:85px}.top{display:flex;justify-content:space-between;padding:18px;font-weight:bold}.logo{font-size:22px}.logo span{color:#ff1744}.hero{text-align:center;padding:25px 15px}.hero h1{font-size:34px;background:linear-gradient(90deg,#ff1744,#9c27b0);-webkit-background-clip:text;color:transparent}.stats{display:flex;gap:10px;padding:0 15px}.box{flex:1;background:#111;border:1px solid #333;border-radius:15px;padding:15px;text-align:center}.box b{font-size:24px;color:#ff4081}.card{margin:20px 15px;background:#0d0d0d;border:1px solid #333;border-radius:20px;padding:20px}input{width:100%;padding:15px;border-radius:12px;border:1px solid #444;background:#000;color:#fff;font-size:16px}button{width:100%;padding:16px;margin-top:15px;border:0;border-radius:14px;background:linear-gradient(90deg,#ff1744,#9c27b0);color:#fff;font-size:17px;font-weight:bold}.tabs{display:flex;gap:10px}.tabs button{background:#1a1a1a}.tabs .on{background:linear-gradient(90deg,#ff1744,#9c27b0)}#code{text-align:center;font-size:34px;letter-spacing:4px;margin-top:18px;color:#00e676;font-weight:bold}#copyBtn{display:none;background:#fff;color:#000}.float{position:fixed;right:15px;bottom:100px;display:flex;flex-direction:column;gap:12px}.float a{width:55px;height:55px;border-radius:50%;background:linear-gradient(135deg,#ff1744,#9c27b0);display:flex;align-items:center;justify-content:center;font-size:25px;text-decoration:none}.nav{position:fixed;bottom:0;left:0;right:0;background:#0a0a0a;border-top:1px solid #333;display:flex;justify-content:space-around;padding:12px 0;font-size:12px;text-align:center}.nav a{color:#fff;text-decoration:none}.steps{line-height:1.7;color:#ddd}</style></head>
<body><div class="top"><div class="logo">HANDX <span>BOT V1</span></div><div>☰</div></div>
<div class="hero"><h1>Deploy HANDX BOT V1 Free</h1><p>Fast, free and easy WhatsApp bot pairing</p></div>
<div class="stats"><div class="box"><b>${sessions.size}</b><br>Bots Paired</div><div class="box"><b>1</b><br>Servers</div><div class="box"><b>50</b><br>Available Slots</div></div>
<div class="card" id="deploy"><h2>🚀 Deploy Your Bot</h2>
<div class="tabs"><button class="on">Pair Code</button><button onclick="alert('QR coming soon')">QR Code</button></div>
<p>Enter WhatsApp number with country code</p>
<input id="num" type="tel" placeholder="2567XXXXXXXX">
<button onclick="pair()">Generate Pairing Code</button>
<p id="msg" style="text-align:center"></p><div id="code"></div>
<button id="copyBtn" onclick="copyCode()">📋 COPY CODE</button>
<p class="steps"><b>📌 How to link:</b><br>1. Enter number<br>2. Copy code<br>3. WhatsApp → Linked devices<br>4. Link with phone number<br>5. Paste code, then send .menu ✅</p>
<p style="text-align:center">⚠️ Never share your pairing code<br>© HANDX TECH 🇺🇬</p></div>
<div class="float"><a href="https://wa.me/${OWNER}">🎧</a><a href="https://chat.whatsapp.com/JeyFh34CWCbIha4YqF49dV">📢</a><a href="#deploy">➕</a></div>
<div class="nav"><a href="#">🏠<br>Home</a><a href="#deploy">🤖<br>Deploy Bots</a><a href="#">⚙️<br>Bot Settings</a><a href="https://chat.whatsapp.com/JeyFh34CWCbIha4YqF49dV">👥<br>Community</a><a href="#">•••<br>More</a></div>
<script>let myCode='';async function pair(){let n=document.getElementById('num').value.replace(/\\D/g,'');if(n.length<10)return msg.innerText='❌ Enter correct number';msg.innerText='⏳ Generating...';code.innerText='';copyBtn.style.display='none';let d=await(await fetch('/pair?number='+n)).json();if(d.code){myCode=d.code;code.innerText=d.code;copyBtn.style.display='block';msg.innerText='✅ Copy quickly, code expires soon';}else msg.innerText='❌ '+(d.error||'Failed');}
async function copyCode(){try{await navigator.clipboard.writeText(myCode);copyBtn.innerText='✅ COPIED!';}catch{prompt('Copy code:',myCode);}}</script>
</body></html>`));

app.get('/pair',async(req,res)=>{let n=(req.query.number||'').replace(/\D/g,'');if(n.length<10)return res.json({error:'Enter correct number'});try{res.json({code:await startBot(n,true)});}catch{res.json({error:'Failed, try again'});}});

async function aiAsk(q){
 let t=(q||'').toLowerCase().trim();
 if(/^(hi|hello|hey|hlo|yo)\b/.test(t))return 'Hello 👋 How are you?';
 if(/good ?(night|nite)|gd ?(night|nite)|gud ?nite/.test(t))return 'Good night 🌙 Sleep well!';
 if(/good ?morning|gud ?morning/.test(t))return 'Good morning ☀️ How are you today?';
 if(/good ?evening/.test(t))return 'Good evening 🌆 How was your day?';
 if(/how are you|how r u|oli otya|how far/.test(t))return 'I am fine 😊 How about you?';
 if(/thank|thx|webale/.test(t))return 'You are welcome 😊';
 if(/^(bye|goodbye|see you)/.test(t))return 'Bye 👋 Take care!';
 if(/who are you|your name/.test(t))return 'I am HANDX BOT 🤖 created by HANDX TECH.';
 if(/i love you/.test(t))return 'Aww ❤️ Thank you!';
 if(/^(ok|okay|k|fine|alright)$/.test(t))return 'Okay 😊';
 if(/^(yes|yeah|yep)$/.test(t))return 'Great 👍';
 if(/^(no|nope)$/.test(t))return 'Okay, no problem 😊';
 const urls=[
  'https://api.siputzx.my.id/api/ai/gpt3?prompt='+encodeURIComponent(q)+'&content='+encodeURIComponent('You are HANDX BOT, friendly WhatsApp assistant. Answer short.'),
  'https://api.ryzendesu.vip/api/ai/chatgpt?text='+encodeURIComponent(q),
  'https://api.agatz.xyz/api/gptlogic?message='+encodeURIComponent(q)
 ];
 for(let url of urls){
  try{
   let r=await fetch(url,{signal:AbortSignal.timeout(15000)}),d=await r.json();
   let ans=d.data?.response||d.data||d.result?.response||d.result||d.response||d.answer||d.message;
   if(typeof ans==='string'&&ans.length>1&&!/error|failed/i.test(ans))return ans;
  }catch{}
 }
 return '😊 I hear you. Tell me more.';
}

async function startBot(number,wantCode=false){
 if(sessions.has(number)&&!wantCode)return;
 const dir=path.join(__dirname,'sessions',number);fs.mkdirSync(dir,{recursive:true});
 const {state,saveCreds}=await useMultiFileAuthState(dir),{version}=await fetchLatestBaileysVersion();
 const sock=makeWASocket({version,auth:state,logger:pino({level:'silent'}),browser:Browsers.ubuntu('Chrome')});
 sessions.set(number,sock);sock.ev.on('creds.update',saveCreds);
 let code=null;if(wantCode&&!sock.authState.creds.registered){await new Promise(r=>setTimeout(r,3000));code=await sock.requestPairingCode(number);}
 sock.ev.on('call',async cs=>{let s=S(number);for(let c of cs)if(c.status==='offer'&&(s.anticall||s.voicecall||s.videocall))try{await sock.rejectCall(c.id,c.from);}catch{}});
 sock.ev.on('connection.update',async u=>{
  if(u.connection==='open')try{await sock.sendMessage(number+'@s.whatsapp.net',{text:`🎉 *Thank you for choosing HANDX BOT!*\n✅ Connected\nType *.menu*`});let o=sessions.get(OWNER);if(o&&number!==OWNER)await o.sendMessage(OWNER+'@s.whatsapp.net',{text:`🔔 *NEW USER*\nwa.me/${number}`});}catch{}
  if(u.connection==='close'){sessions.delete(number);if(u.lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)setTimeout(()=>startBot(number),5000);else fs.rmSync(dir,{recursive:true,force:true});}
 });
 sock.ev.on('group-participants.update',async ev=>{if(!welcomeOn.has(number+ev.id))return;for(let p of ev.participants){let id=typeof p==='string'?p:p.id;
  if(ev.action==='add'){let msg=welcomeMsg.get(number+ev.id)||'💫💫Welcome !!🤝👏\nThanks for joining us @user\nFeel at home and ENJOY';await sock.sendMessage(ev.id,{text:msg.replace(/@user/g,'@'+clean(id)),mentions:[id]});}
  if(ev.action==='remove'){let msg=goodbyeMsg.get(number+ev.id)||'👋 Goodbye @user';await sock.sendMessage(ev.id,{text:msg.replace(/@user/g,'@'+clean(id)),mentions:[id]});}
 }});
 sock.ev.on('messages.upsert',async({messages})=>{
  const m=messages[0];if(!m.message)return;const s=S(number),from=m.key.remoteJid,isGroup=from.endsWith('@g.us');
  if(from==='status@broadcast'){if(s.autostatusview)try{await sock.readMessages([m.key]);}catch{}if(s.autostatusreact)try{await sock.sendMessage('status@broadcast',{react:{text:'❤️',key:m.key}},{statusJidList:[m.key.participant]});}catch{}return;}
  msgStore.set(m.key.id,m);
  let senderJid=m.key.participantAlt||m.key.remoteJidAlt||m.key.participant||from;
  if(senderJid.endsWith('@lid')||m.key.fromMe)senderJid=(m.key.fromMe?number:clean(senderJid))+'@s.whatsapp.net';
  const sender=clean(senderJid),body=m.message.conversation||m.message.extendedTextMessage?.text||m.message.imageMessage?.caption||'';
  const reply=(t,e={})=>sock.sendMessage(from,{text:t,...e},{quoted:m});
  if(s.autoreact&&!m.key.fromMe)try{await sock.sendMessage(from,{react:{text:'❤️',key:m.key}});}catch{}
  if(s.stickerreact&&!m.key.fromMe)try{await sock.sendMessage(from,{react:{text:'⭐',key:m.key}});}catch{}
  if(isGroup&&!m.key.fromMe){const del=async w=>{try{await sock.sendMessage(from,{delete:m.key});await sock.sendMessage(from,{text:`🚫 @${sender} ${w}`,mentions:[senderJid]});}catch{}};
   if(antiLink.has(number+from)&&/(https?:\/\/|chat\.whatsapp\.com)/i.test(body))return del('no links!');
   if(s.antibadword&&BAD.some(w=>body.toLowerCase().includes(w)))return del('no bad words!');
   if(s.antigroupmention&&/@all|@everyone/i.test(body))return del('no group mention!');
   if(s.antibot&&/^(BAE5|3EB0)/.test(m.key.id))return del('no bots!');
   if(s.antispam){let now=Date.now(),a=(spam.get(sender)||[]).filter(t=>now-t<10000);a.push(now);spam.set(sender,a);if(a.length>5)return del('stop spam!');}}
  if(!body.startsWith('.')){if(!isGroup&&!m.key.fromMe&&body){if(s.pmpermit&&!approved.has(number+sender))return reply('🔒 PM permit required');if(s.chatbot)return reply('🤖 '+await aiAsk(body));}return;}
  if(s.mode==='private'&&!m.key.fromMe&&sender!==OWNER)return;
  if(s.autotyping)try{await sock.sendPresenceUpdate('composing',from);}catch{}
  if(s.autorecording)try{await sock.sendPresenceUpdate('recording',from);}catch{}
  const [c0,...args]=body.slice(1).trim().split(/\s+/),cmd=c0.toLowerCase(),text=args.join(' ');
  const ctx=m.message.extendedTextMessage?.contextInfo,target=ctx?.mentionedJid?.[0]||ctx?.participantAlt||ctx?.participant;
  const tog=['autotyping','autorecording','autoreact','stickerreact','autostatusview','autostatusreact','anticall','videocall','voicecall','antidelete','pmpermit','chatbot','antibot','antigroupmention','antibadword','antispam'];
  if(tog.includes(cmd)){s[cmd]=text==='on';return reply(`${onoff(s[cmd])} *${cmd}* ${s[cmd]?'ON':'OFF'}`);}
  if(cmd==='mode'){s.mode=text==='private'?'private':'public';return reply('🎚️ Mode: *'+s.mode+'*');}
  if(cmd==='setname'){s.name=text||'HANDX BOT';return reply('🏷️ '+s.name);}
  if(cmd==='setmenuimg'){s.img=text;return reply('🖼️ Updated');}
  if(cmd==='setwelcome'&&isGroup){welcomeMsg.set(number+from,text.split('|').join('\n'));welcomeOn.add(number+from);return reply('👋 Welcome message saved + ON');}
  if(cmd==='setgoodbye'&&isGroup){goodbyeMsg.set(number+from,text.split('|').join('\n'));return reply('👋 Goodbye message saved');}
  if(cmd==='approve'&&target){approved.add(number+clean(target));return reply('✅ Approved');}
  try{
   if(cmd==='settings')return reply(`╭━━『 ⚙️ *SETTINGS* 』━━⬣\n┃ 🤖 *${s.name}*\n┃ 📱 *+${number}*\n┃ 🎚️ Mode: *${s.mode}*\n╰━━━━━━━━━━━━⬣\n${tog.map(k=>`┃ ${onoff(s[k])} *${k}*`).join('\n')}\n┃ ${onoff(antiLink.has(number+from))} *antilink*\n💡 *.autotyping on*`);
   if(cmd==='ping')return reply('🏓 *PONG!* ⏱ '+runtime());
   if(cmd==='alive')return reply('✅ *ALIVE* ⏱ '+runtime());
   if(cmd==='owner')return reply(`👑 wa.me/${OWNER}\n🤖 ${BOT_LINK}`);
   if(cmd==='pair')return reply('🤖 '+BOT_LINK);
   if(cmd==='time')return reply('🕐 '+new Date().toLocaleString('en-GB',{timeZone:'Africa/Kampala'}));
   if(cmd==='joke')return reply('Why do programmers hate nature? Too many bugs 🐛');
   if(cmd==='quote')return reply('💡 Discipline beats motivation.');
   if(cmd==='fact')return reply('🧠 Honey never spoils.');
   if(cmd==='calc'){if(!/^[0-9+\-*/(). ]+$/.test(text))return reply('.calc 25*4');return reply(`🧮 ${text} = *${eval(text)}*`);}
   if(cmd==='say')return reply(text||'.say hello');
   if(cmd==='users'){if(sender!==OWNER&&number!==OWNER)return reply('❌ Owner only');let l=[...sessions.keys()];return reply(`👥 *USERS ${l.length}*\n`+l.map(n=>'wa.me/'+n).join('\n'));}
   if(cmd==='antilink'&&isGroup){text==='on'?antiLink.add(number+from):antiLink.delete(number+from);return reply('🔗 Antilink '+(text==='on'?'ON':'OFF'));}
   if(cmd==='welcome'&&isGroup){text==='on'?welcomeOn.add(number+from):welcomeOn.delete(number+from);return reply('👋 Welcome '+(text==='on'?'ON':'OFF'));}
   if(cmd==='ai')return reply('🤖 '+await aiAsk(text));
   if(cmd==='weather'){let city=text||'Kampala',d=await(await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`)).json(),c=d.current_condition[0];return reply(`🌦 *${city}* ${c.temp_C}°C ${c.weatherDesc[0].value}`);}
   if(cmd==='translate'){let lang='en',q=text;if(text.includes(':')){[lang,q]=[text.split(':')[0],text.split(':').slice(1).join(':')];}let d=await(await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${encodeURIComponent(q)}`)).json();return reply('🌍 '+d[0].map(x=>x[0]).join(''));}
   if(cmd==='play'){
    await reply('🎵 Searching '+text);
    let yt=null;
    for(let u of ['https://api.siputzx.my.id/api/s/youtube?query='+encodeURIComponent(text),'https://api.ryzendesu.vip/api/search/youtube?query='+encodeURIComponent(text)]){
     try{let d=await(await fetch(u,{signal:AbortSignal.timeout(20000)})).json();yt=findStr(d,x=>/youtube\.com\/watch|youtu\.be\//.test(x));if(yt)break;}catch{}
    }
    if(!yt)return reply('❌ Song not found, try full name');
    let audio=null;
    for(let u of [
     'https://ytdl-neww.vercel.app/api/v3/ytmp3?url='+encodeURIComponent(yt),
     'https://ytdl-neww.vercel.app/api/v2/ytmp3?url='+encodeURIComponent(yt),
     'https://api.davidcyriltech.my.id/download/ytmp3?url='+encodeURIComponent(yt),
     'https://api.giftedtech.my.id/api/download/dlmp3?apikey=gifted&url='+encodeURIComponent(yt),
     'https://api.siputzx.my.id/api/d/ytmp3?url='+encodeURIComponent(yt)
    ]){
     try{let d=await(await fetch(u,{signal:AbortSignal.timeout(60000)})).json();audio=findStr(d,x=>/^https?:\/\//.test(x)&&!/youtube\.com|youtu\.be|ytimg\.com|\.(jpg|png|webp)(\?|$)/i.test(x));if(audio)break;}catch{}
    }
    if(!audio)return reply('❌ Download failed, try another song');
    return sock.sendMessage(from,{audio:{url:audio},mimetype:'audio/mpeg',fileName:text+'.mp3'},{quoted:m});
   }
   if(cmd==='video'||cmd==='ytmp4'){
    await reply('🎬 Searching '+text);
    let yt=null;
    for(let u of ['https://api.siputzx.my.id/api/s/youtube?query='+encodeURIComponent(text),'https://api.ryzendesu.vip/api/search/youtube?query='+encodeURIComponent(text)]){
     try{let d=await(await fetch(u,{signal:AbortSignal.timeout(20000)})).json();yt=findStr(d,x=>/youtube\.com\/watch|youtu\.be\//.test(x));if(yt)break;}catch{}
    }
    if(!yt&&/youtube\.com|youtu\.be/.test(text))yt=text;
    if(!yt)return reply('❌ Video not found, try full name');
    let video=null;
    for(let u of [
     'https://ytdl-neww.vercel.app/api/v3/ytmp4?url='+encodeURIComponent(yt),
     'https://ytdl-neww.vercel.app/api/v2/ytmp4?url='+encodeURIComponent(yt),
     'https://api.davidcyriltech.my.id/download/ytmp4?url='+encodeURIComponent(yt),
     'https://api.giftedtech.my.id/api/download/dlmp4?apikey=gifted&url='+encodeURIComponent(yt),
     'https://api.siputzx.my.id/api/d/ytmp4?url='+encodeURIComponent(yt)
    ]){
     try{let d=await(await fetch(u,{signal:AbortSignal.timeout(60000)})).json();video=findStr(d,x=>/^https?:\/\//.test(x)&&!/youtube\.com|youtu\.be|ytimg\.com|\.(jpg|png|webp|mp3)(\?|$)/i.test(x));if(video)break;}catch{}
    }
    if(!video)return reply('❌ Download failed, try shorter video');
    return sock.sendMessage(from,{video:{url:video},caption:'🎬 '+text},{quoted:m});
   }
   if(cmd==='sticker'){let q=ctx?.quotedMessage;if(!q?.imageMessage&&!m.message.imageMessage)return reply('Reply photo .sticker');let buf=await downloadMediaMessage({key:m.key,message:q||m.message},'buffer',{}),webp=await sharp(buf).resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp().toBuffer();return sock.sendMessage(from,{sticker:webp},{quoted:m});}
   if((cmd==='tagall'||cmd==='hidetag')&&isGroup){let meta=await sock.groupMetadata(from),men=meta.participants.map(p=>p.id);return sock.sendMessage(from,{text:cmd==='tagall'?`📢 *${text||'Attention'}*\n`+men.map(id=>'@'+clean(id)).join('\n'):(text||'👀'),mentions:men});}
   if(cmd==='groupinfo'&&isGroup){let meta=await sock.groupMetadata(from);return reply(`👥 *${meta.subject}*\nMembers: ${meta.participants.length}`);}
   if(['kick','promote','demote'].includes(cmd)&&isGroup){if(!target)return reply('Reply/mention user');await sock.groupParticipantsUpdate(from,[target],cmd==='kick'?'remove':cmd);return reply('✅ '+cmd);}
   if(cmd==='mute'&&isGroup){await sock.groupSettingUpdate(from,'announcement');return reply('🔇 Muted');}
   if(cmd==='unmute'&&isGroup){await sock.groupSettingUpdate(from,'not_announcement');return reply('🔊 Unmuted');}
   if(cmd==='vv'){let vo=ctx?.quotedMessage?.viewOnceMessageV2?.message||ctx?.quotedMessage?.viewOnceMessage?.message;if(!vo)return reply('Reply view-once .vv');let buf=await downloadMediaMessage({key:m.key,message:vo},'buffer',{});if(vo.imageMessage)return sock.sendMessage(from,{image:buf,caption:'👁 View Once'});if(vo.videoMessage)return sock.sendMessage(from,{video:buf,caption:'👁 View Once'});}
   if(cmd==='menu')return sock.sendMessage(from,{image:{url:s.img},caption:`╭━━〔 *${s.name}* 〕━━╮\n┃ 👤 @${sender}\n┃ 👑 ${OWNER}\n┃ ⏱ ${runtime()} 👥 ${sessions.size}\n╰━━━━━━━━━━━━╯\n┃ .ping .alive .settings\n┃ .ai .play .video .sticker .vv\n┃ .weather .translate .calc\n┃ .tagall .hidetag .kick\n┃ .antilink .welcome .setwelcome\n┃ .owner .pair .time\n🔗 ${BOT_LINK}\n> *HANDX TECH*`,mentions:[senderJid]},{quoted:m});
  }catch(e){console.log(e);try{await reply('❌ Failed');}catch{}}
 });
 sock.ev.on('messages.update',async us=>{if(!S(number).antidelete)return;for(let u of us)if(u.update?.message===null&&msgStore.has(u.key.id)){let o=msgStore.get(u.key.id),t=o.message?.conversation||o.message?.extendedTextMessage?.text;if(t)await sock.sendMessage(u.key.remoteJid,{text:'🗑 *DELETED*\n'+t});}});
 return code;
}
if(fs.existsSync(path.join(__dirname,'sessions')))fs.readdirSync(path.join(__dirname,'sessions')).forEach(n=>startBot(n));
app.listen(PORT,()=>console.log('HANDX BOT',PORT));