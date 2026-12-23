let homeMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);

function initHome() {
  document.getElementById("homePrevMonth").addEventListener("click",() => moveHomeMonth(-1));
  document.getElementById("homeNextMonth").addEventListener("click",() => moveHomeMonth(1));
}

function moveHomeMonth(delta) {
  homeMonth=new Date(homeMonth.getFullYear(),homeMonth.getMonth()+delta,1);
  renderHomeCalendar();
}

function renderHome() {
  if(!document.getElementById("homePage")) {
    return;
  }
  const today=new Date();
  const countdown=document.getElementById("homeCountdown");
  const movingLabel=document.getElementById("homeMovingDate");
  const moving=data.movingDate? new Date(data.movingDate+"T00:00:00"):null;
  if(!moving||Number.isNaN(moving.getTime())) {
    countdown.textContent="未設定";
    movingLabel.textContent="予定画面から引っ越し日を設定できます。";
  }
  else {
    const dayNumber=d => Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
    const days=dayNumber(moving)-dayNumber(today);
    countdown.textContent=days<0? "引っ越し済み":days===0? "今日":"あと "+days+"日";
    movingLabel.textContent=new Intl.DateTimeFormat("ja-JP",{ year: "numeric",month: "long",day: "numeric" }).format(moving)+" に引っ越し予定";
  }
  renderHomeCalendar();
}

function renderHomeCalendar() {
  const grid=document.getElementById("homeCalendarGrid");
  if(!grid) {
    return;
  }
  const year=homeMonth.getFullYear(),month=homeMonth.getMonth();
  document.getElementById("homeCalendarMonth").textContent=year+"年"+(month+1)+"月";
  const first=new Date(year,month,1),last=new Date(year,month+1,0);
  first.setDate(1-((first.getDay()+6)%7));
  const events=getUnifiedTasks();
  const today=dateKey(new Date());
  grid.replaceChildren();
  for(const day=new Date(first);day<=last||(day.getDay()!==1&&day.getMonth()!==month);day.setDate(day.getDate()+1)) {
    const key=dateKey(day),button=document.createElement("button");
    button.type="button";
    button.className="home-calendar-day"+(day.getMonth()!==month? " outside":"")+(key===today? " today":"");
    button.setAttribute("aria-label",key+" の予定");
    if(key===today) {
      button.setAttribute("aria-current","date");
    }
    const number=document.createElement("span");
    number.textContent=day.getDate();
    button.appendChild(number);
    if(events.some(e => key===e.start)) {
      const dot=document.createElement("i");
      dot.setAttribute("aria-hidden","true");
      button.appendChild(dot);
    }
    if(events.some(e => e.deadline===key)) {
      const dot=document.createElement("i");
      dot.className="deadline-dot";
      dot.setAttribute("aria-hidden","true");
      button.appendChild(dot);
      button.setAttribute("aria-label",key+" 期限日");
    }
    button.addEventListener("click",() => showPage("schedulePage","?date="+key));
    grid.appendChild(button);
  }
}
