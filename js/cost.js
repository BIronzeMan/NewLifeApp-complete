function initCost() {
  document.getElementById("customFurnitureForm")?.addEventListener("submit",addCustomFurniture);
  document.getElementById("savePropertyBtn")?.addEventListener("click",saveProperty);
  ["movingSeason","movingDistance","movingHousehold"].forEach(id => document.getElementById(id)?.addEventListener("change",() => {
    const settings=getMovingSimulation();
    const key={movingSeason:"season",movingDistance:"distance",movingHousehold:"household"}[id];
    settings[key]=document.getElementById(id).value;
    data.movingSimulation=settings;
    saveData();
    renderAll();
  }));
}

function appliancePrice(id) {
  const item=appliances.find(a => a.id===id);
  const price=data.appliancePrices?.[id];
  return Number.isFinite(price)&&price>=0?price:(item?.price||0);
}

function renderAppliances() {
  const list=document.getElementById("applianceList");
  if(!list) return;
  list.replaceChildren();
  data.selectedAppliances=data.selectedAppliances||[];
  appliances.forEach(a => {
    const row=document.createElement("div");
    row.className="appliance-item";
    const check=document.createElement("input");
    check.type="checkbox";
    check.checked=data.selectedAppliances.includes(a.id);
    check.setAttribute("aria-label",a.name+"を合計に含める");
    check.addEventListener("change",() => {
      if(check.checked) data.selectedAppliances=[...new Set([...data.selectedAppliances,a.id])];
      else data.selectedAppliances=data.selectedAppliances.filter(id => id!==a.id);
      price.disabled=!check.checked;
      saveData();
      renderCost();
    });
    const info=document.createElement("div");
    info.className="appliance-info";
    const name=document.createElement("strong");
    name.textContent=a.name;
    const category=document.createElement("small");
    category.textContent=a.category+"・購入予定額";
    info.append(name,category);
    const price=document.createElement("input");
    price.className="appliance-price-input";
    price.type="number";
    price.min="0";
    price.step="1";
    price.value=appliancePrice(a.id);
    price.disabled=!check.checked;
    price.setAttribute("aria-label",a.name+"の購入予定額（円）");
    price.addEventListener("change",() => {
      const value=Number(price.value);
      if(price.value===""||!Number.isSafeInteger(value)||value<0) {
        price.value=appliancePrice(a.id);
        return;
      }
      data.appliancePrices=data.appliancePrices||{};
      data.appliancePrices[a.id]=value;
      saveData();
      renderCost();
    });
    const priceField=document.createElement("div");
    priceField.className="appliance-price-field";
    const unit=document.createElement("span");
    unit.textContent="円";
    unit.setAttribute("aria-hidden","true");
    priceField.append(price,unit);
    row.append(check,info,priceField);
    list.appendChild(row);
  });
  renderCustomFurniture();
}

function renderCustomFurniture() {
  const list=document.getElementById("customFurnitureList");
  if(!list) return;
  list.replaceChildren();
  for(const item of data.customFurniture||[]) {
    const row=document.createElement("div");
    row.className="appliance-item custom-furniture-item";
    const name=document.createElement("strong");
    name.className="appliance-info";
    name.textContent=item.name;
    const price=document.createElement("span");
    price.textContent=yen(item.price);
    const remove=document.createElement("button");
    remove.type="button";
    remove.className="text-button";
    remove.textContent="削除";
    remove.setAttribute("aria-label",item.name+"を削除");
    remove.addEventListener("click",() => {
      data.customFurniture=data.customFurniture.filter(entry => entry.id!==item.id);
      saveData();
      renderCustomFurniture();
      renderCost();
    });
    row.append(name,price,remove);
    list.appendChild(row);
  }
}

