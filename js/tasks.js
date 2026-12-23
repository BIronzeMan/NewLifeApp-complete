let requestedTaskKey="";

function validTaskDate(value) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||"")) {
    return false;
  }
  const date=new Date(value+"T00:00:00");
  return !Number.isNaN(date.getTime())&&dateKey(date)===value;
}

// 日付は引っ越し予定日から計算し、手動設定があればそちらを優先する。
function dateFromMovingOffset(offset) {
  if(!validTaskDate(data.movingDate)||!Number.isInteger(offset)) {
    return "";
  }
  const date=new Date(data.movingDate+"T00:00:00");
  date.setDate(date.getDate()+offset);
  return dateKey(date);
}

// ローカルの日付で逆算し、月・年をまたぐ場合も暦に沿って計算する。
function taskStartDate(deadline,leadDays=3) {
  if(!validTaskDate(deadline)) {
    return "";
  }
  const date=new Date(deadline+"T00:00:00");
  date.setDate(date.getDate()-leadDays);
  return dateKey(date);
}

function procedureDeadline(procedure) {
  const rule=procedureSchedule[procedure.id];
  if(!rule) {
    return "";
  }
  const hasCar=["car","both"].includes(data.profile?.vehicle);
  const offset=rule.deadlineOffset??(hasCar? rule.carDeadlineOffset:undefined);
  return dateFromMovingOffset(offset);
}

function deadlineLevel(item) {
  if(!item.deadline||item.completed) {
    return "";
  }
  const today=new Date();
  const todayUTC=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
  const due=new Date(item.deadline+"T00:00:00");
  const days=(Date.UTC(due.getFullYear(),due.getMonth(),due.getDate())-todayUTC)/86400000;
  return days<0? "overdue":days<=3? "soon":"";
}

// 引っ越し日を基準にした、作業内容ごとの完了目安。
const taskDeadlineRules={
  cost: { offset: -45,fallback: 14,lead: 7 },
  propertyInfo: { offset: -45,fallback: 14,lead: 7 },
  property: { offset: -60,fallback: 14,lead: 14 },
  furniture: { offset: -21,fallback: 7,lead: 7 },
  internet: { offset: -21,fallback: 7,lead: 7 },
  rentalNotice: { offset: -30,fallback: 7,lead: 7 },
  packing: { offset: -2,fallback: 5,lead: 3 },
  dayPrep: { offset: -1,fallback: 3,lead: 3 },
  moving: { offset: -30,fallback: 10,lead: 7 },
  gas: { offset: -14,fallback: 5,lead: 7 },
  mail: { offset: -10,fallback: 5,lead: 7 },
  electric: { offset: -7,fallback: 3,lead: 3 },
  water: { offset: -7,fallback: 3,lead: 3 },
  municipality: { offset: -30,fallback: 7,lead: 7 },
  moveout: { offset: -7,fallback: 5,lead: 3 },
  movein: { offset: 3,fallback: 3,lead: 3 },
  movechange: { offset: 3,fallback: 3,lead: 3 },
  mynumber: { offset: 3,fallback: 3,lead: 3 },
  work: { offset: 7,fallback: 5,lead: 3 },
  bank: { offset: 7,fallback: 5,lead: 3 },
  vehicle: { offset: 7,fallback: 5,lead: 3 },
  other: { offset: 0,fallback: 3,lead: 3 }
};

function taskDeadlineRule(name) {
  const text=String(name||"");
  const patterns=[
    ["moving",/引っ越し業者|引越し業者/],
    ["furniture",/家具|家電|冷蔵庫|洗濯機|ベッド|カーテン/],
    ["internet",/インターネット|ネット回線|Wi-Fi/i],
    ["rentalNotice",/退去.*(連絡|通知|申込)|解約.*(賃貸|住居)|賃貸.*解約/],
    ["cost",/費用|予算|見積/],
    ["propertyInfo",/物件情報|賃貸契約/],
    ["property",/物件探|物件を探|引っ越し先を探|新居を探|物件を決め/],
    ["dayPrep",/当日.*準備|引っ越し当日/],
    ["packing",/荷造り|梱包/],
    ["gas",/ガス/],["mail",/郵便|転送/],
    ["electric",/電気.*(使用|開始|申込|申し込|契約)/],
    ["municipality",/市区町村を確認/],
    ["water",/水道/],["moveout",/転出/],["movein",/転入/],
    ["mynumber",/マイナンバー/],
    ["work",/勤務先|学校.*住所|職場.*住所/],
    ["bank",/銀行|クレジット/],["vehicle",/車・バイク|車両|バイク.*住所/],
    ["movechange",/転居届/],
    ["moving",/引っ越し業者|引越し業者|引っ越し業者を|引っ越し.*見積/]
  ];
  return patterns.find(([,pattern]) => pattern.test(text))?.[0]||"other";
}

