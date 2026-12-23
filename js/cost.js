function initCost() {
  document.getElementById("savePropertyBtn")?.addEventListener("click",saveProperty);
  ["people","luggage","distance"].forEach(id => document.getElementById(id)?.addEventListener("change",() => {
    data[id]=val(id);
    if(id==="luggage" && data.profile) { data.profile.luggage=data[id]; syncProfileTasks(); }
    saveData();
    renderCost();
  }));
}

function renderAppliances() {
  const list=document.getElementById("applianceList");
  if(!list) {
    return;
  }
  list.innerHTML="";
  appliances.forEach(a => {
    const row=document.createElement("div");
    row.className="appliance-item";
    row.innerHTML=`<input type="checkbox" ${data.selectedAppliances.includes(a.id)? "checked":""}><div class="appliance-info"><strong>${a.name}</strong><small>${a.category}・目安価格</small></div><span class="appliance-price">${yen(a.price)}</span>`;
    row.querySelector("input").addEventListener("change",e => {
      if(e.target.checked) {
        data.selectedAppliances.push(a.id);
      }
      else {
        data.selectedAppliances=data.selectedAppliances.filter(id => id!==a.id);
      }
      saveData();
      renderCost();
    });
    list.appendChild(row);
  });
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
    ["people","luggage","distance"].forEach(id => document.getElementById(id).value=data[id]);
  }
  const moving=calcMoving(),furniture=calcFurniture(),p=data.property;
  const total=["rent","managementFee","deposit","keyMoney","brokerage","other"].reduce((sum,key) => sum+Number(p[key]||0),0)+moving+furniture;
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

function calcMoving() {
  let base=30000;
  const people={ 1: 0,2: 20000,3: 40000 }[data.people]||0;
  const lug={ small: 0,normal: 10000,large: 20000 }[data.luggage]||0;
  const dist={ short: 0,middle: 20000,long: 50000 }[data.distance]||0;
  return base+people+lug+dist;
}

function calcFurniture() { return data.selectedAppliances.reduce((sum,id) => sum+(appliances.find(a => a.id===id)?.price||0),0); }




