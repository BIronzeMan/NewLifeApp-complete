let setupBound=false;
let setupReturnToReview=false;
let setupSaved=false;
let setupHadProfile=false;

function bindOnboarding(){
  if(setupBound)return;
  setupBound=true;
  setupHadProfile=!!data.profile;
  const year=document.getElementById("qBirthYear"),month=document.getElementById("qBirthMonth");
  const today=new Date(),thisYear=today.getFullYear();
  for(let y=thisYear;y>=thisYear-120;y--)year.add(new Option(y+"年",String(y)));
  for(let m=1;m<=12;m++)month.add(new Option(m+"月",String(m).padStart(2,"0")));
  updateBirthDays();
  year.addEventListener("change",()=>updateBirthDays());
  month.addEventListener("change",()=>updateBirthDays());
  document.getElementById("setupBack").addEventListener("click",()=>{
    if(setupReturnToReview){
      if(!validateSetupStep(currentOnboardingStep))return;
      setupReturnToReview=false;showOnboardingStep(2);return;
    }
    if(currentOnboardingStep>0)showOnboardingStep(currentOnboardingStep-1);
  });
  document.getElementById("setupReview").addEventListener("click",event=>{
    const button=event.target.closest("[data-edit-step]");
    if(!button)return;
    setupReturnToReview=true;
    showOnboardingStep(Number(button.dataset.editStep));
  });
  document.getElementById("onboardingForm").addEventListener("submit",async event=>{
    event.preventDefault();
    if(currentOnboardingStep<2){
      if(!validateSetupStep(currentOnboardingStep))return;
      if(setupReturnToReview){setupReturnToReview=false;showOnboardingStep(2)}
      else showOnboardingStep(currentOnboardingStep+1);
      return;
    }
    if(currentOnboardingStep===3){showMain();return}
    const next=document.getElementById("setupNext");
    next.disabled=true;
    const previous=JSON.parse(JSON.stringify(data));
    const profile=readQuestions();
    data.profile={...(data.profile||{}),...profile};
    data.movingDate=profile.movingDate||"";
    if(!setupHadProfile&&!setupSaved)generateInitialData();
    const saved=await saveData();
    next.disabled=false;
    if(!saved){
      data=previous;
      const key=getUserStorageKey();
      if(key)localStorage.setItem(key,JSON.stringify(data));
      document.getElementById("setupMessage").textContent="保存できませんでした。接続を確認して、もう一度お試しください。";
      return;
    }
    setupSaved=true;
    showOnboardingStep(3);
  });
}

function updateBirthDays(preferred){
  const year=Number(val("qBirthYear")),month=Number(val("qBirthMonth"));
  const day=document.getElementById("qBirthDay");
  const old=preferred??day.value;
  const count=month?new Date(year||2000,month,0).getDate():31;
  day.replaceChildren(new Option("日",""));
  for(let d=1;d<=count;d++)day.add(new Option(d+"日",String(d).padStart(2,"0")));
  day.value=Number(old)>count?"":old||"";
}

function showOnboardingStep(step=0){
  currentOnboardingStep=step;
  document.querySelectorAll(".setup-panel").forEach(panel=>{
    panel.classList.toggle("hidden",Number(panel.dataset.step)!==step);
  });
  document.querySelectorAll(".setup-steps li").forEach(item=>{
    const n=Number(item.dataset.step);
    item.classList.toggle("current",n===step);
    item.classList.toggle("done",n<step);
    if(n===step)item.setAttribute("aria-current","step");
    else item.removeAttribute("aria-current");
  });
  const back=document.getElementById("setupBack"),next=document.getElementById("setupNext");
  back.classList.toggle("hidden",step===0&&!setupReturnToReview);
  back.textContent=setupReturnToReview?"確認に戻る":"戻る";
  next.textContent=["次へ","次へ","登録して次へ","アプリの利用を開始"][step];
  document.getElementById("setupMessage").textContent="";
  if(step===2)renderSetupReview();
  window.scrollTo({top:0,behavior:"auto"});
}

function validateSetupStep(step){
  const panel=document.querySelector('.setup-panel[data-step="'+step+'"]');
  const name=document.getElementById("qName");
  if(step===0&&!name.value.trim()){name.setCustomValidity("ニックネームを入力してください。");name.reportValidity();name.setCustomValidity("");return false}
  for(const field of panel.querySelectorAll("input,select")){
    if(!field.reportValidity())return false;
  }
  if(step===0){
    const birth=readQuestions().birthDate;
    const now=new Date();
    const today=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
    if(!birth||birth>today){
      document.getElementById("setupMessage").textContent="生年月日は今日以前の日付を選択してください。";
      return false;
    }
  }
  return true;
}

