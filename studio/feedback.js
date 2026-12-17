// Keep drafts on this page only. No submission or upload without a user action.
let feedbackDraft='';
bind('feedback',()=>{
 pause();$('video').pause();
 const where=tab==='train'?`${courses[course][0]} · ${bpm} BPM`:document.querySelector('#tabs .on').textContent;
 dialog('提建议',`<p>刚才在练 <strong id="feedbackWhere"></strong>。哪一步最有帮助？哪里没看懂，或者用起来不顺手？</p>
  <textarea id="suggestion" rows="4" maxlength="500" aria-label="试用建议" placeholder="比如：并步时，我看不出哪只脚在承重。能不能把它标出来？"></textarea>
  <div class="feedbackActions"><button class="primary" id="copyFeedback">复制建议</button>
   <button class="borderbtn" id="shareFeedback" hidden>分享给朋友</button></div>
  <p id="copyHint" role="status">复制后，粘贴给发你链接的人。这里不会自动发送。</p>
  <a id="issueFeedback" target="_blank" rel="noopener noreferrer">或在 GitHub 公开提建议（需登录） ↗</a>`);
 $('feedbackWhere').textContent=where;
 const input=$('suggestion'),copy=$('copyFeedback'),share=$('shareFeedback'),hint=$('copyHint'),issue=$('issueFeedback');
 const initial=hint.textContent;
 const message=()=>`Groove Lab 试用反馈｜${where}\n${input.value.trim()}`;
 function refresh(){
  feedbackDraft=input.value;hint.textContent=initial;
  copy.disabled=share.disabled=!input.value.trim();
  // Leaving the form blank should not post anything, even when a tester taps the link.
  if(copy.disabled)issue.removeAttribute('href');
  else issue.href='https://github.com/Ouillon-Works/GrooveLab/issues/new?'+new URLSearchParams({title:'试用建议 · '+where,body:message()});
 }
 input.value=feedbackDraft;input.oninput=refresh;refresh();
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(message());hint.textContent='已复制。回到聊天窗口，粘贴并发送给邀请你的人。'}
  catch{input.focus();input.select();hint.textContent='浏览器不允许自动复制。请长按选中的文字，复制后发给邀请你的人。'}
 };
 if(navigator.share){
  share.hidden=false;
  share.onclick=async()=>{try{await navigator.share({text:message()})}catch(e){if(e.name!=='AbortError')hint.textContent='当前浏览器不能分享，请复制后发送。'}};
 }
});
