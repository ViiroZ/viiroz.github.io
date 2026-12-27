import {api,apiBase,token,setToken} from './client.js?v=033';import {DEFAULT_SETTINGS,DEFAULT_PROFILE,cleanSettings,cleanProfile,demoMessages,SAMPLE_PROFILES,demoEmotes,createCard,applySettings,el,emoteNode,retireCard,PATTERN_LAYOUTS,PATTERN_MOTIONS,PATTERN_EFFECTS,PATTERN_PHASES,cropGeometry,cropFocusFromRect,applyBackgroundCrop,CASCADE_MOTIONS,nextBackgroundRun,layoutBackgroundRuns} from './shared.js?v=033';
const $=s=>document.querySelector(s),root=$('#previewRoot'),list=$('#previewList'),controls=$('#controls');let bootstrap={},user=null,state={},settings={...DEFAULT_SETTINGS},profile={...DEFAULT_PROFILE},currentTab='personal',catalog=[],chosen=[],source='all',messages=[...demoMessages],msgCounter=0,scene=false;let cropOpen=false,cropRefresh=null;let editTarget=null,targetState=null,managedUsers=[],directoryWarning='',directoryQuery='',directoryBusy=false;const editorUser=()=>editTarget||user,editorState=()=>editTarget?targetState:state;const targetPath=()=>'/api/admin/users/'+encodeURIComponent(editTarget.id);const roleLabel=r=>({admin:'Владелец',vip:'VIP',mod:'Модератор',viewer:'Зритель'}[r]||'Зритель');let noticeTimer;function announce(text,ok=false){clearTimeout(noticeTimer);const n=$('#notice');n.hidden=false;n.classList.toggle('ok',ok);n.textContent=text;noticeTimer=setTimeout(()=>n.hidden=true,7000)}function err(e){announce(e.message||String(e))}function makeButton(text,fn,cls=''){let b=el('button',cls,text);b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(e){err(e)}finally{b.disabled=false}};return b}function activeEmotes(){return chosen.map(c=>catalog.find(e=>e.source===c.source&&e.id===c.id)||c).filter(c=>c.url||c.emoji)}function currentBackground(){return catalog.find(e=>e.source==='upload'&&e.id===profile.backgroundImage?.id)||null}
function preview(){
 const s=applySettings(root,settings);let profiles={...SAMPLE_PROFILES,...state.profiles},shown=[...messages];
 if((currentTab==='personal'||currentTab==='users'&&editTarget)&&user){
  const u=editorUser();profiles[u.id]={...profile,ownerAssigned:!!editTarget||profile.ownerAssigned===true,emotes:activeEmotes(),backgroundImage:currentBackground()};
  if(!shown.length)shown=[{...demoMessages[0],id:'editor-preview',text:'Пример сообщения'}];
  shown=shown.map((m,i)=>(m.previewEditor||i===shown.length-1&&!m.previewOther)?{...m,userId:u.id,name:u.name,color:profile.color,badges:u.role==='viewer'?[]:[{set_id:u.role==='admin'?'broadcaster':u.role==='mod'?'moderator':'vip',id:'1'}]}:m)

 }
 let run=null;shown=shown.map(m=>{run=nextBackgroundRun(run,m);return {...m,backgroundRun:run.id}});
 list.replaceChildren(...shown.slice(-Math.min(s.maxMessages,10)).map(m=>createCard(m,s,profiles,state.badges||{},state.seven||{})));layoutBackgroundRuns(list);cropRefresh?.()
}
list.addEventListener('load',()=>requestAnimationFrame(()=>{layoutBackgroundRuns(list);cropRefresh?.()}),true);
function updateScene(){let surface=$('.preview-surface');if(!scene){root.style.transform='';root.style.width='';root.style.height='';layoutBackgroundRuns(list);cropRefresh?.();return}const w=surface.clientWidth,h=surface.clientHeight,scale=Math.min(w/520,h/600);root.style.width='520px';root.style.height='600px';root.style.transform=`scale(${scale})`;root.style.transformOrigin='top right';layoutBackgroundRuns(list);cropRefresh?.()}window.addEventListener('resize',updateScene);$('#previewToggle').onclick=()=>{scene=!scene;$('#preview').classList.toggle('scene',scene);$('#previewToggle').textContent=scene?'Увеличить чат':'На стриме';requestAnimationFrame(updateScene)};$('#addPreview').onclick=()=>{let m=demoMessages[msgCounter++%demoMessages.length];messages.push({...m,id:'preview-'+msgCounter,text:['Всем привет!','Проверяем новый дизайн','Отличная игра!','Теперь у меня свой фон 💗'][msgCounter%4]});preview();const last=list.lastElementChild;if(last)last.classList.add('new')};$('#clearPreview').onclick=()=>{messages=[];preview()};function addGroup(title){let g=el('div','group');g.append(el('h3','',title));controls.append(g);return g}function range(g,model,k,label,min,max,unit='',step=1){let c=el('div','control'),r=el('div','row'),l=el('label','',label),out=el('span','readout',model[k]+unit),input=el('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=model[k];input.setAttribute('aria-label',label);input.oninput=()=>{model[k]=+input.value;out.textContent=input.value+unit;preview()};r.append(l,out);c.append(r,input);g.append(c)}function select(g,model,k,label,opts,change){let c=el('div','control'),l=el('label','',label),i=el('select');for(const [v,t] of opts){let o=el('option','',t);o.value=v;i.append(o)}i.value=model[k];i.setAttribute('aria-label',label);i.onchange=()=>{model[k]=i.value;preview();if(change)change()};c.append(l,i);g.append(c)}function colorInput(g,model,k,label){let c=el('div','control row'),l=el('div','row'),i=el('input');i.type='color';i.value=model[k];i.setAttribute('aria-label',label);i.oninput=()=>{model[k]=i.value;preview()};l.append(el('label','',label),i);c.append(l);g.append(c)}function check(g,model,k,label,change){let c=el('label','control-check',label),i=el('input');i.type='checkbox';i.checked=model[k];i.onchange=()=>{model[k]=i.checked;preview();if(change)change()};c.append(i);g.append(c)}function saveButtons(reset,save){const bar=el('div','savebar');bar.append(makeButton('Сбросить',reset),makeButton('Сохранить',save,'primary'));if(currentTab==='users'&&editTarget)controls.children[0]?.after(bar);else controls.prepend(bar)}function adminSettings(){const g=addGroup('Размеры и внешний вид');range(g,settings,'fontSize','Размер текста',12,36,' px');select(g,settings,'font','Шрифт',['Segoe UI','Arial','Verdana','Tahoma','Trebuchet MS','system-ui'].map(x=>[x,x]));range(g,settings,'width','Ширина чата',45,100,'%');range(g,settings,'height','Высота чата',40,100,'%');range(g,settings,'opacity','Непрозрачность карточек',10,100,'%');colorInput(g,settings,'cardColor','Фон обычных сообщений');range(g,settings,'viewerTint','Градиент от цвета ника (0 = выкл.)',0,35,'%');range(g,settings,'radius','Скругление',0,28,' px');range(g,settings,'gap','Расстояние между сообщениями',0,22,' px');range(g,settings,'padding','Внутренний отступ',4,20,' px');const g2=addGroup('Текст и эмоции');select(g2,settings,'messageLayout','Расположение сообщения',[['stacked','Под ником'],['inline','Рядом с ником']]);range(g2,settings,'badgeSize','Размер бейджей',12,32,' px');range(g2,settings,'emoteSize','Размер эмоций',16,50,' px');range(g2,settings,'nickWeight','Жирность ника',400,800,'',100);colorInput(g2,settings,'textColor','Цвет текста');let n=el('div','control');n.append(el('label','','Цвет никнейма'));n.append(makeButton(settings.nickColor==='twitch'?'Цвет Twitch ✓':'Использовать цвет Twitch',()=>{settings.nickColor='twitch';renderControls();preview()}));g2.append(n);let cc=el('input');cc.type='color';cc.value=settings.nickColor==='twitch'?'#f0a3b6':settings.nickColor;cc.setAttribute('aria-label','Свой цвет никнейма');cc.oninput=()=>{settings.nickColor=cc.value;preview()};n.append(cc);const g3=addGroup('Поведение');range(g3,settings,'maxMessages','Количество сообщений',1,25);range(g3,settings,'lifetime','Время показа (0 = без ограничения)',0,600,' с',10);select(g3,settings,'direction','Направление чата',[['down','Сверху вниз'],['up','Снизу вверх']]);select(g3,settings,'animation','Появление',[['slide','Сдвиг'],['fade','Плавно'],['none','Без анимации']]);range(g3,settings,'speed','Длительность появления',0,1000,' мс',20);range(g3,settings,'exitDuration','Плавное исчезновение (0 = сразу)',0,3000,' мс',50);g3.append(makeButton('Проверить исчезновение',()=>{if(list.firstElementChild)retireCard(list.firstElementChild,settings.exitDuration)}));check(g3,settings,'personal','Показывать персональные карточки (VIP, модеры и назначенные владельцем)');check(g3,settings,'requireApproval','Проверять загруженные файлы перед эфиром');saveButtons(()=>{settings={...DEFAULT_SETTINGS};renderControls();preview()},async()=>{settings=(await api('/api/settings',{method:'PUT',body:settings})).settings;announce('Настройки сохранены. OBS обновится автоматически.',true);renderControls();preview()})}
const byteLabel=n=>Number(n)>=1024**3?(Number(n)/1024**3).toFixed(2)+' ГБ':(Number(n||0)/1024**2).toFixed(1)+' МБ';
function storageUsage(g,admin=false){
 const v=(admin?state:editorState()).storage;if(!v)return;
 const used=admin?v.totalUsed:v.ownUsed,limit=admin?v.totalLimit:v.ownLimit;
 if(!Number.isFinite(used)||!limit)return;
 const row=el('div','storage-usage');const text=el('p','subtle',byteLabel(used)+' из '+byteLabel(limit));
 text.setAttribute('role','status');row.append(text);
 const bar=el('progress','storage-progress');bar.max=limit;bar.value=used;bar.setAttribute('aria-label','Занятое место');row.append(bar);
 if(admin)row.append(el('p','subtle',v.mode==='s3'?'Yandex S3: '+byteLabel(v.s3Used)+' · D1: '+byteLabel(v.legacyUsed):v.mode==='incomplete'?'S3 не настроено полностью':v.mode==='demo'?'Демо-хранилище':'Хранилище D1'));
 if(v.mode==='incomplete')row.append(el('p','subtle','Загрузка временно недоступна, пока владелец настраивает S3.'));
 g.append(row)
}
function uploadControl(label,done,kind='emote'){
 const storage=editorState().storage;const max=(kind==='background'?storage?.backgroundMax:storage?.emoteMax)||5*1024*1024;
 const mb=max/1024/1024,upload=el('label','upload','+ '+label);
 upload.append(el('small','','GIF, WebP, APNG, PNG, JPG · до '+mb+' МБ · '+(kind==='background'?'Full HD (1920×1080 или 1080×1920)':'до 1024×1024')));
 const f=el('input');f.type='file';f.accept='image/gif,image/webp,image/png,image/jpeg,.apng,.jpg,.jpeg';
 f.disabled=storage?.mode==='incomplete';
 f.onchange=async()=>{try{if(!f.files.length)return;const file=f.files[0];if(file.size>max)throw Error('Максимальный размер — '+mb+' МБ');
 f.disabled=true;announce('Загружаю '+file.name+'…');
 const editingId=editTarget?.id;const result=await api((editTarget?targetPath()+'/upload':'/api/upload')+'?kind='+kind+'&name='+encodeURIComponent(file.name),{method:'POST',body:file,raw:true});
 if(editingId!==editTarget?.id||!f.isConnected)return;const {asset}=result;if(result.storage)editorState().storage=result.storage;
 catalog.push(asset);await done(asset);announce(asset.status==='pending'?'Файл загружен и ожидает проверки владельцем канала. Сохрани карточку.':'Файл загружен. Сохрани карточку.',true)
 }catch(e){err(e)}finally{f.value='';f.disabled=false}};upload.append(f);return upload
}
function resetCrop(){profile.cropX=50;profile.cropY=50;profile.cropZoom=100}
function chooseBackground(asset){
 if(profile.backgroundImage?.id!==asset?.id)resetCrop();
 profile.backgroundImage=asset||null;cropOpen=!!asset
}
function ownPreviewCards(){return [...list.children].filter(n=>n.dataset.user===String(editorUser()?.id))}
function ownPreviewCard(){const cards=ownPreviewCards();return cards[cards.length-1]}
function cropEditor(g,asset){
 const box=el('div','crop-editor'),head=el('div','row crop-header');
 head.append(el('strong','','Кадрирование фона'),makeButton('Свернуть',()=>{cropOpen=false;renderControls()}));box.append(head);
 box.append(el('p','subtle','Перетаскивай рамку на оригинале или двигай изображение в нижнем окне. Приближение меняет размер выбранной области.'));
 const overviewWrap=el('div','crop-overview-wrap'),overview=el('div','crop-overview'),sourceImage=emoteNode(asset,'crop-source-img'),selection=el('div','crop-selection');
 const frame=el('div','crop-frame'),frameImage=emoteNode(asset,'crop-frame-img');
 const loading=el('p','subtle','Загрузка оригинала…');const caption=el('p','subtle','Кадр на карточке');const sliders=el('div','crop-sliders');
 overview.dataset.ready='no';overview.append(sourceImage,selection);overviewWrap.append(overview);frame.append(frameImage);
 box.append(overviewWrap,loading,caption,frame,sliders);
 const controlsByKey={};
 function slider(key,label,min,max,step){
  const c=el('div','control'),r=el('div','row'),out=el('span','readout'),input=el('input');input.type='range';input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label',label);
  r.append(el('label','',label),out);c.append(r,input);sliders.append(c);controlsByKey[key]={input,out};
  input.oninput=()=>{profile[key]=Number(input.value);sync(true)}
 }
 slider('cropZoom','Приближение',100,400,5);slider('cropX','Горизонталь',0,100,1);slider('cropY','Вертикаль',0,100,1);
 box.append(makeButton('Сбросить кадрирование',()=>{resetCrop();sync(true)}));
 box.append(el('p','subtle',profile.cropMode==='hybrid'?'Масштаб сохраняется, пока изображение закрывает карточку. Для высоких сообщений фон автоматически увеличится без пробелов.':'Оригинал не изменяется. Анимация GIF/WebP сохраняется, а кадр адаптируется к высоте каждого сообщения.'));
 g.append(box);
 let aspect=5.5;
 function sync(updateCard=false){
  const card=ownPreviewCard(),layer=card?.querySelector('.background-continuation');if(card?.clientWidth>0&&card.clientHeight>0)aspect=card.clientWidth/(layer?.clientHeight||card.clientHeight);
  frame.style.aspectRatio=String(aspect);applyBackgroundCrop(frameImage,{...profile,backgroundImage:asset});
  for(const [key,{input,out}] of Object.entries(controlsByKey)){input.value=profile[key];out.textContent=profile[key]+'%'}
  if(sourceImage.naturalWidth>0&&sourceImage.naturalHeight>0){
   const r=cropGeometry(sourceImage.naturalWidth,sourceImage.naturalHeight,aspect,profile);
   selection.style.left=r.left*100+'%';selection.style.top=r.top*100+'%';selection.style.width=r.width*100+'%';selection.style.height=r.height*100+'%';overview.dataset.ready='yes';loading.hidden=true
  }
  if(updateCard)for(const card of ownPreviewCards()){const bg=card.querySelector('.card-bg');if(bg)applyBackgroundCrop(bg,{...profile,backgroundImage:asset})}
 }
 sourceImage.addEventListener('load',()=>sync());
 sourceImage.addEventListener('error',()=>{if(sourceImage.dataset.assetState==='error'){loading.hidden=false;loading.textContent='Не удалось загрузить оригинал. Попробуй обновить страницу.'}});
 // The full-image overview controls the actual crop rectangle. Click outside
 // the rectangle to center it at that point, then drag it freely.
 let grab=null,pan=null;
 function point(event,element){const r=element.getBoundingClientRect();return {x:(event.clientX-r.left)/r.width,y:(event.clientY-r.top)/r.height}}
 overview.addEventListener('pointerdown',event=>{
  if(event.button!==0||!sourceImage.naturalWidth)return;event.preventDefault();
  const r=cropGeometry(sourceImage.naturalWidth,sourceImage.naturalHeight,aspect,profile),q=point(event,overview);
  const inside=q.x>=r.left&&q.x<=r.left+r.width&&q.y>=r.top&&q.y<=r.top+r.height;
  grab={id:event.pointerId,dx:inside?q.x-r.left:r.width/2,dy:inside?q.y-r.top:r.height/2};
  overview.setPointerCapture?.(event.pointerId);Object.assign(profile,cropFocusFromRect(q.x-grab.dx,q.y-grab.dy,r,profile));sync(true)
 });
 overview.addEventListener('pointermove',event=>{if(!grab||event.pointerId!==grab.id)return;const q=point(event,overview),r=cropGeometry(sourceImage.naturalWidth,sourceImage.naturalHeight,aspect,profile);Object.assign(profile,cropFocusFromRect(q.x-grab.dx,q.y-grab.dy,r,profile));sync(true)});
 // Drag the cropped preview as if moving the image under a fixed frame.
 frame.addEventListener('pointerdown',event=>{
  if(event.button!==0||!sourceImage.naturalWidth)return;event.preventDefault();
  pan={id:event.pointerId,start:point(event,frame),rect:cropGeometry(sourceImage.naturalWidth,sourceImage.naturalHeight,aspect,profile)};frame.setPointerCapture?.(event.pointerId)
 });
 frame.addEventListener('pointermove',event=>{if(!pan||event.pointerId!==pan.id)return;const q=point(event,frame),r=pan.rect;Object.assign(profile,cropFocusFromRect(r.left-(q.x-pan.start.x)*r.width,r.top-(q.y-pan.start.y)*r.height,r,profile));sync(true)});
 for(const [element,end] of [[overview,()=>grab=null],[frame,()=>pan=null]])for(const name of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(name,end);
 frame.addEventListener('wheel',event=>{if(!event.ctrlKey)return;event.preventDefault();profile.cropZoom=Math.max(100,Math.min(400,profile.cropZoom+(event.deltaY<0?5:-5)));sync(true)},{passive:false});
 cropRefresh=()=>sync(false);sync()
}
function personalSettings(){let g=addGroup('Фон карточки');check(g,profile,'accentEnabled','Акцент карточки',renderControls);if(profile.accentEnabled)colorInput(g,profile,'color','Цвет акцента');
 select(g,profile,'background','Тип фона',[['onyx','Onyx · как раньше'],['solid','Однотонный'],['gradient','Градиент'],['image','Изображение / анимация']],renderControls);
 if(profile.background!=='onyx')colorInput(g,profile,'bgColor',profile.background==='gradient'?'Первый цвет':'Цвет фона');
 if(profile.background==='gradient')colorInput(g,profile,'bgColor2','Второй цвет');
 if(profile.background==='image'){
  const imageBox=el('div','control'),picker=el('select');picker.setAttribute('aria-label','Изображение фона');let empty=el('option','','Выбрать файл…');empty.value='';picker.append(empty);for(const a of catalog.filter(x=>x.source==='upload')){const opt=el('option','',a.name+(a.status==='pending'?' · на проверке':''));opt.value=a.id;picker.append(opt)}picker.value=profile.backgroundImage?.id||'';picker.onchange=()=>{chooseBackground(catalog.find(a=>a.source==='upload'&&a.id===picker.value)||null);renderControls();preview()};imageBox.append(el('label','','Изображение фона'),picker);g.append(imageBox);
  g.append(uploadControl('Загрузить фон',async a=>{chooseBackground(a);renderControls();preview()},'background'));
  select(g,profile,'cropMode','Масштаб фона',[['adaptive','Адаптивный (как раньше)'],['hybrid','Гибридный — стабильный масштаб']],renderControls);
  const bg=currentBackground();if(bg){
   check(g,profile,'continuousBackground','Продолжать фон в серии сообщений');
   g.append(el('p','subtle','Если зритель пишет несколько сообщений подряд, изображение становится общим для всей серии. Карточки остаются раздельными; другой автор начинает новую серию.'));
   const series=el('div','row source-bar');function previewSeries(mixed){
    const sample=(text)=>({...demoMessages[0],id:'series-'+(++msgCounter),previewEditor:true,text});
    messages=[sample('Первое сообщение'),sample('Второе сообщение немного длиннее, чтобы проверить общий фон.'),sample('Третье сообщение!')];
    if(mixed)messages.splice(1,0,{...demoMessages[1],userId:'preview-other',name:'Другой зритель',id:'series-other-'+(++msgCounter),previewOther:true,text:'А это сообщение другого автора'});
    preview()
   }
   series.append(makeButton('Серия из 3 сообщений',()=>previewSeries(false)),makeButton('С другим автором',()=>previewSeries(true)));g.append(series);
   const test=el('div','row source-bar');const addTest=text=>{messages.push({...demoMessages[0],id:'crop-test-'+(++msgCounter),text});preview()};
   test.append(makeButton('Короткое сообщение',()=>addTest('Вот так выглядит мой фон!')),makeButton('Длинное сообщение',()=>addTest('Проверяем, как выглядит фон на длинной карточке. Изображение должно сохранять одинаковый масштаб, пока оно полностью закрывает сообщение. Если текста становится больше, фон немного увеличивается, чтобы по краям не было пустого места.')));
   g.append(test);
  }
  if(bg){if(cropOpen)cropEditor(g,bg);else g.append(makeButton('Кадрировать фон',()=>{cropOpen=true;renderControls();preview()}))}
  range(g,profile,'bgOpacity','Яркость изображения',5,100,'%');
 }
 g=addGroup('Узор из эмоций');
 const presets=el('div','source-bar');
 for(const [name,value] of [
  ['Шашки',{layout:'checker',motion:'none',visualEffect:'none',rotation:0,density:6}],
  ['Волна',{layout:'wave',motion:'wave',visualEffect:'glow',rotation:0,density:7,motionAmplitude:8}],
  ['Неон',{layout:'grid',motion:'pulse',visualEffect:'neon',rotation:0,density:5}],
  ['Дождь',{layout:'scatter',motion:'rain',visualEffect:'none',rotation:-10,density:6,motionAmplitude:16}],
  ['Каскад вниз',{layout:'centerline',motion:'cascadeDiagonalDown',visualEffect:'none',rotation:0,density:8,motionAmplitude:18}],
  ['Каскад вверх',{layout:'centerline',motion:'cascadeUp',visualEffect:'none',rotation:0,density:8,motionAmplitude:18}],
  ['Орбита',{layout:'ring',motion:'orbit',visualEffect:'shadow',rotation:0,density:6,motionAmplitude:8}],
  ['Углы',{layout:'cornerClusters',motion:'float',visualEffect:'none',rotation:0,density:4,motionAmplitude:8}]
 ])presets.append(makeButton(name,()=>{Object.assign(profile,{motionPhase:'stagger',motionReverse:false},value);renderControls();preview()}));
 g.append(el('label','','Готовые комбинации'),presets);
 select(g,profile,'layout','Расположение',PATTERN_LAYOUTS);
 range(g,profile,'rotation','Наклон',-45,45,'°');range(g,profile,'opacity','Прозрачность узора',0,80,'%');range(g,profile,'size','Размер эмоций на фоне',12,48,' px');range(g,profile,'density','Плотность узора',2,10);
 select(g,profile,'motion','Движение',PATTERN_MOTIONS,renderControls);
 select(g,profile,'visualEffect','Визуальный эффект',PATTERN_EFFECTS,renderControls);
 if(profile.motion!=='none'||profile.visualEffect==='rainbow'){
  select(g,profile,'motionPhase','Синхронизация',PATTERN_PHASES,CASCADE_MOTIONS.includes(profile.motion)?renderControls:undefined);
  range(g,profile,'speed','Длительность цикла',1,20,' с',.5);
 }
 if(['float','drift','bounce','wave','orbit','shake','rain','rise','roll',...CASCADE_MOTIONS].includes(profile.motion))range(g,profile,'motionAmplitude','Размах перемещения',0,24,' px');
 if(profile.motion!=='none'&&(!CASCADE_MOTIONS.includes(profile.motion)||profile.motionPhase==='stagger'))check(g,profile,'motionReverse',CASCADE_MOTIONS.includes(profile.motion)?'Порядок слева направо':'Обратное движение');
 let e=addGroup('Эмоции для фона');storageUsage(e);e.append(el('p','subtle','Выбери до 6 эмоций. Обычные эмоции в сообщениях от этого не изменятся.'));const chosenBox=el('div','chosen'),sourceBar=el('div','source-bar'),search=el('input'),grid=el('div','catalog'),searchWrap=el('div','control');search.type='search';search.placeholder='Поиск по названию';searchWrap.append(search);e.append(chosenBox,sourceBar,searchWrap,grid);function tile(item,selected,fn){let b=makeButton('',fn,'emote-tile'+(selected?' selected':''));let icon=emoteNode(item,'tile-icon');if(icon)b.append(icon);b.append(el('span','tile-name',item.name||item.id));b.title=(item.name||item.id)+(item.status?' · '+item.status:'');return b}function isChosen(item){return chosen.some(c=>c.id===item.id&&c.source===item.source)}function draw(){chosenBox.replaceChildren();if(!chosen.length)chosenBox.append(el('p','subtle','Ничего не выбрано'));for(const item of activeEmotes())chosenBox.append(tile(item,true,()=>{chosen=chosen.filter(c=>c.id!==item.id||c.source!==item.source);draw();preview()}));sourceBar.replaceChildren();for(const [v,t] of [['all','Все'],['twitch','Twitch'],['7tv','7TV'],['upload',editTarget?'Файлы пользователя':'Мои файлы'],...(bootstrap.demo?[['demo','Демо']]:[])])sourceBar.append(makeButton(t,()=>{source=v;draw()},source===v?'active':''));const items=catalog.filter(i=>(i.source!=='upload'||(i.canBeEmote!==false&&(!i.byteSize||i.byteSize<=10*1024*1024)))&&(source==='all'||i.source===source)&&String(i.name||i.id).toLowerCase().includes(search.value.trim().toLowerCase()));grid.replaceChildren();if(!items.length)grid.append(el('p','subtle','Нет подходящих эмоций'));for(const item of items.slice(0,120))grid.append(tile(item,isChosen(item),()=>{if(isChosen(item))chosen=chosen.filter(c=>c.id!==item.id||c.source!==item.source);else if(chosen.length>=6)throw Error('Максимум 6 эмоций');else chosen.push(item);draw();preview()}))}search.oninput=draw;draw();e.append(uploadControl('Загрузить эмоцию',async a=>{if(chosen.length<6)chosen.push(a);source='upload';renderControls();preview()}));const ownFiles=el('div','group');function drawOwnFiles(){ownFiles.replaceChildren();let files=catalog.filter(i=>i.source==='upload');if(files.length)ownFiles.append(el('h3','',editTarget?'Файлы пользователя':'Мои файлы'));for(const item of files){let row=el('div','moderation-row'),meta=el('div','meta');let icon=emoteNode(item,'tile-icon');if(icon)row.append(icon);meta.append(el('strong','',item.name),el('p','',(item.status==='pending'?'Ожидает проверки':'Одобрено')+(item.byteSize?' · '+byteLabel(item.byteSize):'')));row.append(meta,makeButton('Удалить',async()=>{if(!confirm('Удалить эту эмоцию из сервиса?'))return;const deleted=await api((editTarget?'/api/admin/assets/':'/api/assets/')+item.id,{method:'DELETE'});if(deleted.storage)editorState().storage=deleted.storage;catalog=catalog.filter(x=>x.id!==item.id||x.source!==item.source);chosen=chosen.filter(x=>x.id!==item.id||x.source!==item.source);if(profile.backgroundImage?.id===item.id){profile.backgroundImage=null;resetCrop();cropOpen=false}renderControls();preview()}));ownFiles.append(row)}}e.append(ownFiles);drawOwnFiles();const hint=el('p','subtle','В эфир попадут только одобренные файлы, если владелец включил проверку.');e.append(hint);if(!bootstrap.demo){const imp=el('div','control');let id=el('input');id.type='text';id.placeholder='ID эмоции 7TV';imp.append(id,makeButton('Добавить 7TV по ID',async()=>{const {emote}=await api('/api/7tv?id='+encodeURIComponent(id.value.trim()));if(!catalog.some(e=>e.source===emote.source&&e.id===emote.id))catalog.push(emote);if(chosen.length<6&&!isChosen(emote))chosen.push(emote);draw();preview()}));e.append(imp)}saveButtons(()=>{profile={...DEFAULT_PROFILE};chosen=[];renderControls();preview()},async()=>{profile.emotes=chosen;const p=await api(editTarget?targetPath()+'/profile':'/api/profile',{method:'PUT',body:profile});profile=p.profile;announce('Персонализация сохранена. OBS обновится автоматически.',true);await refreshState();renderControls();preview()})}
function moderation(){const g=addGroup('Загруженные файлы');storageUsage(g,true);
 if(state.storage?.mode==='s3'&&state.storage.legacyCount){
  const migrate=makeButton('Перенести '+state.storage.legacyCount+' старых файлов в S3',async()=>{
   if(!confirm('Перенести старые изображения в S3? Будет проверена каждая копия; ссылки и настройки останутся прежними.'))return;
   migrate.disabled=true;
   try{
    let count=0;while(true){
     const result=await api('/api/admin/media/migrate',{method:'POST'});state.storage=result.storage;
     if(result.done)break;count++;migrate.textContent='Перенесено: '+count+' · осталось '+result.storage.legacyCount;
    }
    await refreshState();renderControls();preview();announce('Старые изображения перенесены в S3.',true)
   }catch(error){await refreshState();renderControls();preview();throw error}finally{migrate.disabled=false}
  });
  g.append(migrate)
 }
g.append(el('p','subtle','Одобри или удали изображения, которые будут видны в эфире.'));const assets=state.adminAssets||[],scroll=el('div','scroll-list moderation-files');scroll.setAttribute('aria-label','Загруженные файлы');scroll.tabIndex=0;g.append(scroll);if(!assets.length)scroll.append(el('div','empty','Пока нет загруженных файлов'));for(const a of assets){let row=el('div','moderation-row'),img=emoteNode(a,'tile-icon'),meta=el('div','meta');if(img)row.append(img);meta.append(el('strong','',a.name),el('p','',`${a.ownerName||a.ownerId} · ${a.status==='pending'?'Ожидает проверки':'Одобрено'}${a.byteSize?' · '+byteLabel(a.byteSize):''}${a.storage?' · '+a.storage.toUpperCase():''}`));row.append(meta);if(a.status==='pending')row.append(makeButton('Одобрить',async()=>{const top=scroll.scrollTop;await api('/api/admin/assets/'+a.id,{method:'PUT',body:{status:'approved'}});await refreshState();renderControls();const next=$('.moderation-files');if(next)next.scrollTop=top;preview()}));row.append(makeButton('Удалить',async()=>{if(!confirm('Удалить файл из всех фонов?'))return;const top=scroll.scrollTop;await api('/api/admin/assets/'+a.id,{method:'DELETE'});await refreshState();renderControls();const next=$('.moderation-files');if(next)next.scrollTop=top;preview()}));scroll.append(row)}let p=addGroup('Персональные карточки');const profilesScroll=el('div','scroll-list');p.append(profilesScroll);for(const u of state.adminProfiles||[]){let row=el('div','moderation-row'),meta=el('div','meta');meta.append(el('strong','',u.name),el('p','',u.id));row.append(meta,makeButton('Редактировать',()=>openTarget(u)),makeButton('Сбросить',async()=>{if(!confirm('Сбросить персонализацию этого зрителя?'))return;await api('/api/admin/profiles/'+u.id,{method:'DELETE'});await refreshState();renderControls();preview()}));profilesScroll.append(row)}if(!state.adminProfiles?.length)p.append(el('div','empty','Нет сохранённых персональных карточек'))}
function loadEditor(data){profile={...DEFAULT_PROFILE,...data.profile};catalog=[...(data.catalog||[]),...(data.assets||[])];for(const e of profile.emotes||[])if(e.url&&!catalog.some(x=>x.source===e.source&&x.id===e.id))catalog.push(e);chosen=profile.emotes||[]}
async function loadDirectory(){directoryBusy=true;directoryWarning='';renderControls();try{const result=await api('/api/admin/users');managedUsers=result.users;directoryWarning=result.warning||''}catch(e){directoryWarning=e.message}finally{directoryBusy=false;if(currentTab==='users'&&!editTarget)renderControls()}}
async function openTarget(u){
 const from=currentTab,sessionUser=user?.id;const target=await api('/api/admin/users/'+encodeURIComponent(u.id)+'/profile');
 if(user?.id!==sessionUser||currentTab!==from)return;currentTab='users';editTarget=target.user;targetState=target;cropOpen=false;source='all';loadEditor(target);renderControls();preview()
}
function adminUsers(){
 if(editTarget){
  const g=addGroup('Карточка пользователя');g.append(makeButton('← К списку пользователей',()=>setTab('users',true)));
  const info=el('div','target-info');info.append(el('strong','',editTarget.name),el('p','subtle','@'+editTarget.login+' · '+roleLabel(editTarget.role)));g.append(info);
  g.append(el('p','subtle','Назначенный дизайн виден в OBS и без VIP. Роль Twitch не меняется. VIP и модераторы могут редактировать эту карточку сами.'));
  if(targetState.hasProfile)g.append(makeButton('Удалить персональный дизайн',async()=>{if(!confirm('Вернуть обычную карточку для '+editTarget.name+'? Загруженные файлы сохранятся.'))return;await api('/api/admin/profiles/'+editTarget.id,{method:'DELETE'});await refreshState();renderControls();preview();announce('Дизайн сброшен.',true)}));
  personalSettings();return
 }
 const g=addGroup('Пользователи');g.append(el('p','subtle','Выбери зрителя из списка или найди любого пользователя по точному нику Twitch.'));
 const search=el('input');search.type='search';search.placeholder='Twitch-ник';search.value=directoryQuery;search.setAttribute('aria-label','Поиск пользователя');
 const bar=el('div','control user-search'),items=el('div','scroll-list user-list');
 async function lookup(){const login=search.value.trim();if(!login)throw Error('Введи полный ник Twitch');const result=await api('/api/admin/users?login='+encodeURIComponent(login));for(const u of result.users){managedUsers=managedUsers.filter(x=>x.id!==u.id);managedUsers.unshift(u)}directoryQuery=login;draw()}
 bar.append(search,makeButton('Найти в Twitch',lookup));g.append(bar);g.append(makeButton('Обновить список',loadDirectory));if(directoryWarning)g.append(el('p','subtle',directoryWarning));g.append(items);
 function draw(){items.replaceChildren();if(directoryBusy){items.append(el('p','subtle','Загрузка списка…'));return}const q=search.value.trim().replace(/^@/,'').toLowerCase(),found=managedUsers.filter(u=>!q||[u.name,u.login,u.id].some(x=>String(x||'').toLowerCase().includes(q)));if(!found.length)items.append(el('div','empty','Нет совпадений. Найди зрителя по точному нику Twitch.'));for(const u of found){const row=el('div','moderation-row'),meta=el('div','meta');meta.append(el('strong','',u.name),el('p','','@'+(u.login||u.name)+' · '+roleLabel(u.role)+(u.hasProfile?' · '+(u.ownerAssigned?'Назначен владельцем':'Есть дизайн'):'')));row.append(meta,makeButton('Редактировать',()=>openTarget(u)));items.append(row)}}
 search.oninput=()=>{directoryQuery=search.value;draw()};search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup().catch(err)}};draw()
}
function renderControls(){cropRefresh=null;controls.replaceChildren();if(currentTab==='settings')adminSettings();else if(currentTab==='moderation')moderation();else if(currentTab==='users')adminUsers();else personalSettings();document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===currentTab))}
async function refreshState(){state=await api('/api/state');settings=cleanSettings(state.settings);if(editTarget){targetState=await api(targetPath()+'/profile');editTarget=targetState.user}loadEditor(editorState())}
async function setTab(tab,back=false){if(tab===currentTab&&!back&&!editTarget){renderControls();preview();return}if(editTarget){editTarget=null;targetState=null;loadEditor(state);cropOpen=false;source='all'}currentTab=tab;renderControls();preview();if(tab==='users')await loadDirectory()}
async function overlayUrl(){const d=await api('/api/admin/overlay');return new URL('overlay.html?v=033',location.href).href+'#key='+encodeURIComponent(d.key)}$('#copyOverlay').onclick=async()=>{try{const url=await overlayUrl();try{await navigator.clipboard.writeText(url);announce('Ссылка OBS скопирована.',true)}catch{prompt('Скопируй ссылку OBS',url)}}catch(e){err(e)}};$('#openOverlay').onclick=async()=>{try{window.open(await overlayUrl(),'_blank','noopener')}catch(e){err(e)}};$('#copyDebug').onclick=async()=>{try{const url=(await overlayUrl())+'&debug=1';try{await navigator.clipboard.writeText(url);announce('Диагностическая ссылка скопирована. Вставь её временно в OBS.',true)}catch{prompt('Скопируй ссылку диагностики',url)}}catch(e){err(e)}};$('#testLive').onclick=async()=>{try{if(!confirm('Показать тестовое сообщение в OBS? В чат Twitch оно не отправится.'))return;await api('/api/admin/test-message',{method:'POST'});announce('Тест отправлен в OBS.',true)}catch(e){err(e)}};$('#connectTwitch').onclick=async()=>{try{let d=await api('/api/admin/connect',{method:'POST'});$('#liveStatus').textContent=d.message;await refreshState();preview();announce(d.message,true)}catch(e){err(e)}};$('#demoSend').onclick=async()=>{try{await api('/api/demo/message',{method:'POST',body:{role:['vip','mod','viewer'][msgCounter++%3]}});announce('Тестовое сообщение отправлено в виджет.',true)}catch(e){err(e)}};
async function loginView(){user=null;editTarget=null;targetState=null;managedUsers=[];directoryQuery='';currentTab='personal';$('#studio').hidden=true;$('#login').hidden=false;$('#session').replaceChildren();const a=$('#loginActions');a.replaceChildren();$('#login h1').textContent='Оформление чата';$('#login p').textContent='Войди через Twitch, чтобы настроить свою карточку. Персонализация доступна VIP и модераторам канала.';if(bootstrap.demo){for(const [r,t] of [['admin','Тест: администратор'],['vip','Тест: VIP'],['mod','Тест: модератор']])a.append(makeButton(t,async()=>{let d=await api('/api/demo/login',{method:'POST',auth:false,body:{role:r}});setToken(d.token);await openStudio()},r==='admin'?'primary':''))}else{a.append(makeButton('Войти через Twitch',()=>location.assign(apiBase+'/auth/start?mode=viewer'),'primary'),makeButton('Вход владельца канала',()=>location.assign(apiBase+'/auth/start?mode=admin')))}}async function openStudio(){user=(await api('/api/me')).user;await refreshState();$('#login').hidden=true;$('#studio').hidden=false;$('#session').replaceChildren(el('span','role',user.name+' · '+({admin:'Владелец',vip:'VIP',mod:'Модератор',viewer:'Зритель'}[user.role]||user.role)),makeButton('Выйти',async()=>{try{await api('/api/logout',{method:'POST'})}finally{setToken('');await loginView()}}));if(user.role==='viewer'){$('#studio').hidden=true;$('#login').hidden=false;$('#loginActions').replaceChildren();$('#login h1').textContent='Персонализация недоступна';$('#login p').textContent='Эта функция доступна VIP и модераторам канала.';return}$('#pageTitle').textContent=user.role==='admin'?'Студия чата':'Моя карточка';$('#pageSubtitle').textContent=user.role==='admin'?'Общие настройки, персонализация и подключение OBS.':'Настрой свой фон — изменения появятся на стриме.';let nav=$('#tabs');nav.replaceChildren();for(const [tab,t] of (user.role==='admin'?[['settings','Оформление'],['personal','Моя карточка'],['moderation','Модерация'],['users','Пользователи']]:[['personal','Персонализация']])){let b=makeButton(t,()=>setTab(tab));b.dataset.tab=tab;nav.append(b)}$('#livePanel').hidden=user.role!=='admin';$('#connectTwitch').hidden=bootstrap.demo;$('#demoSend').hidden=!bootstrap.demo;$('#testLive').hidden=bootstrap.demo;$('#copyDebug').hidden=false;$('#liveStatus').textContent=bootstrap.demo?'Демонстрационный режим, без подключения Twitch.':'Worker: '+(bootstrap.version||'старая версия — обнови через wrangler deploy')+'. Подключи Twitch при необходимости.';await setTab(user.role==='admin'?'settings':'personal');updateScene()}
async function init(){try{const h=new URLSearchParams(location.hash.slice(1));if(h.get('session')){setToken(h.get('session'));history.replaceState(null,'',location.pathname+location.search)}if(h.get('error')){announce(h.get('error'));history.replaceState(null,'',location.pathname+location.search)}bootstrap=await api('/api/bootstrap',{auth:false});$('#previewToggle').hidden=!bootstrap.scene;if(token()){try{await openStudio();return}catch(e){setToken('');err(e)}}await loginView()}catch(e){err(e);$('#login').hidden=false;$('#login h1').textContent='Сервер пока не подключён';$('#login p').textContent='Запусти локальный тестовый сервер или укажи адрес Cloudflare Worker в config.js.'}}
init();