function createTaskAutomaticDeadline(name) {
  const matched=taskDeadlineRule(name);
  const rule=Object.prototype.hasOwnProperty.call(taskDeadlineRules,matched)? matched:"other";
  const fallback=new Date();
  fallback.setDate(fallback.getDate()+taskDeadlineRules[rule].fallback);
  return { rule,fallback: dateKey(fallback) };
}

function automaticTaskDeadline(settings) {
  if(!settings) {
    return "";
  }
  const rule=taskDeadlineRules[settings.rule]||taskDeadlineRules.other;
  return dateFromMovingOffset(rule.offset)||settings.fallback||"";
}

// 前版が一律に設定した初期タスクを、一度だけ内容別の自動設定に移す。
// 同じ期限が複数の初期タスクに付いている場合に限り、初期テンプレートを対象とする。
function initializeMissingTaskDeadlines() {
  if(!data.profile) {
    return false;
  }
  syncProfileTasks();
  let changed=false;
  const dates=data.taskDates||(data.taskDates={});
  const fallbacks=data.taskFallbackDates||(data.taskFallbackDates={});
  const automatic=data.taskAutoDeadlines||(data.taskAutoDeadlines={});
  const initialNames=new Set([
    "引っ越し先を探す","引っ越し費用を確認する","物件情報を登録する",
    "電気の使用開始を申し込む","ガスの使用開始を申し込む","水道の使用開始を申し込む",
    "転出届を確認する","転居届を確認する","マイナンバーカードの住所変更を確認する",
    "勤務先・学校の住所変更を確認する","郵便物の転送を申し込む",
    "銀行・クレジットカードの住所を変更する","車・バイクの住所変更を確認する",
    "荷造りをする","引っ越し当日の準備をする"
  ]);
  const counts={};
  for(const task of data.tasks||[]) {
    const date=dates["task:"+task.id];
    if(initialNames.has(task.name)&&validTaskDate(date)) {
      counts[date]=(counts[date]||0)+1;
    }
  }
  for(const task of data.tasks||[]) {
    const key="task:"+task.id;
    const oldDefault=!data.taskDeadlinePolicyVersion&&initialNames.has(task.name)
      &&validTaskDate(dates[key])&&counts[dates[key]]>=2;
    if(oldDefault) {
      delete dates[key];
      changed=true;
    }
    if(!validTaskDate(dates[key])&&!automatic[key]) {
      automatic[key]=createTaskAutomaticDeadline(task.name);
      changed=true;
    }
  }
  for(const item of getRawUnifiedTasks().filter(item => item.procedure)) {
    if(!validTaskDate(item.date)) {
      fallbacks[item.key]=createTaskAutomaticDeadline(item.name).fallback;
      changed=true;
      if(Object.prototype.hasOwnProperty.call(dates,item.key)) {
        delete dates[item.key];
      }
    }
    else if(!data.taskDeadlinePolicyVersion&&!item.manual&&!item.automatic) {
      fallbacks[item.key]=createTaskAutomaticDeadline(item.name).fallback;
      changed=true;
    }
  }
  if(data.taskDeadlinePolicyVersion!==2) {
    data.taskDeadlinePolicyVersion=2;
    changed=true;
  }
  return changed;
}

