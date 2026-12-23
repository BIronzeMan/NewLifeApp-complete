let calendarViewDate=new Date(new Date().getFullYear(),new Date().getMonth(),1);

let selectedCalendarDate=dateKey(new Date());

function dateKey(date) {
  return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
}

function initSchedule() {
  const requested=new URLSearchParams(location.search).get("date");
  if(validTaskDate(requested)) {
    selectedCalendarDate=requested;
    const date=new Date(requested+"T00:00:00");
    calendarViewDate=new Date(date.getFullYear(),date.getMonth(),1);
  }
  document.getElementById("movingDate").addEventListener("change",e => {
    data.movingDate=e.target.value;
    if(data.profile) {
      data.profile.movingDate=e.target.value;
    }
    saveData();
    renderAll();
  });
  document.getElementById("calendarPrev").addEventListener("click",() => moveCalendarMonth(-1));
  document.getElementById("calendarNext").addEventListener("click",() => moveCalendarMonth(1));
  document.getElementById("calendarTodayBtn").addEventListener("click",() => {
    const today=new Date();
    calendarViewDate=new Date(today.getFullYear(),today.getMonth(),1);
    selectedCalendarDate=dateKey(today);
    renderSchedule();
  });
  document.getElementById("calendarTaskBtn").addEventListener("click",() => {
    showPage("taskPage","?date="+selectedCalendarDate);
  });
}

function moveCalendarMonth(delta) {
  calendarViewDate=new Date(calendarViewDate.getFullYear(),calendarViewDate.getMonth()+delta,1);
  selectedCalendarDate=dateKey(calendarViewDate);
  renderSchedule();
}

// すべての予定を着手目安から期限日までの期間として表示する。
function getCalendarEntries() {
  const entries=[];
  getUnifiedTasks().forEach(item => {
    const start=validTaskDate(item.start)? item.start:"";
    const end=validTaskDate(item.deadline)? item.deadline:"";
    if(start&&end&&start<=end) {
      entries.push({
        item,
        start,
        end,
        range: true
      });
    }
    else {
      if(start) {
        entries.push({
          item,
          start,
          end: start,
          kind: "start"
        });
      }
      if(end) {
        entries.push({
          item,
          start: end,
          end,
          kind: "deadline"
        });
      }
    }
  });
  return entries;
}

// 同じ期間に重なる予定を別の行に配置し、週をまたいでも行をそろえる。
function assignCalendarLanes(entries,first,last) {
  const laneEnds=[];
  return entries.filter(entry => entry.start<=last&&entry.end>=first)
    .sort((a,b) => a.start.localeCompare(b.start)||b.end.localeCompare(a.end))
    .map(entry => {
      let lane=laneEnds.findIndex(end => end<entry.start);
      if(lane<0) {
        lane=laneEnds.length;
      }
      laneEnds[lane]=entry.end;
      return { ...entry,lane };
    });
}

function renderCalendarSegment(entry,weekFirst,weekLast,bars) {
  const start=entry.start<weekFirst? weekFirst:entry.start;
  const end=entry.end>weekLast? weekLast:entry.end;
  const firstDate=new Date(weekFirst+"T00:00:00");
  const column=key => {
    const date=new Date(key+"T00:00:00");
    // 日付間の差を UTC で数え、夏時間の影響を避ける。
    return 1+(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-
      Date.UTC(firstDate.getFullYear(),firstDate.getMonth(),firstDate.getDate()))/86400000;
  };
  const button=document.createElement("button");
  button.type="button";
  const level=deadlineLevel(entry.item);
  button.style.gridColumn=column(start)+" / "+(column(end)+1);
  button.style.gridRow=String(entry.lane+1);
  if(entry.range) {
    const starts=entry.start===start,ends=entry.end===end;
    button.className="calendar-range-segment"+(starts? " range-start":"")+
      (ends? " range-end":"")+(entry.item.completed? " completed":"")+
      (level? " deadline-"+level:"");
    if(starts&&ends&&start===end) {
      const marker=document.createElement("span");
      marker.className="calendar-range-boundary";
      marker.textContent="着手・期限";
      button.appendChild(marker);
    }
    else {
      if(starts) {
        const marker=document.createElement("span");
        marker.className="calendar-range-boundary";
        marker.textContent="着手目安";
        button.appendChild(marker);
      }
    }
    const label=document.createElement("span");
    label.className="calendar-range-label";
    label.textContent=(entry.item.completed? "✓ ":"")+entry.item.name;
    button.appendChild(label);
    if(ends&&!(starts&&ends&&start===end)) {
      const marker=document.createElement("span");
      marker.className="calendar-range-boundary";
      marker.textContent="期限日";
      button.appendChild(marker);
    }
    button.title=entry.item.name+"　着手目安 "+entry.start+" ／ 期限日 "+entry.end;
  }
  else {
    button.className="calendar-event-bar category-procedure"+(entry.item.completed? " completed":"")+
      (entry.kind==="deadline"? " calendar-deadline-point":"")+(level? " deadline-"+level:"");
    button.textContent=(entry.item.completed? "✓ ":"")+
      (entry.kind==="deadline"? "期限日 ":"")+entry.item.name;
    button.title=button.textContent;
  }
  button.setAttribute("aria-label",entry.item.name+"、"+
    (entry.range? "着手目安 "+entry.start+"、期限日 "+entry.end:
      (entry.kind==="deadline"? "期限日 ":"予定日 ")+entry.start));
  button.addEventListener("click",() => {
    selectedCalendarDate=entry.range&&entry.end===end&&entry.start!==start? end:start;
    renderSchedule();
  });
  bars.appendChild(button);
}

