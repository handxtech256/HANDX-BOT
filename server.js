const { default:makeWASocket, useMultiFileAuthState, DisconnectReason, downloadMediaMessage, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const express=require('express'), pino=require('pino'), fs=require('fs');
const app=express(); let sock; const store={};
const OWNER=process.env.OWNER_NUMBER||'2567xxxxxxxx';
app.use(express.static(__dirname));
app.get('/',(req,res)=>res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>HANDX_TECH BOT</title><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700;800&display=swap" rel="stylesheet"><style>*{font-family:'JetBrains Mono',monospace}body{background:#000;color:#fff;text-align:center;padding:20px}h1{color:#00cfff}img{width:240px;border-radius:50%;box-shadow:0 0 35px #00cfff}input,button{padding:14px;border-radius:10px;border:2px solid #00cfff;background:#111;color:#fff}button{background:#00cfff;color:#000;font-weight:800}.steps{text-align:left;max-width:340px;margin:20px auto;line-height:1.8;color:#00ff9d}a{color:#ffe600}.online{color:#00ff9d;font-size:13px;border:1px solid #00ff9d;padding:5px 10px;border-radius:20px;vertical-align:middle}</style></head><body onclick="document.getElementById('m').play()"><audio id="m" loop src="/baby.mp3"></audio><img src="/logo.jpg"><h1>HANDX_TECH BOT <span class="online">● SYSTEM ONLINE</span></h1><p>Tap page for music: Baby</p><div class="steps">HOW TO PAIR:<br>1. Enter your WhatsApp number<br>2. Tap Get Pairing Code<br>3. Open WhatsApp &gt; Settings<br>4. Linked Devices &gt; Link a Device<br>5. Link with phone number instead<br>6. Enter the code shown here<br>7. Send .menu to your bot</div><input id="n" placeholder="2567xxxxxxxx"><br><br><button onclick="pair()">Get Pairing Code</button><p id="r" style="color:#ffe600;font-size:22px"></p><p><a href="https://github.com/handxtech256/HANDX-BOT">Star, Watch & Fork on GitHub</a></p><script>async function pair(){r.innerText='Wait 5 seconds...';const d=await(await fetch('/pair?number='+n.value)).json();r.innerText=d.code?'Code: '+d.code:d.error}</script></body></html>`));
app.get('/pair',async(req,res)=>{try{const num=req.query.number.replace(/\D/g,'');if(sock?.authState?.creds?.registered)return res.json({error:'Already paired'});await new Promise(r=>setTimeout(r,3000));const code=await sock.requestPairingCode(num);console.log('PAIR CODE',num,code);res.json({code})}catch(e){console.log('PAIR ERROR',e);res.json({error:'Failed: '+e.message})}});
app.listen(process.env.PORT||3000,()=>console.log('HANDX BOT Web Live'));
async function start(){
 const {state,saveCreds}=await useMultiFileAuthState('session');
 const {version}=await fetchLatestBaileysVersion(); console.log('Baileys',version);
 sock=makeWASocket({version,auth:state,logger:pino({level:'silent'}),browser:['Ubuntu','Chrome','20.0.04'],printQRInTerminal:false});
 sock.ev.on('creds.update',saveCreds);
 sock.ev.on('connection.update',({connection,lastDisconnect})=>{console.log('CONNECTION',connection,lastDisconnect?.error?.output?.statusCode||'');
  if(connection==='open')console.log('HANDX BOT Connected');
  if(connection==='close'){const code=lastDisconnect?.error?.output?.statusCode;if(code===DisconnectReason.loggedOut){fs.rmSync('session',{recursive:true,force:true});}setTimeout(start,3000);}
 });
 sock.ev.on('messages.upsert',async({messages})=>{
  const msg=messages[0]; if(!msg.message)return;
  const from=msg.key.remoteJid, sender=msg.key.participant||from;
  const body=msg.message.conversation||msg.message.extendedTextMessage?.text||msg.message.imageMessage?.caption||'';
  const reply=t=>sock.sendMessage(from,{text:t},{quoted:msg});
  store[msg.key.id]={body,sender};
  if(msg.message.protocolMessage?.type===0){const old=store[msg.message.protocolMessage.key.id];if(old)await sock.sendMessage(OWNER+'@s.whatsapp.net',{text:'Deleted by '+old.sender+':\n'+old.body});return;}
  if(from==='status@broadcast'){await sock.readMessages([msg.key]);await sock.sendMessage(from,{react:{text:'❤️',key:msg.key}},{statusJidList:[sender]});return;}
  if(msg.key.fromMe&&!body.startsWith('.'))return;
  const isCmd=body.startsWith('.');
  const cmd=isCmd?body.slice(1).trim().split(' ')[0].toLowerCase():'';
  const text=body.trim().split(' ').slice(1).join(' ');
  const isOwner=sender.startsWith(OWNER)||msg.key.fromMe;
  if(!isCmd&&!from.endsWith('@g.us')){try{const d=await(await fetch('https://api.dreaded.site/api/chatgpt?text='+encodeURIComponent(body))).json();return reply(d.result?.prompt||d.result||'Hello, send .menu')}catch{return reply('Hello, send .menu')}}
  if(!isCmd)return;
  switch(cmd){
   case 'menu':{const t='🤖 *HANDX_TECH BOT* ● SYSTEM ONLINE\nOwner: HANDX\n\n.ai question\n.play song\n.video video\n.apk app\n.vv\n.ping\n.alive\n.owner\n.repo\n.runtime\n.joke\n.quote\n\n⭐ Star, Watch & Fork:\nhttps://github.com/handxtech256/HANDX-BOT\n\n🔗 Pair here:\nhttps://handx-bot.onrender.com/';await sock.sendMessage(from,{image:{url:'https://handx-bot.onrender.com/logo.jpg'},caption:t},{quoted:msg});break;}
   case 'alive':await reply('● SYSTEM ONLINE\nHANDX_TECH BOT alive, send .menu');break;
   case 'ping':await reply('Pong!');break;
   case 'owner':await reply('👑 Owner: HANDX\nhttps://github.com/handxtech256');break;
   case 'repo':await reply('⭐ https://github.com/handxtech256/HANDX-BOT\n🔗 https://handx-bot.onrender.com/');break;
   case 'runtime':await reply('⏱️ Uptime: '+Math.floor(process.uptime()/60)+' minutes');break;
   case 'joke':{const d=await(await fetch('https://official-joke-api.appspot.com/random_joke')).json();await reply(d.setup+'\n'+d.punchline);break;}
   case 'quote':{const d=await(await fetch('https://api.quotable.io/random')).json();await reply('"'+d.content+'" - '+d.author);break;}
   case 'restart':if(!isOwner)return reply('Owner only');await reply('Restarting...');process.exit(0);break;
   case 'ai':{if(!text)return reply('.ai hello');const d=await(await fetch('https://api.dreaded.site/api/chatgpt?text='+encodeURIComponent(text))).json();await reply(d.result?.prompt||d.result||'No reply');break;}
   case 'play':case 'video':{if(!text)return reply('.'+cmd+' Alan Walker Faded');await reply('Downloading...');const d=await(await fetch('https://api.dreaded.site/api/ytdl/'+(cmd==='play'?'audio':'video')+'?query='+encodeURIComponent(text))).json();const url=d.result?.download_url||d.result?.url;if(!url)return reply('Not found');await sock.sendMessage(from,cmd==='play'?{audio:{url},mimetype:'audio/mpeg'}:{video:{url},caption:text},{quoted:msg});break;}
   case 'apk':{if(!text)return reply('.apk whatsapp');await reply('Searching app...');const d=await(await fetch('https://ws75.aptoide.com/api/7/apps/search/query='+encodeURIComponent(text)+'/limit=1')).json();const a=d.datalist?.list?.[0];if(!a)return reply('Not found');await sock.sendMessage(from,{document:{url:a.file.path},mimetype:'application/vnd.android.package-archive',fileName:a.name+'.apk',caption:a.name},{quoted:msg});break;}
   case 'vv':{const q=msg.message.extendedTextMessage?.contextInfo?.quotedMessage;const v=q?.viewOnceMessageV2?.message||q?.viewOnceMessage?.message;if(!v)return reply('Reply to view once');const type=Object.keys(v)[0],buffer=await downloadMediaMessage({message:v},'buffer',{},{});
    await sock.sendMessage(from,type==='imageMessage'?{image:buffer}:{video:buffer},{quoted:msg});break;}
   default:await reply('Unknown, send .menu');
  }
 });
}
start();