function getRawUnifiedTasks() {
  const dates=data.taskDates||{};
  const procedures=activeProcedures().map(procedure => {
    const key="procedure:"+procedure.id;
    const manual=validTaskDate(dates[key]);
    const automatic=dateFromMovingOffset(procedureSchedule[procedure.id]?.offset);
    const date=manual? dates[key]:automatic||data.taskFallbackDates?.[key]||"";
    const leadDays=procedureLeadDays[procedure.id]??3;
    return {
      key,
      name: procedure.title,
      completed: !!data.procedures?.[procedure.id],
      date,
      automatic,
      manual,
      leadDays,
      start: taskStartDate(date,leadDays),
      deadline: date,
      legalDeadline: procedureDeadline(procedure),
      procedure
    };
  });
  const activeIds=new Set(activeProcedures().map(p => p.id));
  const tasks=(data.tasks||[]).filter(task => isProfileTaskVisible(task,activeIds)).map(task => {
    const key="task:"+task.id;
    const settings=data.taskAutoDeadlines?.[key];
    const date=validTaskDate(dates[key])? dates[key]:automaticTaskDeadline(settings);
    const leadDays=taskDeadlineRules[settings?.rule]?.lead??3;
    return {
      key,
      name: task.name,
      completed: !!task.completed,
      date,
      deadline: date,
      start: taskStartDate(date,leadDays),
      leadDays,
      autoSettings: settings,
      manual: validTaskDate(dates[key]),
      task
    };
  });
  return [...procedures,...tasks];
}

// 初期登録のタスクと手続き一覧で重なる項目を対応づける。
const taskProcedureAliases={
  "引っ越し先を探す": "property",
  "電気の使用開始を申し込む": "electric",
  "ガスの使用開始を申し込む": "gas",
  "水道の使用開始を申し込む": "water",
  "転出届を確認する": "moveout",
  "転居届を確認する": "movechange",
  "マイナンバーカードの住所変更を確認する": "mynumber",
  "勤務先・学校の住所変更を確認する": "work",
  "郵便物の転送を申し込む": "mail",
  "銀行・クレジットカードの住所を変更する": "bank",
  "車・バイクの住所変更を確認する": "vehicle"
};

function getUnifiedTasks() {
  const raw=getRawUnifiedTasks();
  const procedures=new Map(raw.filter(item => item.procedure).map(item => [item.procedure.id,item]));
  const groups=new Map();
  const normalizeName=name => String(name||"").normalize("NFKC").replace(/\s+/g,"").toLowerCase();
  for(const item of raw) {
    const alias=!item.procedure? taskProcedureAliases[item.name]:null;
    const matching=alias? procedures.get(alias):null;
    const exact=!item.procedure&&!matching
      ? [...procedures.values()].find(p => normalizeName(p.name)===normalizeName(item.name)):null;
    const key=matching?.key||exact?.key||(item.procedure? item.key:
      "duplicate:"+normalizeName(item.name)+":"+(item.date||""));
    if(!groups.has(key)) {
      groups.set(key,[]);
    }
    groups.get(key).push(item);
  }
  return [...groups.values()].map(members => {
    const primary=members.find(item => item.procedure)||members[0];
    const autoMode=data.taskGroupDateModes?.[primary.key]==="automatic";
    const dated=autoMode? null:members.find(item => item.key===primary.key&&item.manual)
      ||members.find(item => item.manual);
    const date=dated?.date||primary.date;
    return {
      ...primary,
      name:data.taskContentOverrides?.[primary.key]?.name || primary.name,
      customDetail:data.taskContentOverrides?.[primary.key]?.detail,
      members,
      date,
      deadline: date,
      start: taskStartDate(date,primary.leadDays),
      manual: !!dated,
      completed: members.some(item => item.completed)
    };
  });
}

function restoreAutomaticTaskDate(key) {
  const group=getUnifiedTasks().find(item => item.key===key);
  data.taskGroupDateModes=data.taskGroupDateModes||{};
  data.taskGroupDateModes[key]="automatic";
  for(const member of group?.members||[{ key }]) {
    if(data.taskDates) {
      delete data.taskDates[member.key];
    }
    if(member.key.startsWith("task:")) {
      data.taskAutoDeadlines=data.taskAutoDeadlines||{};
      data.taskAutoDeadlines[member.key]=createTaskAutomaticDeadline(data.taskContentOverrides?.[key]?.name || member.name);
    }
  }
  if(key.startsWith("task:")) {
    const task=(data.tasks||[]).find(item => "task:"+item.id===key);
    data.taskAutoDeadlines=data.taskAutoDeadlines||{};
    data.taskAutoDeadlines[key]=createTaskAutomaticDeadline(data.taskContentOverrides?.[key]?.name || task?.name);
  }
  saveData();
  renderAll();
}

function getScheduledTasks() {
  return getUnifiedTasks().filter(item => validTaskDate(item.date));
}

function setUnifiedTaskCompleted(item,completed) {
  for(const member of item.members||[item]) {
    if(member.procedure) {
      data.procedures[member.procedure.id]=completed;
    }
    else {
      member.task.completed=completed;
    }
  }
  saveData();
  renderAll();
}

