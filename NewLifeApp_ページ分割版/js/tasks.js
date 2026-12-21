function initTasks() {
  document.getElementById("addTaskBtn").addEventListener("click", addTask);
  document.getElementById("taskInput").addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing) addTask();
  });
}

function addTask() {
  const input = document.getElementById("taskInput"), name = input.value.trim();
  const detail = document.getElementById("taskDetailInput");
  if (!name) { toast("やることを入力してください"); return; }
  data.tasks.push({id:crypto.randomUUID(), name, detail:detail.value.trim(), completed:false});
  input.value = ""; detail.value = "";
  saveData(); renderAll(); toast("追加しました");
}

function renderTasks() {
  const list = document.getElementById("taskList");
  if (!list) return;
  const expanded = new Set(Array.from(list.querySelectorAll("details[open]"), el => el.dataset.key));
  const procedures = activeProcedures().map(p => ({
    key:"procedure:" + p.id, name:p.title, completed:!!data.procedures[p.id], procedure:p
  }));
  const tasks = data.tasks.map(t => ({
    key:"task:" + t.id, name:t.name, completed:!!t.completed, task:t
  }));
  const items = [...procedures, ...tasks];
  list.replaceChildren();
  items.forEach(item => {
    const row = document.createElement("div");
    row.className = "task-item unified-task" + (item.completed ? " completed" : "");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox"; checkbox.checked = item.completed;
    checkbox.setAttribute("aria-label", item.name + " の完了状態");
    checkbox.addEventListener("change", () => {
      if (item.procedure) data.procedures[item.procedure.id] = checkbox.checked;
      else item.task.completed = checkbox.checked;
      saveData(); renderAll();
    });
    const details = document.createElement("details");
    details.dataset.key = item.key; details.open = expanded.has(item.key);
    const summary = document.createElement("summary");
    const name = document.createElement("span"); name.className = "task-name"; name.textContent = item.name;
    summary.appendChild(name);
    const arrow = document.createElement("span"); arrow.className = "task-expand-arrow"; arrow.textContent = "⌄"; arrow.setAttribute("aria-hidden", "true"); summary.appendChild(arrow);
    const body = document.createElement("div"); body.className = "unified-task-detail";
    if (item.procedure) {
      const description = document.createElement("p"); description.textContent = item.procedure.desc; body.appendChild(description);
      const steps = document.createElement("ol");
      item.procedure.steps.forEach(step => { const li = document.createElement("li"); li.textContent = step; steps.appendChild(li); });
      body.appendChild(steps);
      const link = document.createElement("a"); link.className = "procedure-link"; link.href = item.procedure.url;
      link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "公式サイトで詳しく確認 →"; body.appendChild(link);
    } else {
      const note = document.createElement("p");
      note.textContent = item.task.detail && item.task.detail !== "自分で追加" ? item.task.detail : "詳細メモはありません。";
      body.appendChild(note);
      const del = document.createElement("button"); del.type = "button"; del.className = "delete-button"; del.textContent = "削除";
      del.addEventListener("click", () => { data.tasks = data.tasks.filter(t => t.id !== item.task.id); saveData(); renderAll(); });
      body.appendChild(del);
    }
    details.append(summary, body); row.append(checkbox, details); list.appendChild(row);
  });
  if (!items.length) list.textContent = "やることはまだありません。";
  const done = items.filter(i => i.completed).length;
  document.getElementById("taskProgress").textContent = "完了：" + done + " / " + items.length;
  document.getElementById("taskProgressBar").style.width = (items.length ? Math.round(done / items.length * 100) : 0) + "%";
}