function readQuestions(){
  const year=val("qBirthYear"),month=val("qBirthMonth"),day=val("qBirthDay");
  return {
    name:val("qName").trim(),birthDate:year&&month&&day?year+"-"+month+"-"+day:"",
    movingDate:val("qMovingDate"),currentHome:val("qCurrentHome"),property:val("qProperty"),
    municipality:val("qMunicipality"),myNumber:val("qMyNumber"),vehicle:val("qVehicle"),
    occupation:val("qOccupation"),living:val("qLiving"),luggage:val("qLuggage")
  };
}

function fillQuestions(p){
  const fields={qName:p.name,qMovingDate:p.movingDate||data.movingDate,qCurrentHome:p.currentHome,
    qProperty:p.property,qMunicipality:p.municipality,qMyNumber:p.myNumber,qVehicle:p.vehicle,
    qOccupation:p.occupation,qLiving:p.living,qLuggage:p.luggage};
  Object.entries(fields).forEach(([id,value])=>document.getElementById(id).value=value||"");
  const [year,month,day]=(p.birthDate||"").split("-");
  document.getElementById("qBirthYear").value=year||"";
  document.getElementById("qBirthMonth").value=month||"";
  updateBirthDays(day||"");
}

function renderSetupReview(){
  const p=readQuestions(),root=document.getElementById("setupReview");
  root.replaceChildren();
  const selected=id=>document.getElementById(id).selectedOptions[0]?.textContent||"未設定";
  const groups=[
    {title:"情報登録",step:0,rows:[["ニックネーム",p.name],["生年月日",p.birthDate.replaceAll("-","/")]]},
    {title:"初期設定",step:1,rows:[["引っ越し予定日",p.movingDate||"未定"],["現在の住まい",selected("qCurrentHome")],
      ["引っ越し先の物件",selected("qProperty")],["市区町村",selected("qMunicipality")],
      ["マイナンバーカード",selected("qMyNumber")],["車・バイク",selected("qVehicle")],
      ["仕事・学校",selected("qOccupation")],["生活スタイル",selected("qLiving")],["荷物の量",selected("qLuggage")]]}
  ];
  groups.forEach(group=>{
    const section=document.createElement("section");section.className="setup-review-group";
    const header=document.createElement("div");header.className="setup-review-heading";
    const title=document.createElement("h3");title.textContent=group.title;
    const edit=document.createElement("button");edit.type="button";edit.dataset.editStep=String(group.step);edit.textContent="変更";
    header.append(title,edit);section.append(header);
    const list=document.createElement("dl");
    group.rows.forEach(([label,value])=>{
      const row=document.createElement("div"),term=document.createElement("dt"),description=document.createElement("dd");
      term.textContent=label;description.textContent=value||"未設定";row.append(term,description);list.append(row);
    });
    section.append(list);root.append(section);
  });
}

function generateInitialData(){
  const p=data.profile;
  data.tasks=[];
  const add=(name,detail)=>data.tasks.push({id:crypto.randomUUID(),name,detail,completed:false});
  if(p.property==="looking") add("引っ越し先を探す","希望条件を整理して物件を比較する");
  add("引っ越し費用を確認する","荷物量・距離をもとに概算");
  if(p.property==="found") add("物件情報を登録する","家賃・敷金・礼金などを登録");
  add("電気の使用開始を申し込む","入居日に合わせて申し込み");
  add("ガスの使用開始を申し込む","開栓立ち会いが必要か確認");
  add("水道の使用開始を申し込む","新居の水道事業者を確認");
  if(p.municipality==="different") add("転出届を確認する","引っ越し前の自治体の手続きを確認");
  if(p.municipality==="same") add("転居届を確認する","同一市区町村内の住所変更を確認");
  if(p.myNumber==="yes") add("マイナンバーカードの住所変更を確認する","必要な手続きを確認");
  if(["worker","student"].includes(p.occupation)) add("勤務先・学校の住所変更を確認する","担当窓口と期限を確認");
  add("郵便物の転送を申し込む","日本郵便の転居・転送サービスを確認");
  add("銀行・クレジットカードの住所を変更する","利用サービスを洗い出す");
  if(p.vehicle!=="none") add("車・バイクの住所変更を確認する","登録・保険などを確認");
  add("荷造りをする","不要なものを整理して梱包");
  add("引っ越し当日の準備をする","鍵・重要書類などを確認");
  data.procedures={};
}