function renderSchedule() {
  const moving=document.getElementById("movingDate");
  if(!moving) {
    return;
  }
  moving.value=data.movingDate||"";
  const entries=getCalendarEntries();
  document.getElementById("calendarMonth").textContent=calendarViewDate.getFullYear()+"年"+(calendarViewDate.getMonth()+1)+"月";
  const weekdays=document.getElementById("calendarWeekdays"),grid=document.getElementById("calendarGrid");
  weekdays.replaceChildren();
  grid.replaceChildren();
  ["月","火","水","木","金","土","日"].forEach(label => {
    const span=document.createElement("span");
    span.textContent=label;
    weekdays.appendChild(span);
  });
  const first=new Date(calendarViewDate.getFullYear(),calendarViewDate.getMonth(),1);
  const last=new Date(first.getFullYear(),first.getMonth()+1,0);
  first.setDate(first.getDate()-(first.getDay()+6)%7);
  const visibleLast=new Date(last);
  visibleLast.setDate(last.getDate()+(7-((last.getDay()+6)%7)-1));
  const visibleEntries=assignCalendarLanes(entries,dateKey(first),dateKey(visibleLast));
  const today=dateKey(new Date());
  for(const weekStart=new Date(first);weekStart<=last;weekStart.setDate(weekStart.getDate()+7)) {
    const week=document.createElement("div");
    week.className="calendar-week";
    const days=document.createElement("div");
    days.className="calendar-week-days";
    days.style.gridTemplateColumns="repeat(7,minmax(0,1fr))";
    const bars=document.createElement("div");
    bars.className="calendar-week-events";
    bars.style.gridTemplateColumns="repeat(7,minmax(0,1fr))";
    let weekLast=new Date(weekStart);
    weekLast.setDate(weekStart.getDate()+6);
    const weekFirstKey=dateKey(weekStart),weekLastKey=dateKey(weekLast);
    const weekEntries=visibleEntries.filter(entry => entry.start<=weekLastKey&&entry.end>=weekFirstKey);
    for(let i=0;i<7;i++) {
      const date=new Date(weekStart);
      date.setDate(weekStart.getDate()+i);
      const key=dateKey(date),cell=document.createElement("button");
      cell.type="button";
      cell.textContent=date.getDate();
      cell.className="calendar-day"+(date.getMonth()!==calendarViewDate.getMonth()? " outside":"")+
        (key===selectedCalendarDate? " selected":"")+(key===today? " today":"");
      cell.addEventListener("click",() => {
        selectedCalendarDate=key;
        renderSchedule();
      });
      days.appendChild(cell);
    }
    weekEntries.forEach(entry => renderCalendarSegment(entry,weekFirstKey,weekLastKey,bars));
    const lanes=weekEntries.length? Math.max(...weekEntries.map(entry => entry.lane+1)):0;
    bars.style.gridTemplateRows="repeat("+Math.max(lanes,1)+",36px)";
    week.append(days,bars);
    grid.appendChild(week);
  }
  document.getElementById("selectedDateTitle").textContent=selectedCalendarDate.replaceAll("-","/")+" の予定";
  const list=document.getElementById("calendarEventList");
  list.replaceChildren();
  const selected=entries.filter(entry => entry.start<=selectedCalendarDate&&entry.end>=selectedCalendarDate);
  if(!selected.length) {
    list.innerHTML='<p class="muted">この日の予定はありません。</p>';
    return;
  }
  selected.forEach(entry => {
    const item=entry.item;
    const row=document.createElement("div");
    row.className="calendar-event"+(item.completed? " completed":"");
    const box=document.createElement("input");
    box.type="checkbox";
    box.checked=item.completed;
    box.setAttribute("aria-label",item.name+" の完了状態");
    box.addEventListener("change",() => setUnifiedTaskCompleted(item,box.checked));
    const title=document.createElement("span");
    title.className="calendar-event-title";
    title.textContent=item.name;
    const range=document.createElement("small");
    range.textContent=entry.range? "開始 "+entry.start.replaceAll("-","/")+" ～ 期限 "+entry.end.replaceAll("-","/"):
      entry.kind==="deadline"? "期限日":"予定日";
    const edit=document.createElement("button");
    edit.type="button";
    edit.className="text-button";
    edit.textContent="手続きで編集";
    edit.addEventListener("click",() => showPage("taskPage","?item="+encodeURIComponent(item.key)));
    row.append(box,title,range,edit);
    list.appendChild(row);
  });
}
