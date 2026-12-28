const express=require('express')
const fs=require('fs')
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,downloadMediaMessage}=require('@whiskeysockets/baileys')
const pino=require('pino')
const app=express()
app.get('/',(req,res)=>res.send(`<meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;text-align:center;padding:30px;background:#111;color:white"><h1>HANDX BOT</h1><p>Enter WhatsApp number with country code, no +</p><input id=n placeholder="2567xxxxxxxx" style="padding:15px;width:85%;font-size:18px;border-radius:10px"><br><br><button onclick="pair()" style="padding:15px 40px;font-size:18px;background:#25D366;border:0;border-radius:10px">GET PAIRING CODE</button><h2 id=r></h2><script>async function pair(){r.innerText='Wait...';let d=await(await fetch('/pair?number='+n.value)).json();r.innerText=d.code?'CODE: '+d.code:d.error}</script></body>`))
const bots={}
async function startBot(number,res){
if(bots[number])return res&&res.json({error:'Already pairing/connected, wait'})
bots[number]=true
let antiDelete=true
const cache={}
const dir='sessions/'+number
const {state,saveCreds}=await useMultiFileAuthState(dir)
const sock=makeWASocket({auth:state,logger:pino({level:'silent'})})
sock.ev.on('creds.update',saveCreds)
if(!sock.authState.creds.registered){
await new Promise(r=>setTimeout(r,3000))
try{const code=await sock.requestPairingCode(number);if(res)res.json({code})}catch(e){delete bots[number];if(res)res.json({error:'Failed, try again'})}
}else if(res)res.json({error:'Already connected'})
sock.ev.on('connection.update',({connection,lastDisconnect})=>{
if(connection==='open')console.log(number,'CONNECTED')
if(connection==='close'){delete bots[number]
if(lastDisconnect?.error?.output?.statusCode!==DisconnectReason.loggedOut)setTimeout(()=>startBot(number),3000)
else fs.rmSync(dir,{recursive:true,force:true})}})
sock.ev.on('messages.upsert',async({messages})=>{
const m=messages[0]
if(!m.message)return
const from=m.key.remoteJid
const me=sock.user.id.split(':')[0]+'@s.whatsapp.net'
const proto=m.message.protocolMessage
if(proto&&proto.type===0&&antiDelete){
const old=cache[proto.key.id]
if(old&&!old.fromMe){
await sock.sendMessage(me,{text:'*ANTI DELETE*\nFrom: @'+old.sender.split('@')[0]+'\nChat: '+old.from+'\n\n
