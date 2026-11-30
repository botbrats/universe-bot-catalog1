const statusNode=document.getElementById("status"),draftNode=document.getElementById("drafts");
let drafts=[], preparedInquiries=[];
const ARCHIVE_KEY="candy-workday-archives-v1";
function archives(){try{return JSON.parse(localStorage.getItem(ARCHIVE_KEY)||"[]")}catch{return []}}
function archivedThreadIds(){return new Set(archives().flatMap(a=>a.threadIds||[]))}
function archivedDraftIds(){return new Set(archives().flatMap(a=>a.draftIds||[]))}

document.getElementById("sign-out").onclick=async()=>{try{const r=await fetch("/api/email/logout",{method:"POST"});if(!r.ok)throw new Error("Could not sign out.");drafts=[];preparedInquiries=[];render();document.getElementById("compose").reset();status("Signed out.")}catch(e){status(e.message)}};
async function api(path="",method="GET",body) {
 const r=await fetch("/api/email/drafts"+path,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const data=await r.json();if(!r.ok)throw new Error(data.error||"Email service unavailable.");return data;
}
function status(text){statusNode.textContent=text}
async function gmailApi(path) {
 const r=await fetch(path,{headers:{"Accept":"application/json"}});
 const data=await r.json();if(!r.ok)throw new Error(data.error||"Gmail is unavailable.");return data;
}
const inboxNode=document.getElementById("inbox-list"),threadNode=document.getElementById("thread-view"),inboxStatus=document.getElementById("inbox-status");
function inboxMessage(text){inboxStatus.textContent=text}
window.candyLoadedThreadIds=[];
async function loadInbox(){
 inboxMessage("Loading Gmail inbox…");inboxNode.replaceChildren();threadNode.replaceChildren();
 try{
  const data=await gmailApi("/api/email/inbox?maxResults=25&q=in:inbox");
  window.candyLoadedThreadIds=(data.messages||[]).filter(m=>!archivedThreadIds().has(m.threadId)).map(m=>m.threadId);
  for(const m of (data.messages||[]).filter(m=>!archivedThreadIds().has(m.threadId))){
   const row=document.createElement("article"),title=document.createElement("strong"),meta=document.createElement("p"),snippet=document.createElement("p"),open=document.createElement("button");
   title.textContent=m.subject;meta.textContent=(m.from||"Unknown sender")+" · "+(m.date||"");
   snippet.textContent=m.snippet||"";open.textContent="Open conversation";open.onclick=()=>openThread(m.threadId);
   row.append(title,meta,snippet,open);inboxNode.append(row);
  }
  inboxMessage((data.messages||[]).length+" inbox messages loaded. Messages are displayed as text; opening or reading does not send anything.");
 }catch(e){inboxMessage(e.message)}
}
function addressFromHeader(value){
 const angle=value.match(/<([^<>]+)>/);const candidate=angle?angle[1]:value;
 const email=candidate.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
 return email?email[0]:"";
}
async function openThread(threadId){
 threadNode.replaceChildren();inboxMessage("Loading conversation…");
 try{
  const data=await gmailApi("/api/email/thread/"+encodeURIComponent(threadId));
  for(const m of data.messages||[]){
   const article=document.createElement("article"),heading=document.createElement("h3"),meta=document.createElement("p"),body=document.createElement("pre");
   heading.textContent=m.subject;meta.textContent="From: "+m.from+"\nTo: "+m.to+"\nDate: "+m.date;
   body.textContent=m.body||"(No plain-text message body was available.)";
   article.append(heading,meta,body);threadNode.append(article);
  }
  const latest=(data.messages||[]).at(-1);
  if(latest){
   const reply=document.createElement("button");reply.textContent="Draft a reply";
   reply.onclick=()=>{
    const form=document.getElementById("compose");
    const recipient=addressFromHeader(latest.replyTo||latest.from);
    if(!recipient){status("Could not identify a reply address. Enter the recipient manually.");form.elements.to.value="";}
    else form.elements.to.value=recipient;
    form.elements.subject.value=/^re:/i.test(latest.subject)?latest.subject:"Re: "+latest.subject;
    form.elements.body.value="";
    form.elements.threadId.value=data.threadId||threadId;
    form.elements.inReplyTo.value=latest.messageId||"";
    form.elements.references.value=[latest.references,latest.messageId].filter(Boolean).join(" ").trim();
    delete form.dataset.id;delete form.dataset.revision;
    form.scrollIntoView({behavior:"smooth"});
    status("Reply prepared as a draft. Review it, save it, then approve and send separately.");
   };
   threadNode.append(reply);
  }
  inboxMessage("Conversation opened. No message was sent.");
 }catch(e){inboxMessage(e.message)}
}
document.getElementById("refresh-inbox").onclick=loadInbox;
async function reload(message="Drafts and delivery log loaded."){const data=await api();drafts=(data.drafts||[]).filter(d=>!archivedDraftIds().has(d.id));render();status(message)}
function render(){
 draftNode.replaceChildren();
 for(const d of drafts){
  const a=document.createElement("article"),title=document.createElement("h2"),to=document.createElement("p"),body=document.createElement("pre"),state=document.createElement("p");
  title.textContent=d.subject;to.textContent="To: "+(d.to||"Recipient not supplied");body.textContent=d.body;
  if(d.status==="sent")state.textContent=(d.provider==="gmail"?"Gmail accepted":"Zoho accepted")+" · Message ID "+d.messageId;
  else if(d.status==="draft"&&!d.to){state.textContent="Recipient needed before approval and sending.";state.className="needs"}
  else if(d.status==="draft")state.textContent="Saved draft — review before approving";
  else if(d.status==="approved")state.textContent="Approved — ready for your separate Send action";
  else state.textContent=d.notice||"Submission in progress or interrupted. Check the connected mailbox Sent folder before resending.";
  a.append(title,to,body,state);
  if(d.status==="draft"||d.status==="approved"){
   const edit=document.createElement("button");
   edit.textContent=d.status==="approved"?"Edit (approval will reset)":"Review / edit";edit.onclick=()=>{const f=document.getElementById("compose");f.elements.to.value=d.to||"";f.elements.subject.value=d.subject;f.elements.body.value=d.body;f.dataset.id=d.id;f.dataset.revision=d.revision;f.scrollIntoView({behavior:"smooth"})};
   a.append(edit);
   if(d.to&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(d.to)){
    const action=document.createElement("button");
    action.textContent=d.status==="approved"?"Send":"Approve";
    action.onclick=async()=>{
     if(d.status==="draft"){
      if(!window.confirm("Approve this exact email for a separate Send step?\\n\\nTo: "+d.to+"\\nSubject: "+d.subject+"\\n\\nThis will NOT send it."))return;
      action.disabled=true;
      try{await api("/"+d.id+"/approve","POST",{revision:d.revision});await reload("Approved only. Review the message, then press Send when ready.");}
      catch(e){status(e.message);action.disabled=false}
     }else{
      if(!window.confirm("Send this approved email now using your connected mailbox?\\n\\nTo: "+d.to+"\\nSubject: "+d.subject))return;
      action.disabled=true;
      try{await api("/"+d.id+"/send","POST",{revision:d.revision});await reload("Send request processed. Check provider status below.");}
      catch(e){status(e.message);action.disabled=false}
     }
    };
    a.append(action);
   }
  }
  draftNode.append(a);
 }
}
document.getElementById("compose").onsubmit=async e=>{
 e.preventDefault();const f=e.target,button=f.querySelector("button");button.disabled=true;
 try{const body=Object.fromEntries(new FormData(f));if(f.dataset.id)body.revision=Number(f.dataset.revision);
 await api(f.dataset.id?"/"+f.dataset.id:"",f.dataset.id?"PUT":"POST",body);f.reset();delete f.dataset.id;delete f.dataset.revision;await reload("Draft saved.")}catch(e){status(e.message)}finally{button.disabled=false}
};
document.getElementById("inquiry-file").onchange=async e=>{
 try{
  const file=e.target.files[0];if(!file||file.size>300000)throw new Error("Choose a prepared inquiry JSON file below 300 KB.");
  const data=JSON.parse(await file.text());
  if(!Array.isArray(data)||data.length<1||data.length>10||data.some(x=>typeof x.subject!=="string"||typeof x.body!=="string"))throw new Error("Choose a batch containing 1–10 inquiries with subject and body fields.");
  preparedInquiries=data.map(x=>({to:typeof x.to==="string"?x.to:"",subject:x.subject,body:x.body}));
  status(preparedInquiries.length+" inquiries loaded locally. Nothing has been saved or sent yet. Click Import to save drafts.");
 }catch(err){preparedInquiries=[];status(err.message)}
};
document.getElementById("load-ten").onclick=async e=>{
 if(!preparedInquiries.length){status("Choose a prepared inquiry JSON file first.");return}
 e.target.disabled=true;
 try{
  let saved=0;const importedIds=[];
  for(const d of preparedInquiries){const result=await api("","POST",d);if(result.draft?.id)importedIds.push(result.draft.id);saved++}
  // If an imported inquiry already exists in the queue, restore it from the local workday archive.
  const imported=new Set(importedIds);
  if(imported.size){
   const savedArchives=archives().map(a=>({...a,draftIds:(a.draftIds||[]).filter(id=>!imported.has(id))}));
   localStorage.setItem(ARCHIVE_KEY,JSON.stringify(savedArchives));
  }
  await reload(saved+" drafts imported into the private queue. Nothing was sent. Review each message and approve individually.");
  preparedInquiries=[];
  document.getElementById("inquiry-file").value="";
 }catch(e){status("Import stopped: "+e.message+" Already imported drafts remain saved; retrying identical drafts will not create duplicates.")}finally{e.target.disabled=false}
};
reload().catch(e=>status(e.message));
document.getElementById("start-workday").onclick=async()=>{
 if(!window.confirm("Save this workday to the archive and start a clean workspace? Nothing will be deleted from Gmail, and no email will be sent."))return;
 const button=document.getElementById("start-workday");button.disabled=true;
 try{
  const entry={
   id:crypto.randomUUID(),savedAt:new Date().toISOString(),
   inbox:[...inboxNode.querySelectorAll("article")].map(a=>a.innerText),
   thread:threadNode.innerText||"",
   drafts:drafts.map(d=>({...d})),
   compose:Object.fromEntries(new FormData(document.getElementById("compose"))),
   preparedInquiries:preparedInquiries.map(x=>({...x})),
   threadIds:window.candyLoadedThreadIds||[],
   draftIds:drafts.map(d=>d.id)
  };
  const saved=archives();saved.unshift(entry);
  localStorage.setItem(ARCHIVE_KEY,JSON.stringify(saved));
  drafts=[];preparedInquiries=[];render();
  inboxNode.replaceChildren();threadNode.replaceChildren();
  document.getElementById("inquiry-file").value="";
  const form=document.getElementById("compose");form.reset();delete form.dataset.id;delete form.dataset.revision;
  inboxMessage("New workday started. Previously archived inbox conversations will stay out of this workspace.");
  status("Workday saved to Archive. Your workspace is clear.");
 }catch(e){status("Could not archive this workday: "+e.message)}
 finally{button.disabled=false}
};
document.getElementById("clear-all").onclick=()=>{
 if(!window.confirm("Clear the current unsaved import selection and compose fields? Saved drafts and sent emails will not be deleted."))return;
 preparedInquiries=[];
 const file=document.getElementById("inquiry-file");
 if(file)file.value="";
 const form=document.getElementById("compose");
 if(form){form.reset();delete form.dataset.id;delete form.dataset.revision;}
 status("Unsaved inputs cleared. Saved drafts and sent emails were not changed.");
};
