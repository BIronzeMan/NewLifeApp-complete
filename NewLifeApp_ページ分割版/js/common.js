let pendingSave=Promise.resolve(true);
let data = defaultData();
window.getAppData = function () {
  return data;
};

// ログインしているユーザーの保存キーを作る
function getUserStorageKey() {
  const user = window.firebaseAuth?.currentUser;

  if (!user) {
    return null;
  }

  return "newLifeAppData_v2_" + user.uid;
}


// Firestoreから取得したデータをアプリに反映
window.setAppData = function (newData) {
  data = newData;

  const key = getUserStorageKey();

  if (key) {
    localStorage.setItem(key, JSON.stringify(data));
  }
};


// この端末に保存されているユーザーデータを読み込む
window.loadUserLocalData = function () {
  const key = getUserStorageKey();

  if (!key) {
    return null;
  }

  const savedData = localStorage.getItem(key);

  if (!savedData) {
    return null;
  }

  try {
    return JSON.parse(savedData);
  } catch (error) {
    console.error("ローカルデータ読み込みエラー:", error);
    return null;
  }
};


// 新しいユーザー用に初期化
window.resetAppData = function () {
  data = defaultData();

  const key = getUserStorageKey();

  if (key) {
    localStorage.setItem(key, JSON.stringify(data));
  }
};
let currentOnboardingStep = 0;

function defaultData(){
  return {profile:null, tasks:[], procedures:{}, property:{}, movingDate:"", calendarEvents:[], selectedAppliances:["fridge","washer","microwave","rice"], people:"1", luggage:"normal", distance:"short"};
}
function loadData(){
  try{return JSON.parse(localStorage.getItem(KEY)) || defaultData()}catch(e){return defaultData()}
}
function saveData() {

  const key = getUserStorageKey();

  // ログイン中のユーザー専用領域に保存
  if (key) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // Firestoreにも保存
  if (window.saveToFirestore) {
    return pendingSave=window.saveToFirestore(data).then(result=>{
      if(result===false)toast("クラウドへの保存に失敗しました。接続を確認してください。");
      return result!==false;
    }).catch(error=>{console.error(error);toast("保存できませんでした。");return false});
  }
}
function yen(n){return Number(n||0).toLocaleString()+"円"}
function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1800)}

function renderAll(){if(typeof renderHome==="function")renderHome();if(typeof renderTasks==="function")renderTasks();if(typeof renderCost==="function")renderCost();if(typeof renderSchedule==="function")renderSchedule();if(typeof renderAppliances==="function")renderAppliances()}
function val(id){return document.getElementById(id).value}
function num(id){return Number(document.getElementById(id).value||0)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function timingText(v){return {oneMonth:"1か月以内", "1month":"1か月以内","2-3months":"2～3か月以内",later:"3か月以上先",unknown:"まだ未定"}[v]||"未設定"}
function propertyText(v){return {found:"物件決定済み",looking:"物件を探している"}[v]||"未設定"}
function municipalityText(v){return {same:"同じ市区町村",different:"別の市区町村",unknown:"まだ未定"}[v]||"未設定"}
function vehicleText(v){return {none:"なし",car:"車",bike:"バイク",both:"車・バイク"}[v]||"未設定"}
function occupationText(v){return {worker:"仕事あり",student:"学生",other:"その他"}[v]||"未設定"}