function setUnifiedTaskDate(key,date) {
  if(date&&!validTaskDate(date)) {
    toast("日付を確認してください");
    return;
  }
  if(!date) {
    restoreAutomaticTaskDate(key);
    return;
  }
  const group=getUnifiedTasks().find(item => item.key===key);
  data.taskDates=data.taskDates||{};
  data.taskGroupDateModes=data.taskGroupDateModes||{};
  data.taskGroupDateModes[key]="manual";
  for(const member of group?.members||[{ key }]) {
    data.taskDates[member.key]=date;
  }
  data.taskDates[key]=date;
  saveData();
  renderAll();
}

function initTasks() {
  const params=new URLSearchParams(location.search);
  requestedTaskKey=params.get("item")||"";
  const date=params.get("date");
  if(validTaskDate(date)) {
    document.getElementById("taskDateInput").value=date;
  }
  document.getElementById("addTaskBtn").addEventListener("click",addTask);
  document.getElementById("taskInput").addEventListener("keydown",e => {
    if(e.key==="Enter"&&!e.isComposing) {
      addTask();
    }
  });
}

function addTask() {
  const input=document.getElementById("taskInput"),name=input.value.trim();
  const detail=document.getElementById("taskDetailInput");
  const date=document.getElementById("taskDateInput");
  if(!name) {
    toast("やることを入力してください");
    return;
  }
  if(date.value&&!validTaskDate(date.value)) {
    toast("日付を確認してください");
    return;
  }
  const id=crypto.randomUUID();
  data.tasks.push({
    id,
    name,
    detail: detail.value.trim(),
    completed: false
  });
  data.taskDates=data.taskDates||{};
  if(date.value) {
    data.taskDates["task:"+id]=date.value;
  }
  else {
    data.taskAutoDeadlines=data.taskAutoDeadlines||{};
    data.taskAutoDeadlines["task:"+id]=createTaskAutomaticDeadline(name);
  }
  input.value="";
  detail.value="";
  date.value="";
  saveData();
  renderAll();
  toast("追加しました");
}

