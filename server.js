const express = require('express');
const fs = require('fs');
const path = require('path');
const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers, downloadMediaMessage } = require('@whiskeysockets/baileys');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER = '256731937679';
const BOT_LINK = 'https://handx-bot.onrender.com';
const sessions = new Map();
const msgStore = new Map();
const antiDelete = new Set();
const startTime = Date.now();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>HANDX BOT</title>
  <style>body{background:#0b141a;color:#fff;font-family:Arial;text-align:center;padding:30px}input,button{padding:15px;width:90%;max-width:350px;border-radius:10px;border:0;margin:8px;font-size:17px}button{background:#25D366;font-weight:bold}#code{font-size:32px;color:#25D366;font-weight:bold;letter-spacing:3px}</style></head>
  <body><h1>🤖 HANDX BOT</h1><p>Enter WhatsApp number with country code</p>
  <input id="num" placeholder="2567xxxxxxxx"><br><button onclick="pair()">GET PAIRING CODE</button>
  <p id="msg"></p><p id="code"></p>
  <script>async function pair(){let n=document.getElementById('num').value.replace(/\\D/g,'');document.getElementById('msg').innerText='Please wait...';
  let r=await fetch('/pair?number='+n);let d=await r.json();
  document.getElementById('code').innerText=d.code||'';document.getElementById('msg').innerText=d.message||d.error||'';}</script></body></html>`);
});

app.get('/pair', async (req, res) => {
  let number = (req.query.number || '').replace(/\D/g, '');
  if (number.length < 10) return res.json({ error: 'Enter correct number e.g. 2567xxxxxxxx' });
  try {
    let code = await startBot(number, true);
    res.json({ code, message: 'WhatsApp > Linked devices > Link with phone number > enter code' });
  } catch (e) { res.json({ error: 'Failed, try again in 1 minute' }); }
});

function runtime() {
  let s = Math.floor((Date.now() - startTime) / 1000);
  return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m ${s%60}s`;
}

