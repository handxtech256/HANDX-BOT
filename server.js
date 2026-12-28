const express=require('express')
const fs=require('fs')
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,downloadMediaMessage}=require('@whiskeysockets/baileys')
const pino=require('pino')
const app=express()
app.get('/',(req,res)=>res.send('<meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;text-align:center;padding:30px;background:#111;color:white"><h1>HANDX BOT</h1><p>Enter WhatsApp number with country code, no +</p><input id=n placeholder="2567xxxxxxxx" style="padding:15px;width:85%;font-size:18px;border-radius:10px"><br><br><button onclick="pair()" style="padding:15px 40px;font-size:18px;background:#25D366;border:0;border-radius:10px">GET PAIRING CODE</button><h2 id=r></h2><script>async function pair(){r.innerText="Wait...";let d=await(await fetch("/pair?number="+n.value)).json();r.innerText=d.code?"CODE: "+d.code:d.error}</script></body>'))
const bots={}
async function startBot(number,res){
if(bots[number])return res&&res.json({error:'Already pairing or connected, wait'})
bots[number]=true
let antiDelete=true
const cache={}
const dir='sessions/'+number
const {state,saveCreds}=await useMultiFileAuthState(dir)
const sock=makeWASocket({auth:state,logger:pino({level:'silent'})})
sock.ev.on('creds.update',saveCreds)
if(!sock.authState.creds.registered){
await new Promise(r=>setTimeout(r,3000))
try{const code=await sock.requestPairingCode(number);if(res)res.json({code:code})}catch(e){delete bots[number];if(res)res.json({error:'Failed, try again'})}
}else if(res)res.json({error:'Already connected'})
sock.ev.on('connection.update',function(u){
const connection=u.connection
const lastDisconnect=u.lastDisconnect
if(connection==='open')console.log(number,'CONNECTED')
if(connection==='close'){delete bots[number]
const code=lastDisconnect&&lastDisconnect.error&&lastDisconnect.error.output?lastDisconnect.error.output.statusCode:0
if(code!==DisconnectReason.loggedOut)setTimeout(()=>startBot(number),3000)
else fs.rmSync(dir,{recursive:true,force:true})}})
sock.ev.on('messages.upsert',async function(ev){
const m=ev.messages[0]
if(!m.message)return
const from=m.key.remoteJid
const me=sock.user.id.split(':')[0]+'@s.whatsapp.net'
const proto=m.message.protocolMessage
if(proto&&proto.type===0&&antiDelete){
const old=cache[proto.key.id]
if(old&&!old.fromMe){
await sock.sendMessage(me,{text:'ANTI DELETE From '+old.sender+' '+(old.text||'media below'),mentions:[old.sender]})
if(old.buf&&old.type==='audio')await sock.sendMessage(me,{audio:old.buf,mimetype:'audio/ogg; codecs=opus',ptt:true})
if(old.buf&&old.type==='image')await sock.sendMessage(me,{image:old.buf})
if(old.buf&&old.type==='video')await sock.sendMessage(me,{video:old.buf})
}
return}
let raw=''
if(m.message.conversation)raw=m.message.conversation
if(m.message.extendedTextMessage&&m.message.extendedTextMessage.text)raw=m.message.extendedTextMessage.text
if(m.message.imageMessage&&m.message.imageMessage.caption)raw=m.message.imageMessage.caption
if(m.message.videoMessage&&m.message.videoMessage.caption)raw=m.message.videoMessage.caption
try{
let type='text'
if(m.message.audioMessage)type='audio'
if(m.message.imageMessage)type='image'
if(m.message.videoMessage)type='video'
let buf=null
if(type!=='text')buf=await downloadMediaMessage(m,'buffer',{},{reuploadRequest:sock.updateMediaMessage})
cache[m.key.id]={text:raw,from:from,sender:m.key.participant||from,fromMe:m.key.fromMe,type:type,buf:buf}
if(Object.keys(cache).length>200)delete cache[Object.keys(cache)[0]]
}catch(e){}
const text=raw.trim().toLowerCase()
const cmd=text.replace('.','')
const args=cmd.split(' ').slice(1).join(' ')
const reply=function(t){return sock.sendMessage(from,{text:t},{quoted:m})}
if(text.charAt(0)!=='.')return
if(cmd==='ping')return reply('Pong! Handx Bot alive')
if(cmd==='menu')return reply('HANDX BOT MENU: .ping .menu .owner .time .joke .calc 5+5 .tagall .hidetag hello .vv .antidelete on/off')
if(cmd==='antidelete on'){antiDelete=true;return reply('AntiDelete ON')}
if(cmd==='antidelete off'){antiDelete=false;return reply('AntiDelete OFF')}
if(cmd==='owner')return reply('Owner: Handx 256731937679')
if(cmd==='time')return reply(new Date().toLocaleString('en-GB',{timeZone:'Africa/Kampala'}))
if(cmd==='joke')return reply('Why did phone go to school? To get smarter!')
if(cmd.indexOf('calc ')===0){try{return reply(args+' = '+eval(args))}catch(e){return reply('.calc 5+5')}}
if(cmd==='tagall'||cmd.indexOf('hidetag')===0){
if(from.indexOf('@g.us')<0)return reply('Group only')
const meta=await sock.groupMetadata(from)
const ids=meta.participants.map(function(p){return p.id})
const msg=cmd==='tagall'?ids.map(function(i){return '@'+i.split('@')[0]}).join(' '):(args||'Hello')
return sock.sendMessage(from,{text:msg,mentions:ids},{quoted:m})}
if(cmd==='vv'){
const ctx=m.message.extendedTextMessage?m.message.extendedTextMessage.contextInfo:null
const q=ctx?ctx.quotedMessage:null
let vo=q
if(q&&q.viewOnceMessageV2)vo=q.viewOnceMessageV2.message
if(q&&q.viewOnceMessage)vo=q.viewOnceMessage.message
if(!vo||(!vo.imageMessage&&!vo.videoMessage))return reply('Reply view once with .vv')
const buf=await downloadMediaMessage({message:vo},'buffer',{},{reuploadRequest:sock.updateMediaMessage})
if(vo.imageMessage)return sock.sendMessage(from,{image:buf},{quoted:m})
return sock.sendMessage(from,{video:buf},{quoted:m})}
})
}
app.get('/pair',async function(req,res){
const number=(req.query.number||'').replace(/[^0-9]/g,'')
if(number.length<10)return res.json({error:'Enter full number 2567...'})
startBot(number,res)})
if(fs.existsSync('sessions'))for(const n of fs.readdirSync('sessions'))startBot(n)
app.listen(process.env.PORT||3000,function(){console.log('WEBSITE ON')})