function renderTasks() {
  const list=document.getElementById("taskList");
  if(!list) {
    return;
  }
  const expanded=new Set(Array.from(list.querySelectorAll("details[open]"),el => el.dataset.key));
  if(requestedTaskKey) {
    expanded.add(requestedTaskKey);
    requestedTaskKey="";
  }
  const items=getUnifiedTasks();
  for(const item of items) {
    if(item.members.some(member => expanded.has(member.key))) {
      expanded.add(item.key);
    }
  }
  list.replaceChildren();
  items.forEach(item => {
    const row=document.createElement("div");
    row.className="task-item unified-task"+(item.completed? " completed":"");
    const checkbox=document.createElement("input");
    checkbox.type="checkbox";
    checkbox.checked=item.completed;
    checkbox.setAttribute("aria-label",item.name+" の完了状態");
    checkbox.addEventListener("change",() => setUnifiedTaskCompleted(item,checkbox.checked));
    const details=document.createElement("details");
    details.dataset.key=item.key;
    details.open=expanded.has(item.key);
    const summary=document.createElement("summary");
    const name=document.createElement("span");
    name.className="task-name";
    name.textContent=item.name;
    summary.appendChild(name);
    if(item.date) {
      const dateText=document.createElement("small");
      dateText.className="task-date-badge";
      dateText.textContent=item.date.replaceAll("-","/");
      summary.appendChild(dateText);
    }
    const level=deadlineLevel(item);
    if(level) {
      const warning=document.createElement("small");
      warning.className="task-deadline-badge "+level;
      warning.textContent=level==="overdue"? "期限超過":"期限間近";
      summary.appendChild(warning);
    }
    const arrow=document.createElement("span");
    arrow.className="task-expand-arrow";
    arrow.textContent="⌄";
    arrow.setAttribute("aria-hidden","true");
    summary.appendChild(arrow);
    const body=document.createElement("div");
    body.className="unified-task-detail";
    if(item.procedure) {
      const description=document.createElement("p");
      description.textContent=item.customDetail ?? item.procedure.desc;
      body.appendChild(description);
      const steps=document.createElement("ol");
      item.procedure.steps.forEach(step => {
        const li=document.createElement("li");
        li.textContent=step;
        steps.appendChild(li);
      });
      body.appendChild(steps);
      const link=document.createElement("a");
      link.className="procedure-link";
      link.href=item.procedure.url;
      link.target="_blank";
      link.rel="noopener noreferrer";
      link.textContent="公式サイトで詳しく確認 →";
      body.appendChild(link);
    }
    else {
      const note=document.createElement("p");
      const notes=[...new Set((item.members||[item]).map(member => member.task?.detail)
        .filter(detail => detail&&detail!=="自分で追加"))];
      note.textContent=item.customDetail ?? (notes.join(" ／ ")||"詳細メモはありません。");
      body.appendChild(note);
    }
    const dateLabel=document.createElement("label");
    dateLabel.className="task-date-field";
    dateLabel.textContent="期限日（任意）";
    const dateInput=document.createElement("input");
    dateInput.type="date";
    dateInput.value=item.date;
    dateInput.addEventListener("change",() => setUnifiedTaskDate(item.key,dateInput.value));
    dateLabel.appendChild(dateInput);
    body.appendChild(dateLabel);
    const startHint=document.createElement("p");
    startHint.className="task-date-hint";
    startHint.textContent=item.start? "着手目安："+item.start.replaceAll("-","/")+"（期限の"+item.leadDays+"日前）":
      "期限日を設定すると着手目安を表示します。";
    body.appendChild(startHint);
    if(item.task) {
      const hint=document.createElement("p");
      hint.className="task-date-hint";
      hint.textContent=item.manual? "手動で設定した期限です。":
        item.autoSettings?.rule==="other"&&validTaskDate(data.movingDate)?
          "内容から期限を判断できないため、引っ越し日を仮の期限にしています。必要に応じて変更してください。":
          validTaskDate(data.movingDate)? "作業内容と引っ越し日から自動計算した目安です。":
            "引っ越し日が未設定のため、作業内容に応じた仮の期限です。";
      body.appendChild(hint);
      if(item.manual||!item.autoSettings) {
        const reset=document.createElement("button");
        reset.type="button";
        reset.className="text-button";
        reset.textContent="内容に合わせて自動設定";
        reset.addEventListener("click",() => restoreAutomaticTaskDate(item.key));
        body.appendChild(reset);
      }
    }
    if(item.procedure) {
      const hint=document.createElement("p");
      hint.className="task-date-hint";
      hint.textContent=item.manual? "手動で設定した日付です。":
        item.automatic? "引っ越し予定日から自動計算した期限日です。":
          "引っ越し日が未設定のため、初期期限を表示しています。";
      body.appendChild(hint);
      if(item.manual) {
        const reset=document.createElement("button");
        reset.type="button";
        reset.className="text-button";
        reset.textContent="自動設定に戻す";
        reset.addEventListener("click",() => restoreAutomaticTaskDate(item.key));
        body.appendChild(reset);
      }
      if(item.legalDeadline) {
        const notice=document.createElement("p");
        notice.className="task-deadline-note";
        notice.textContent="制度上の期限目安 "+item.legalDeadline.replaceAll("-","/")+
          "。実際の転居日・変更日と窓口の案内を確認してください。";
        body.appendChild(notice);
      }
    }
    if(item.task) {
      const del=document.createElement("button");
      del.type="button";
      del.className="delete-button";
      del.textContent="削除";
      del.addEventListener("click",() => {
        const members=item.members||[item];
        if(members.length>1&&!confirm("まとめたタスクを削除しますか？")) {
          return;
        }
        const keys=new Set(members.map(member => member.key));
        data.tasks=data.tasks.filter(task => !keys.has("task:"+task.id));
        for(const key of keys) {
          if(data.taskDates) {
            delete data.taskDates[key];
          }
          if(data.taskAutoDeadlines) {
            delete data.taskAutoDeadlines[key];
          }
          if(data.taskGroupDateModes) {
            delete data.taskGroupDateModes[key];
          }
        }
        saveData();
        renderAll();
      });
      body.appendChild(del);
    }
    details.append(summary,body);
    row.append(checkbox,details);
    list.appendChild(row);
  });
  if(!items.length) {
    list.textContent="やることはまだありません。";
  }
  const done=items.filter(i => i.completed).length;
  document.getElementById("taskProgress").textContent="完了："+done+" / "+items.length;
  document.getElementById("taskProgressBar").style.width=(items.length? Math.round(done/items.length*100):0)+"%";
}