async function startBot(number, wantCode = false) {
  if (sessions.has(number) && !wantCode) return;
  const dir = path.join(__dirname, 'sessions', number);
  fs.mkdirSync(dir, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(dir);
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), printQRInTerminal: false });
  sessions.set(number, sock);
  sock.ev.on('creds.update', saveCreds);

  let pairingCode = null;
  if (wantCode && !sock.authState.creds.registered) {
    await new Promise(r => setTimeout(r, 3000));
    pairingCode = await sock.requestPairingCode(number);
  }

  sock.ev.on('connection.update', async (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'open') {
      console.log('Connected:', number);
      try {
        await sock.sendMessage(number + '@s.whatsapp.net', { text: `✅ *HANDX BOT CONNECTED*\n\nType *.menu* to start\nOwner: wa.me/${OWNER}` });
        const ownerSock = sessions.get(OWNER);
        if (ownerSock && number !== OWNER) {
          await ownerSock.sendMessage(OWNER + '@s.whatsapp.net', { text: `🔔 *NEW BOT USER*\n\n📱 Number: ${number}\n🔗 wa.me/${number}\n🕐 ${new Date().toLocaleString('en-GB',{timeZone:'Africa/Kampala'})}` });
        }
      } catch {}
    }
    if (connection === 'close') {
      sessions.delete(number);
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code !== DisconnectReason.loggedOut) setTimeout(() => startBot(number), 5000);
      else fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.remoteJid === 'status@broadcast') return;
    msgStore.set(m.key.id, m);
    const from = m.key.remoteJid;
    const sender = (m.key.participant || from).split('@')[0];
    const isGroup = from.endsWith('@g.us');
    const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || '';
    if (!body.startsWith('.')) return;
    const [cmdRaw, ...args] = body.slice(1).trim().split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const text = args.join(' ');
    const reply = (t, extra={}) => sock.sendMessage(from, { text: t, ...extra }, { quoted: m });

    try {
      if (cmd === 'ping') return reply(`🏓 *PONG!*\n⚡ Speed: ${Date.now() - (m.messageTimestamp*1000)}ms\n⏱ Uptime: ${runtime()}`);
      if (cmd === 'alive') return reply(`✅ *HANDX BOT IS ALIVE*\n⏱ Uptime: ${runtime()}`);
      if (cmd === 'runtime' || cmd === 'uptime') return reply(`⏱ *Runtime:* ${runtime()}`);
      if (cmd === 'owner') return reply(`👑 *OWNER*\nwa.me/${OWNER}\n\n🤖 Pair your bot:\n${BOT_LINK}`);
      if (cmd === 'pair') return reply(`🤖 *PAIR HANDX BOT*\n${BOT_LINK}`);
      if (cmd === 'time') return reply(`🕐 ${new Date().toLocaleString('en-GB',{timeZone:'Africa/Kampala'})}`);
      if (cmd === 'date') return reply(`📅 ${new Date().toLocaleDateString('en-GB',{timeZone:'Africa/Kampala',weekday:'long',day:'numeric',month:'long',year:'numeric'})}`);
      if (cmd === 'joke') { const j=['Why did the phone go to school? To improve its contacts 😂','I told my computer I needed a break, now it wont stop sending KitKat ads 😂','Why do programmers hate nature? Too many bugs 🐛']; return reply(j[Math.floor(Math.random()*j.length)]); }
      if (cmd === 'quote') { const q=['Success is not final, failure is not fatal.','Discipline beats motivation.','Small progress every day.']; return reply('💡 '+q[Math.floor(Math.random()*q.length)]); }
      if (cmd === 'fact') { const f=['Honey never spoils.','Octopuses have three hearts.','Bananas are berries, strawberries are not.']; return reply('🧠 '+f[Math.floor(Math.random()*f.length)]); }
      if (cmd === 'calc') { if(!/^[0-9+\-*/(). ]+$/.test(text)) return reply('Example: .calc 25*4'); return reply(`🧮 ${text} = *${eval(text)}*`); }
      if (cmd === 'say') return reply(text || 'Example: .say hello');
      if (cmd === 'users') {
        if (sender !== OWNER && number !== OWNER) return reply('❌ Owner only');
        const list = [...sessions.keys()];
        return reply(`👥 *BOT USERS: ${list.length}*\n\n` + list.map((n,i)=>`${i+1}. wa.me/${n}`).join('\n'));
      }
      if (cmd === 'antidelete') {
        if (text === 'on') { antiDelete.add(number); return reply('🛡 Anti-delete ON'); }
        antiDelete.delete(number); return reply('🛡 Anti-delete OFF');
      }
      if ((cmd === 'tagall' || cmd === 'hidetag') && isGroup) {
        const meta = await sock.groupMetadata(from);
        const mentions = meta.participants.map(p => p.id);
        const txt = cmd === 'tagall' ? `📢 *${text || 'Attention everyone'}*\n\n` + mentions.map(id=>'@'+id.split('@')[0]).join('\n') : (text || '👀');
        return sock.sendMessage(from, { text: txt, mentions });
      }
      if (cmd === 'groupinfo' && isGroup) {
        const meta = await sock.groupMetadata(from);
        return reply(`👥 *${meta.subject}*\nMembers: ${meta.participants.length}\nCreated: ${new Date(meta.creation*1000).toLocaleDateString()}`);
      }
      if (cmd === 'vv') {
        const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
        const viewOnce = quoted?.viewOnceMessageV2?.message || quoted?.viewOnceMessage?.message;
        if (!viewOnce) return reply('Reply to a view-once photo/video with .vv');
        const fake = { key: m.key, message: viewOnce };
        const buffer = await downloadMediaMessage(fake, 'buffer', {});
        if (viewOnce.imageMessage) return sock.sendMessage(from, { image: buffer, caption: '👁 View Once' });
        if (viewOnce.videoMessage) return sock.sendMessage(from, { video: buffer, caption: '👁 View Once' });
      }
      if (cmd === 'menu' || cmd === 'help') {
        return reply(`╭━━━〔 *HANDX BOT* 〕━━━╮
┃ 👤 User: @${sender}
┃ 👑 Owner: ${OWNER}
┃ ⏱ Uptime: ${runtime()}
┃ 👥 Users: ${sessions.size}
╰━━━━━━━━━━━━━━━━╯

╭━━〔 *GENERAL* 〕━━╮
┃ .ping
┃ .alive
┃ .menu
┃ .owner
┃ .pair
┃ .time
┃ .date
┃ .runtime
╰━━━━━━━━━━━━━━╯

╭━━〔 *FUN* 〕━━╮
┃ .joke
┃ .quote
┃ .fact
┃ .say <text>
┃ .calc 25*4
╰━━━━━━━━━━━━━━╯

╭━━〔 *GROUP* 〕━━╮
┃ .tagall <text>
┃ .hidetag <text>
┃ .groupinfo
╰━━━━━━━━━━━━━━╯

╭━━〔 *TOOLS* 〕━━╮
┃ .vv (reply view-once)
┃ .antidelete on/off
┃ .users (owner only)
╰━━━━━━━━━━━━━━╯

🔗 Pair bot: ${BOT_LINK}
> *HANDX TECH*`, { mentions: [sender+'@s.whatsapp.net'] });
      }
    } catch (e) { console.log(e); }
  });

  sock.ev.on('messages.update', async (updates) => {
    if (!antiDelete.has(number)) return;
    for (const u of updates) {
      if (u.update?.message === null && msgStore.has(u.key.id)) {
        const old = msgStore.get(u.key.id);
        const txt = old.message?.conversation || old.message?.extendedTextMessage?.text;
        if (txt) await sock.sendMessage(u.key.remoteJid, { text: `🗑 *DELETED MESSAGE*\n\n${txt}` });
      }
    }
  });

  return pairingCode;
}

// Reconnect saved sessions
const sessDir = path.join(__dirname, 'sessions');
if (fs.existsSync(sessDir)) fs.readdirSync(sessDir).forEach(n => startBot(n));

app.listen(PORT, () => console.log('HANDX BOT running on', PORT));
