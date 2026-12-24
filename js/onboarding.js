let setupBound=false;

let setupReturnToReview=false;

let setupSaved=false;

let setupHadProfile=false;

function bindOnboarding() {
  if(setupBound) {
    return;
  }
  setupBound=true;
  setupHadProfile=!!data.profile;
  const year=document.getElementById("qBirthYear"),month=document.getElementById("qBirthMonth");
  const today=new Date(),thisYear=today.getFullYear();
  for(let y=thisYear;y>=thisYear-120;y--) {
    year.add(new Option(y+"年",String(y)));
  }
  for(let m=1;m<=12;m++) {
    month.add(new Option(m+"月",String(m).padStart(2,"0")));
  }
  updateBirthDays();
  year.addEventListener("change",() => updateBirthDays());
  month.addEventListener("change",() => updateBirthDays());
  document.getElementById("setupBack").addEventListener("click",() => {
    if(setupReturnToReview) {
      if(!validateSetupStep(currentOnboardingStep)) {
        return;
      }
      setupReturnToReview=false;
      showOnboardingStep(2);
      return;
    }
    if(currentOnboardingStep>0) {
      showOnboardingStep(currentOnboardingStep-1);
    }
  });
  document.getElementById("setupReview").addEventListener("click",event => {
    const button=event.target.closest("[data-edit-step]");
    if(!button) {
      return;
    }
    setupReturnToReview=true;
    showOnboardingStep(Number(button.dataset.editStep));
  });
  document.getElementById("onboardingForm").addEventListener("submit",async (event) => {
    event.preventDefault();
    if(currentOnboardingStep<2) {
      if(!validateSetupStep(currentOnboardingStep)) {
        return;
      }
      if(setupReturnToReview) {
        setupReturnToReview=false;
        showOnboardingStep(2);
      }
      else {
        showOnboardingStep(currentOnboardingStep+1);
      }
      return;
    }
    if(currentOnboardingStep===3) {
      showMain();
      return;
    }
    const next=document.getElementById("setupNext");
    next.disabled=true;
    const previous=JSON.parse(JSON.stringify(data));
    try {
      const profile=readQuestions();
      data.profile={ ...(data.profile||{}),...profile };
      data.movingDate=profile.movingDate||"";
      syncProfileTasks();
      initializeMissingTaskDeadlines();
      const saved=await saveData();
      if(!saved) throw new Error("保存に失敗しました");
    }
    catch(error) {
      console.error("初期登録エラー:",error);
      data=previous;
      const key=getUserStorageKey();
      if(key) writeLocalAppData(key,data);
      document.getElementById("setupMessage").textContent="登録できませんでした。接続を確認して、もう一度お試しください。";
      return;
    }
    finally {
      next.disabled=false;
    }
    setupSaved=true;
    showOnboardingStep(3);
  });
}

function updateBirthDays(preferred) {
  const year=Number(val("qBirthYear")),month=Number(val("qBirthMonth"));
  const day=document.getElementById("qBirthDay");
  const old=preferred??day.value;
  const count=month? new Date(year||2000,month,0).getDate():31;
  day.replaceChildren(new Option("日",""));
  for(let d=1;d<=count;d++) {
    day.add(new Option(d+"日",String(d).padStart(2,"0")));
  }
  day.value=Number(old)>count? "":old||"";
}

function showOnboardingStep(step=0) {
  currentOnboardingStep=step;
  document.querySelectorAll(".setup-panel").forEach(panel => {
    panel.classList.toggle("hidden",Number(panel.dataset.step)!==step);
  });
  document.querySelectorAll(".setup-steps li").forEach(item => {
    const n=Number(item.dataset.step);
    item.classList.toggle("current",n===step);
    item.classList.toggle("done",n<step);
    if(n===step) {
      item.setAttribute("aria-current","step");
    }
    else {
      item.removeAttribute("aria-current");
    }
  });
  const back=document.getElementById("setupBack"),next=document.getElementById("setupNext");
  back.classList.toggle("hidden",step===0&&!setupReturnToReview);
  back.textContent=setupReturnToReview? "確認に戻る":"戻る";
  next.textContent=["次へ","次へ","登録して次へ","アプリの利用を開始"][step];
  document.getElementById("setupMessage").textContent="";
  if(step===2) {
    renderSetupReview();
  }
  window.scrollTo({ top: 0,behavior: "auto" });
}

function validateSetupStep(step) {
  const panel=document.querySelector('.setup-panel[data-step="'+step+'"]');
  const name=document.getElementById("qName");
  if(step===0&&!name.value.trim()) {
    name.setCustomValidity("ニックネームを入力してください。");
    name.reportValidity();
    name.setCustomValidity("");
    return false;
  }
  for(const field of panel.querySelectorAll("input,select")) {
    if(!field.reportValidity()) {
      return false;
    }
  }
  if(step===0) {
    const birth=readQuestions().birthDate;
    const now=new Date();
    const today=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
    if(!birth||birth>today) {
      document.getElementById("setupMessage").textContent="生年月日は今日以前の日付を選択してください。";
      return false;
    }
  }
  return true;
}

function readQuestions() {
  const year=val("qBirthYear"),month=val("qBirthMonth"),day=val("qBirthDay");
  return {
    name: val("qName").trim(),
    birthDate: year&&month&&day? year+"-"+month+"-"+day:"",
    movingDate: val("qMovingDate"),
    property: val("qProperty"),
    municipality: val("qMunicipality"),
    myNumber: val("qMyNumber"),
    vehicle: val("qVehicle")
  };
}

function fillQuestions(p) {
  const fields={
    qName: p.name,
    qMovingDate: p.movingDate||data.movingDate,
    qProperty: p.property,
    qMunicipality: p.municipality,
    qMyNumber: p.myNumber,
    qVehicle: p.vehicle
  };
  Object.entries(fields).forEach(([id,value]) => document.getElementById(id).value=value||"");
  const [year,month,day]=(p.birthDate||"").split("-");
  document.getElementById("qBirthYear").value=year||"";
  document.getElementById("qBirthMonth").value=month||"";
  updateBirthDays(day||"");
}

function renderSetupReview() {
  const p=readQuestions(),root=document.getElementById("setupReview");
  root.replaceChildren();
  const selected=id => document.getElementById(id).selectedOptions[0]?.textContent||"未設定";
  const groups=[
    { title: "情報登録",step: 0,rows: [["ニックネーム",p.name],["生年月日",p.birthDate.replaceAll("-","/")]] },
    {
      title: "初期設定",step: 1,rows: [["引っ越し予定日",p.movingDate||"未定"],
      ["引っ越し先の物件",selected("qProperty")],["市区町村",selected("qMunicipality")],
      ["マイナンバーカード",selected("qMyNumber")],["車・バイク",selected("qVehicle")],
]
    }
  ];
  groups.forEach(group => {
    const section=document.createElement("section");
    section.className="setup-review-group";
    const header=document.createElement("div");
    header.className="setup-review-heading";
    const title=document.createElement("h3");
    title.textContent=group.title;
    const edit=document.createElement("button");
    edit.type="button";
    edit.dataset.editStep=String(group.step);
    edit.textContent="変更";
    header.append(title,edit);
    section.append(header);
    const list=document.createElement("dl");
    group.rows.forEach(([label,value]) => {
      const row=document.createElement("div"),term=document.createElement("dt"),description=document.createElement("dd");
      term.textContent=label;
      description.textContent=value||"未設定";
      row.append(term,description);
      list.append(row);
    });
    section.append(list);
    root.append(section);
  });
}

function generateInitialData() {
  syncProfileTasks();
}



