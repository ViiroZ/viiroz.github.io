// Public, local dialog: no Twitch session or tracker is needed for installation.
const openButton=document.getElementById('hubExtensionOpen');
const closeButton=document.getElementById('hubExtensionClose');
const dialog=document.getElementById('hubExtensionDialog');
if(openButton&&closeButton&&dialog){
 openButton.addEventListener('click',()=>{if(!dialog.open)dialog.showModal()});
 closeButton.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()
 });
 dialog.addEventListener('close',()=>openButton.focus());
}
