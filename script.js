var icons={
youtube:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z"/></svg>',
spotify:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm5.5 17.3a.75.75 0 0 1-1.03.25c-2.83-1.73-6.39-2.12-10.58-1.16a.75.75 0 1 1-.34-1.46c4.59-1.05 8.53-.6 11.7 1.34.35.21.46.67.25 1.03Zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.24-1.99-8.18-2.56-12.01-1.4a.94.94 0 1 1-.54-1.79c4.38-1.33 9.82-.69 13.53 1.59.44.27.58.85.31 1.29Zm.13-3.4c-3.89-2.31-10.31-2.52-14.03-1.39a1.13 1.13 0 1 1-.66-2.16c4.27-1.3 11.36-1.05 15.84 1.61a1.13 1.13 0 0 1-1.15 1.94Z"/></svg>',
instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 6.8a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4Zm0 2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z"/></svg>',
apple:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 2.5v13.2c0 2-1.45 3.3-3.4 3.3-1.5 0-2.5-.8-2.5-2 0-1.4 1.25-2.45 3.1-2.75l.9-.15V7.4l-8 1.76v8.4c0 2.13-1.56 3.44-3.6 3.44C4 21 3 20.13 3 18.9c0-1.4 1.29-2.45 3.15-2.76l1.02-.17V5.1L19 2.5z"/></svg>'};
var socialItems=[['YouTube','youtube'],['Spotify','spotify'],['Instagram','instagram'],['Apple Music','apple']];
function socialLinks(){return socialItems.map(function(x){return '<a class="social-link" href="#" data-placeholder="'+x[0]+'" aria-label="'+x[0]+' link placeholder" title="Add '+x[0]+' link">'+icons[x[1]]+'</a>'}).join('')}
function pressKitLink(label){
 return '<a class="press-kit" href="https://nusayb-presskit.serenemagpie3.chatgpt.site/" target="_blank" rel="noopener noreferrer" aria-label="'+label+' (opens in a new tab)">'+label+'<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 13 13 3M4 3h9v9"/></svg></a>';
}
function header(){
 var current=document.body.dataset.page||'home',items=[['About Me','about.html','about'],['Music','music.html','music'],['Videos','videos.html','videos'],['Contact','contact.html','contact']];
 var links=items.map(function(x){return '<a href="'+x[1]+'" '+(current===x[2]?'aria-current="page"':'')+'>'+x[0]+'</a>'}).join('');
 if(current==='home')links+=pressKitLink('Press Kit');
 return '<header class="site-header"><a class="brand" href="index.html" aria-label="Nusayb home">Nusayb<small>Amsterdam · Music</small></a><div class="header-right"><nav class="nav" id="site-nav" aria-label="Main navigation">'+links+'</nav><div class="socials" aria-label="Social links">'+socialLinks()+'</div><button class="menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav"><span></span></button></div></header>'
}
function footer(){
 var items=[['About Me','about.html'],['Music','music.html'],['Videos','videos.html'],['Contact','contact.html']];
 var links=items.map(function(x){return '<a href="'+x[1]+'">'+x[0]+'</a>'}).join('');
 links+=pressKitLink('Official Press Kit');
 return '<footer class="site-footer"><div class="footer-inner"><div class="footer-top"><div><div class="kicker">Open to collaboration</div><h2>Work with Nusayb</h2><p>Nusayb is open to working with artists and creators across R&amp;B, EDM, pop and rap.</p><a class="text-link" href="contact.html">Start a conversation <span>↗</span></a></div><div class="footer-links"><nav class="footer-nav" aria-label="Footer navigation">'+links+'</nav><div><div class="kicker">Follow the journey</div><div class="footer-social">'+socialLinks()+'</div></div></div></div><div class="footer-bottom"><p>© '+new Date().getFullYear()+' Nusayb. All rights reserved.</p><p>Singer · songwriter · producer</p></div></div></footer>'
}
document.addEventListener('DOMContentLoaded',function(){
 var h=document.querySelector('[data-site-header]'),f=document.querySelector('[data-site-footer]');
 if(h)h.innerHTML=header();if(f)f.innerHTML=footer();
 var toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
 if(toggle)toggle.addEventListener('click',function(){var open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));toggle.setAttribute('aria-label',open?'Open menu':'Close menu');nav.classList.toggle('open',!open)});
 var toast=document.querySelector('.toast'),timer;
 function show(message){if(!toast)return;toast.textContent=message;toast.classList.add('show');clearTimeout(timer);timer=setTimeout(function(){toast.classList.remove('show')},3200)}
 document.querySelectorAll('[data-placeholder]').forEach(function(el){
   var service=el.dataset.placeholder;
   var onMusic=document.body.dataset.page==='music' && (service==='Spotify'||service==='Apple Music');
   if(onMusic){el.title=service;el.setAttribute('aria-label',service)}
   el.addEventListener('click',function(e){
     e.preventDefault();
     if(onMusic)return show('Not yet available; coming soon.');
     show(service==='Listen Now' ? 'This track is not available to stream yet.' : 'The official '+service+' link is coming soon.');
   });
 });
 document.querySelectorAll('[data-video-placeholder]').forEach(function(el){el.addEventListener('click',function(){show('This video is not available yet.')})});
 var form=document.querySelector('#contact-form');if(form)form.addEventListener('submit',function(e){e.preventDefault();show('Message delivery is unavailable. Your message has not been sent.');var status=document.querySelector('#form-status');if(status)status.textContent='Preview only — messages are not sent yet.'})
});
