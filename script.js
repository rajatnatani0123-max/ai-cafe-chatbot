const panel=document.getElementById('chatPanel');
const openChat=()=>{panel.classList.add('open');panel.setAttribute('aria-hidden','false')};
const closeChat=()=>{panel.classList.remove('open');panel.setAttribute('aria-hidden','true')};
['chatOpen','chatOpen2','chatOpen3'].forEach(id=>document.getElementById(id).addEventListener('click',openChat));
document.getElementById('chatClose').addEventListener('click',closeChat);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeChat()});
document.getElementById('configForm').addEventListener('submit',e=>{
 e.preventDefault();
 const url=document.getElementById('configUrl').value.trim();
 if(!url.startsWith('https://')){alert('Please enter a valid HTTPS Botpress config URL.');return}
 // Botpress cloud widget uses its hosted config. URL field is kept user-editable.
 const old=document.getElementById('bp-script');if(old)old.remove();
 const script=document.createElement('script');script.id='bp-script';script.src='https://cdn.botpress.cloud/webchat/v2.3/inject.js';script.async=true;
 script.onload=()=>{const body=document.getElementById('chatBody');body.innerHTML='<div class="bot-bubble">Botpress script loaded. Your bot configuration URL should be connected through Botpress Webchat setup. If the chat widget does not appear, verify the config URL and published bot settings in Botpress.</div>';};
 script.onerror=()=>alert('Could not load Botpress webchat. Check your internet connection.');
 document.body.appendChild(script);
 alert('Webchat script loading started. Complete the bot config setup in Botpress and use its generated embed snippet for fully live AI responses.');
});