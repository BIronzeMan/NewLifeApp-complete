function initSchedule(){
  const requestedDate = new URLSearchParams(location.search).get("date");
  if (requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
    const parsed = new Date(requestedDate + "T00:00:00");
    if (!Number.isNaN(parsed.getTime()) && dateKey(parsed) === requestedDate) {
      selectedCalendarDate = requestedDate;
      calendarViewDate = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      calendarDateInitialized = true;
    }
  }
  document.getElementById("movingDate").addEventListener("change",e=>{data.movingDate=e.target.value;if(e.target.value){calendarViewDate=new Date(e.target.value+"T00:00:00");selectedCalendarDate=e.target.value}saveData();renderSchedule()});
  document.getElementById("calendarPrev").addEventListener("click",()=>moveCalendarMonth(-1));
  document.getElementById("calendarNext").addEventListener("click",()=>moveCalendarMonth(1));
  document.getElementById("calendarTodayBtn").addEventListener("click",()=>{const today=new Date();calendarViewDate=new Date(today.getFullYear(),today.getMonth(),1);selectedCalendarDate=dateKey(today);renderSchedule()});
  document.getElementById("addCalendarEventBtn").addEventListener("click",()=>openCalendarEvent());
  document.getElementById("saveCalendarEventBtn").addEventListener("click",saveCalendarEvent);
  document.getElementById("cancelCalendarEventBtn").addEventListener("click",closeCalendarEvent);
}
function renderProcedures(){
  const list=document.getElementById("procedureList");if(!list)return;
  const active=activeProcedures();list.innerHTML="";
  active.forEach(proc=>{
    const done=!!data.procedures[proc.id];
    const card=document.createElement("div");card.className="card procedure-card";
    card.innerHTML=`<div class="procedure-head"><input type="checkbox" ${done?"checked":""}><div><h3>${proc.title}</h3><p>${proc.desc}</p></div></div>
      <ol class="procedure-steps">${proc.steps.map(s=>`<li>${s}</li>`).join("")}</ol>
      <a class="procedure-link" href="${proc.url}" target="_blank" rel="noopener noreferrer">詳しい情報を公式サイトで確認 →</a>`;
    card.querySelector("input").addEventListener("change",e=>{data.procedures[proc.id]=e.target.checked;saveData();renderAll();});
    list.appendChild(card);
  });
  const done=active.filter(x=>data.procedures[x.id]).length,pct=active.length?Math.round(done/active.length*100):0;
  document.getElementById("procedureProgress").textContent=`完了：${done} / ${active.length}`;
  document.getElementById("procedureProgressBar").style.width=pct+"%";
}
let calendarViewDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCalendarDate = dateKey(new Date());
let editingCalendarEventId = null;
let calendarDateInitialized = false;
function dateKey(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`}
function moveCalendarMonth(delta){const target=new Date(calendarViewDate.getFullYear(),calendarViewDate.getMonth()+delta,1),day=Number(selectedCalendarDate.slice(-2)),lastDay=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();calendarViewDate=target;selectedCalendarDate=dateKey(new Date(target.getFullYear(),target.getMonth(),Math.min(day,lastDay)));renderSchedule()}
function eventStartKey(event){return event.startDate||event.date}
function eventEndKey(event){return event.endDate||eventStartKey(event)}
function openCalendarEvent(event=null){editingCalendarEventId=event?.id||null;document.getElementById("calendarEventTitle").value=event?.title||"";document.getElementById("calendarEventStartDate").value=event?eventStartKey(event):selectedCalendarDate;document.getElementById("calendarEventEndDate").value=event?eventEndKey(event):selectedCalendarDate;document.getElementById("calendarEventCategory").value=event?.category||"procedure";document.getElementById("saveCalendarEventBtn").textContent=event?"変更を保存":"保存";document.getElementById("calendarEventForm").classList.remove("hidden")}
function closeCalendarEvent(){document.getElementById("calendarEventForm").classList.add("hidden");editingCalendarEventId=null}
function saveCalendarEvent(){const title=val("calendarEventTitle").trim(),startDate=val("calendarEventStartDate"),endDate=val("calendarEventEndDate");if(!title||!startDate||!endDate){toast("予定名と開始日・終了日を入力してください");return}if(endDate<startDate){toast("終了日は開始日以降にしてください");return}const existing=data.calendarEvents.find(x=>x.id===editingCalendarEventId),event={id:editingCalendarEventId||crypto.randomUUID(),title,date:startDate,startDate,endDate,category:val("calendarEventCategory"),completed:existing?.completed||false};if(editingCalendarEventId)data.calendarEvents=data.calendarEvents.map(x=>x.id===editingCalendarEventId?event:x);else data.calendarEvents.push(event);selectedCalendarDate=startDate;calendarViewDate=new Date(`${startDate}T00:00:00`);saveData();closeCalendarEvent();renderSchedule()}
function generatedDeadlines(){if(!data.movingDate)return [];data.calendarCompleted=data.calendarCompleted||{};const base=new Date(`${data.movingDate}T00:00:00`);const offsets=[[-30,"引っ越し業者・物件を決める","moving"],[-14,"転出届などの手続きを確認","procedure"],[-7,"電気・ガス・水道を申し込む","procedure"],[-3,"郵便物の転送を申し込む","procedure"],[-1,"荷造り・重要書類を最終確認","moving"],[0,"引っ越し当日","moving"],[14,"住所変更の手続きを確認","procedure"]];return offsets.map(([offset,title,category])=>{const d=new Date(base);d.setDate(d.getDate()+offset);const id=`deadline-${offset}`;return {id,date:dateKey(d),title,category,completed:!!data.calendarCompleted[id],generated:true}})}
function renderSchedule(){
  const date=document.getElementById("movingDate");if(!date)return;
  date.value=data.movingDate||"";
  if(!calendarDateInitialized){if(data.movingDate){calendarViewDate=new Date(`${data.movingDate}T00:00:00`);selectedCalendarDate=data.movingDate}calendarDateInitialized=true}
  data.calendarEvents=data.calendarEvents||[];const deadlines=generatedDeadlines(), events=[...deadlines,...data.calendarEvents];
  document.getElementById("calendarMonth").textContent=`${calendarViewDate.getFullYear()}年${calendarViewDate.getMonth()+1}月`;
  const labels=["月","火","水","木","金","土","日"],columns=labels.length,weekdays=document.getElementById("calendarWeekdays"),grid=document.getElementById("calendarGrid");
  weekdays.replaceChildren();weekdays.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;labels.forEach(label=>{const item=document.createElement("span");item.textContent=label;weekdays.appendChild(item)});grid.replaceChildren();
  const monthFirst=new Date(calendarViewDate.getFullYear(),calendarViewDate.getMonth(),1),monthLast=new Date(calendarViewDate.getFullYear(),calendarViewDate.getMonth()+1,0),firstMonday=new Date(monthFirst);firstMonday.setDate(monthFirst.getDate()-((monthFirst.getDay()+6)%7));const todayKey=dateKey(new Date());
  for(let weekStart=new Date(firstMonday);weekStart<=monthLast;weekStart.setDate(weekStart.getDate()+7)){
    const visibleDates=[];for(let i=0;i<columns;i++){const d=new Date(weekStart);d.setDate(weekStart.getDate()+i);visibleDates.push(d)}
    const week=document.createElement("div");week.className="calendar-week";const dayRow=document.createElement("div");dayRow.className="calendar-week-days";dayRow.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;
    visibleDates.forEach(d=>{const key=dateKey(d),cell=document.createElement("button");cell.type="button";cell.className="calendar-day"+(d.getMonth()!==calendarViewDate.getMonth()?" outside":"")+(key===selectedCalendarDate?" selected":"")+(key===todayKey?" today":"");cell.textContent=String(d.getDate());cell.addEventListener("click",()=>{selectedCalendarDate=key;renderSchedule()});dayRow.appendChild(cell)});week.appendChild(dayRow);
    const bars=document.createElement("div");bars.className="calendar-week-events";bars.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;const laneEnds=[];
    const weekEvents=events.map(event=>({event,start:visibleDates.findIndex(d=>dateKey(d)>=eventStartKey(event)&&dateKey(d)<=eventEndKey(event)),end:visibleDates.reduce((last,d,i)=>dateKey(d)>=eventStartKey(event)&&dateKey(d)<=eventEndKey(event)?i:last,-1)})).filter(item=>item.start>=0&&item.end>=item.start).sort((a,b)=>a.start-b.start||b.end-a.end);
    weekEvents.forEach(item=>{let lane=laneEnds.findIndex(last=>last<item.start);if(lane<0){lane=laneEnds.length;laneEnds.push(-1)}laneEnds[lane]=item.end;const bar=document.createElement("button");bar.type="button";bar.className=`calendar-event-bar category-${item.event.category||"procedure"}`+(item.event.generated?" generated":"")+(item.event.completed?" completed":"");bar.style.gridColumn=`${item.start+1}/${item.end+2}`;bar.style.gridRow=String(lane+1);bar.title=`${eventStartKey(item.event)} ～ ${eventEndKey(item.event)} ${item.event.title}`;bar.textContent=`${item.event.completed?"✓ ":""}${item.event.title}`;bar.addEventListener("click",()=>{selectedCalendarDate=dateKey(visibleDates[item.start]);renderSchedule()});bars.appendChild(bar)});
    bars.style.gridTemplateRows=`repeat(${Math.max(laneEnds.length,1)},34px)`;week.appendChild(bars);grid.appendChild(week);
  }
  document.getElementById("selectedDateTitle").textContent=`${selectedCalendarDate.replaceAll("-","/")} の予定`;const list=document.getElementById("calendarEventList");list.replaceChildren();const dayEvents=events.filter(e=>selectedCalendarDate>=eventStartKey(e)&&selectedCalendarDate<=eventEndKey(e));if(!dayEvents.length){list.innerHTML='<p class="muted">この日の予定はありません。</p>';return}dayEvents.forEach(event=>{const row=document.createElement("div");row.className="calendar-event"+(event.completed?" completed":"");const box=document.createElement("input");box.type="checkbox";box.checked=event.completed;box.setAttribute("aria-label","完了にする");box.addEventListener("change",()=>{if(event.generated){data.calendarCompleted=data.calendarCompleted||{};data.calendarCompleted[event.id]=box.checked}else{event.completed=box.checked}saveData();renderSchedule()});const title=document.createElement("span");title.className="calendar-event-title";title.textContent=event.title;const range=document.createElement("small");range.textContent=eventStartKey(event)===eventEndKey(event)?eventStartKey(event).replaceAll("-","/"):`${eventStartKey(event).replaceAll("-","/")}〜${eventEndKey(event).replaceAll("-","/")}`;const category=document.createElement("small");category.textContent=({procedure:"手続き",moving:"引っ越し",shopping:"買い物",other:"その他"})[event.category]||"手続き";row.append(box,title,range,category);if(!event.generated){const edit=document.createElement("button");edit.className="text-button";edit.textContent="編集";edit.addEventListener("click",()=>openCalendarEvent(event));const del=document.createElement("button");del.className="delete-button";del.textContent="削除";del.addEventListener("click",()=>{data.calendarEvents=data.calendarEvents.filter(x=>x.id!==event.id);saveData();renderSchedule()});row.append(edit,del)}list.appendChild(row)})
}