function addCustomFurniture(event) {
  event.preventDefault();
  const name=document.getElementById("customFurnitureName");
  const price=document.getElementById("customFurniturePrice");
  const value=Number(price.value);
  if(!name.value.trim()||price.value===""||!Number.isSafeInteger(value)||value<0) return;
  data.customFurniture=data.customFurniture||[];
  data.customFurniture.push({id:crypto.randomUUID(),name:name.value.trim(),price:value});
  event.currentTarget.reset();
  saveData();
  renderCustomFurniture();
  renderCost();
}
function renderCost() {
  if(document.getElementById("propertyName")) {
    const fields={
      propertyName: "name",
      rent: "rent",
      managementFee: "managementFee",
      deposit: "deposit",
      keyMoney: "keyMoney",
      brokerage: "brokerage",
      propertyOther: "other"
    };
    Object.entries(fields).forEach(([id,key]) => document.getElementById(id).value=data.property[key]||"");
    const settings=getMovingSimulation();
    document.getElementById("movingSeason").value=settings.season;
    document.getElementById("movingDistance").value=settings.distance;
    document.getElementById("movingHousehold").value=settings.household;
  }
  const moving=calcMoving(),furniture=calcFurniture(),p=data.property;
  const total=["rent","managementFee","deposit","keyMoney","brokerage","other"].reduce((sum,key) => sum+Number(p[key]||0),0)+moving+furniture;
  const seasonNote=document.getElementById("movingSeasonNote");
  if(seasonNote) seasonNote.textContent="適用時期 "+(movingSeason()==="busy"?"繁忙期":"通常期")+(getMovingSimulation().season==="auto"&&!data.movingDate?"（予定日未設定のため通常期）":"");
  for(const [id,value] of Object.entries({
    movingResult: moving,
    furnitureResult: furniture,
    totalResult: total,
    homeCostTotal: total
  })) {
    const el=document.getElementById(id);
    if(el) {
      el.textContent=yen(value);
    }
  }
}

function saveProperty() {
  data.property={
    name: val("propertyName"),
    rent: num("rent"),
    managementFee: num("managementFee"),
    deposit: num("deposit"),
    keyMoney: num("keyMoney"),
    brokerage: num("brokerage"),
    other: num("propertyOther")
  };
  saveData();
  renderAll();
  toast("物件情報を保存しました");
}

// SUUMO引越しの公開相場表の平均値。行は距離、列は人数・荷物量。
const movingRateTable={
  busy:[
    [45820,63096,84724,106861,128607,156251],
    [50745,69891,96915,121039,154500,195330],
    [62468,91056,131847,147909,194581,249245],
    [72728,113808,169273,211483,262309,331553],
    [83301,134159,232193,290570,336225,411840]
  ],
  normal:[
    [38823,51560,69572,86066,104442,146258],
    [41694,52909,76526,95967,124664,161350],
    [50772,69905,92949,110628,144206,197094],
    [60151,87867,121295,152137,190000,241764],
    [73830,106051,165795,205290,240513,349651]
  ]
};
const movingDistanceKeys=["d15","d50","d200","d500","dLong"];
const movingHouseholdKeys=["singleSmall","singleLarge","two","three","four","five"];
function getMovingSimulation() {
  const saved=data.movingSimulation||{};
  const distance={short:"d15",middle:"d200",long:"dLong"}[data.distance]||"d50";
  const household=data.people==="1"||!data.people
    ? (data.luggage==="large"?"singleLarge":"singleSmall")
    : data.people==="2"?"two":"three";
  return {
    season:["auto","busy","normal"].includes(saved.season)?saved.season:"auto",
    distance:movingDistanceKeys.includes(saved.distance)?saved.distance:distance,
    household:movingHouseholdKeys.includes(saved.household)?saved.household:household
  };
}
function movingSeason(settings=getMovingSimulation()) {
  if(settings.season!=="auto") return settings.season;
  const month=/^\d{4}-(\d{2})-\d{2}$/.exec(data.movingDate||"")?.[1];
  return month&&Number(month)>=2&&Number(month)<=4?"busy":"normal";
}
function calcMoving() {
  const settings=getMovingSimulation();
  const rate=movingRateTable[movingSeason(settings)][movingDistanceKeys.indexOf(settings.distance)]
    [movingHouseholdKeys.indexOf(settings.household)];
  return Math.round(rate/1000)*1000;
}

function calcFurniture() {
  const standard=(data.selectedAppliances||[]).reduce((sum,id) => sum+appliancePrice(id),0);
  return standard+(data.customFurniture||[]).reduce((sum,item) => sum+(Number.isFinite(item.price)&&item.price>=0?item.price:0),0);
}




