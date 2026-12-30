
const $ = (selector) => document.querySelector(selector);

let monitors = [];
const busy = new Set();

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong");
  }

  return data;
}

function notify(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function formatTime(value) {
  if (!value) return "Not checked";

  return new Date(value).toLocaleString([], {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function render() {
  $("#total").textContent = monitors.length;

  const online = monitors.filter(m => m.status === "up").length;
  const offline = monitors.filter(m => m.status === "down").length;
  const times = monitors
    .filter(m => m.status === "up" && m.responseTime !== null)
    .map(m => m.responseTime);

  $("#online").textContent = online;
  $("#offline").textContent = offline;
  $("#average").textContent = times.length
    ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
    : "—";

  if (!monitors.length) {
    $("#monitorList").innerHTML = `
      <tr>
        <td colspan="5" class="empty">
          No APIs monitored yet. Add your first endpoint to get started.
        </td>
      </tr>`;
    return;
  }

  $("#monitorList").innerHTML = monitors.map(m => {
    const status = ["up", "down"].includes(m.status)
      ? m.status
      : "pending";

    return `
      <tr>
        <td>
          <span class="endpoint-name">${escapeHTML(m.name)}</span>
          <span class="endpoint-url">${escapeHTML(m.url)}</span>
        </td>
        <td>
          <span class="status ${status}">
            <span>●</span>
            ${status === "up" ? "Operational" :
              status === "down" ? "Down" : "Pending"}
          </span>
        </td>
        <td>${m.responseTime === null ? "—" : m.responseTime + " ms"}</td>
        <td>${formatTime(m.lastChecked)}</td>
        <td>
          <button class="action-btn" data-check="${m.id}"
            ${busy.has(m.id) ? "disabled" : ""}>↻ Check</button>
          <button class="action-btn delete-btn" data-delete="${m.id}">Delete</button>
        </td>
      </tr>`;
  }).join("");
}

async function loadMonitors() {
  try {
    monitors = await api("/api/monitors");
    render();
  } catch (error) {
    notify(error.message);
  }
}

function openModal() {
  $("#modal").hidden = false;
  $("#name").focus();
}

function closeModal() {
  $("#modal").hidden = true;
  $("#addForm").reset();
  $("#formError").textContent = "";
}

$("#openModal").addEventListener("click", openModal);
$("#closeModal").addEventListener("click", closeModal);

$("#modal").addEventListener("click", event => {
  if (event.target === $("#modal")) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

$("#addForm").addEventListener("submit", async event => {
  event.preventDefault();

  const name = $("#name").value.trim();
  const url = $("#url").value.trim();
  const button = $("#submitBtn");

  button.disabled = true;
  button.textContent = "Checking endpoint...";
  $("#formError").textContent = "";

  try {
    await api("/api/monitors", {
      method: "POST",
      body: JSON.stringify({ name, url })
    });

    closeModal();
    await loadMonitors();
    notify("Endpoint added successfully!");
  } catch (error) {
    $("#formError").textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Start monitoring →";
  }
});

$("#monitorList").addEventListener("click", async event => {
  const checkId = event.target.dataset.check;
  const deleteId = event.target.dataset.delete;

  if (checkId) {
    if (busy.has(checkId)) return;

    busy.add(checkId);
    render();

    try {
      await api(`/api/monitors/${checkId}/check`, {
        method: "POST"
      });
      await loadMonitors();
      notify("API check completed.");
    } catch (error) {
      notify(error.message);
    } finally {
      busy.delete(checkId);
      render();
    }
  }

  if (deleteId) {
    const monitor = monitors.find(m => m.id === deleteId);
    if (!monitor) return;

    if (!confirm(`Delete "${monitor.name}" from APIWatch?`)) return;

    try {
      await api(`/api/monitors/${deleteId}`, {
        method: "DELETE"
      });
      await loadMonitors();
      notify("Endpoint deleted.");
    } catch (error) {
      notify(error.message);
    }
  }
});

$("#refresh").addEventListener("click", async () => {
  $("#refresh").textContent = "Refreshing...";

  try {
    await loadMonitors();
    notify("Dashboard refreshed.");
  } finally {
    $("#refresh").textContent = "↻ Refresh";
  }
});

loadMonitors();

// Refresh displayed data periodically.
setInterval(loadMonitors, 15000);
