// ==========================================
// SECURESHARE - JAVASCRIPT
// ==========================================

// DOM HELPER

const $ = id => document.getElementById(id);

// GLOBAL VARIABLES

let selectedFile = null;
let progress = 0;
let uploading = false;
let transferTimer = null;
let history = [];

// SAFE LOCAL STORAGE

function readStorage(key, fallback) {
    try {
        return localStorage.getItem(key) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        console.warn("Local storage unavailable.");
    }
}

function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch {
        console.warn("Local storage unavailable.");
    }
}

// LOAD SAVED HISTORY

try {
    const data = JSON.parse(
        readStorage("history", "[]")
    );

    history = Array.isArray(data) ? data : [];

} catch {
    history = [];
}

// SHOW AND HIDE ELEMENTS

function show(id) {
    $(id).classList.remove("hidden");
}

function hide(id) {
    $(id).classList.add("hidden");
}

// ==========================================
// LOGIN SYSTEM
// ==========================================

function checkLogin() {

    const user = readStorage("currentUser", "");

    if (user) {

        hide("loginPage");
        show("dashboard");

        $("activeUser").textContent = user;
        $("settingsUser").textContent = user;

        renderHistory();

    } else {

        show("loginPage");
        hide("dashboard");
    }
}

$("loginForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const username = $("username").value.trim();
    const password = $("password").value.trim();

    if (!username || password.length < 4) {

        $("loginError").textContent =
            "Enter a valid ID and at least 4 password characters.";

        show("loginError");
        return;
    }

    saveStorage("currentUser", username);

    hide("loginError");

    $("loginForm").reset();

    hide("loginPage");
    show("dashboard");

    $("activeUser").textContent = username;
    $("settingsUser").textContent = username;

    renderHistory();
});

// LOGOUT

$("logoutBtn").addEventListener("click", function() {

    resetTransfer();

    removeStorage("currentUser");

    switchTab("home");

    hide("dashboard");
    show("loginPage");
});

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

function switchTab(tab) {

    const pages = ["home", "history", "settings"];

    pages.forEach(page => {

        $(page + "Page").classList.toggle(
            "hidden",
            page !== tab
        );
    });

    document.querySelectorAll(".nav-item")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.tab === tab
            );
        });

    if (tab === "history") {
        renderHistory();
    }
}

document.querySelectorAll(".nav-item")
    .forEach(button => {

        button.addEventListener("click", function() {

            switchTab(button.dataset.tab);

        });
    });

// ==========================================
// FILE SELECTION
// ==========================================

$("browseBtn").addEventListener("click", function() {

    $("fileInput").click();

});

$("fileInput").addEventListener("change", function(e) {

    selectFile(e.target.files[0]);

});

function selectFile(file) {

    if (!file || uploading) return;

    selectedFile = file;

    $("fileName").textContent = file.name;
    $("fileSize").textContent = formatSize(file.size);

    show("selectedFile");
}

// ==========================================
// DRAG AND DROP
// ==========================================

const dropZone = $("dropZone");

["dragenter", "dragover"].forEach(eventName => {

    dropZone.addEventListener(eventName, function(e) {

        e.preventDefault();

        dropZone.classList.add("dragging");
    });
});

["dragleave", "drop"].forEach(eventName => {

    dropZone.addEventListener(eventName, function(e) {

        e.preventDefault();

        dropZone.classList.remove("dragging");
    });
});

dropZone.addEventListener("drop", function(e) {

    selectFile(e.dataTransfer.files[0]);

});

// PREVENT ACCIDENTAL FILE OPENING

document.addEventListener("dragover", function(e) {
    e.preventDefault();
});

document.addEventListener("drop", function(e) {
    e.preventDefault();
});

// ==========================================
// FORMAT FILE SIZE
// ==========================================

function formatSize(bytes) {

    if (!bytes) return "0 B";

    const units = ["B", "KB", "MB", "GB", "TB"];

    const index = Math.min(
        Math.max(
            0,
            Math.floor(Math.log(bytes) / Math.log(1024))
        ),
        units.length - 1
    );

    return (
        (bytes / Math.pow(1024, index)).toFixed(2)
        + " " + units[index]
    );
}

// ==========================================
// START ANIMATED FILE TRANSFER
// ==========================================

$("transferBtn").addEventListener("click", startTransfer);

function startTransfer() {

    if (!selectedFile || uploading) return;

    clearInterval(transferTimer);

    uploading = true;
    progress = 0;

    hide("selectionScreen");
    hide("successScreen");
    show("transferScreen");

    $("systemStatus").textContent = "Transferring";

    $("transferringFile").textContent =
        selectedFile.name;

    updateProgress();

    // SIX-SECOND SIMULATED TRANSFER

    transferTimer = setInterval(function() {

        progress = Math.min(progress + 2, 100);

        updateProgress();

        if (progress === 100) {

            clearInterval(transferTimer);

            transferTimer = null;

            completeTransfer();
        }

    }, 120);
}

// ==========================================
// UPDATE PROGRESS ANIMATION
// ==========================================

function updateProgress() {

    $("progressPercent").textContent =
        progress + "%";

    $("progressFill").style.width =
        progress + "%";

    $("progressRing").style.setProperty(
        "--progress",
        progress + "%"
    );

    $("progressRing").setAttribute(
        "aria-valuenow",
        progress
    );

    const processedBytes =
        selectedFile.size * progress / 100;

    $("transferMetadata").textContent =
        formatSize(processedBytes)
        + " / "
        + formatSize(selectedFile.size);
}

// ==========================================
// TRANSFER COMPLETION
// ==========================================

function completeTransfer() {

    uploading = false;

    hide("transferScreen");
    show("successScreen");

    $("systemStatus").textContent = "System Ready";

    const token = Math.random()
        .toString(36)
        .substring(2, 10);

    // DEMONSTRATION LINK ONLY

    const base = location.protocol === "file:"
        ? "https://secureshare.example"
        : location.origin;

    $("shareLink").value =
        base + "/download/" + token;

    // SAVE TRANSFER HISTORY

    const record = {

        id: Date.now(),

        name: selectedFile.name,

        size: selectedFile.size,

        date: new Date().toLocaleString()
    };

    history.unshift(record);

    saveStorage(
        "history",
        JSON.stringify(history)
    );

    renderHistory();
}

// ==========================================
// COPY SHARE LINK
// ==========================================

$("copyBtn").addEventListener("click", async function() {

    const link = $("shareLink").value;

    try {

        await navigator.clipboard.writeText(link);

        $("copyBtn").textContent = "Copied ✓";

    } catch {

        $("shareLink").focus();
        $("shareLink").select();

        try {

            const copied = document.execCommand("copy");

            if (copied) {
                $("copyBtn").textContent = "Copied ✓";
            } else {
                alert("Press Ctrl+C to copy the selected link.");
            }

        } catch {

            alert("Press Ctrl+C to copy the selected link.");
        }
    }
});

// ==========================================
// DOWNLOAD FILE
// ==========================================

$("downloadBtn").addEventListener("click", function() {

    if (!selectedFile) return;

    const url = URL.createObjectURL(selectedFile);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = selectedFile.name;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 1000);
});

// ==========================================
// RESET AND CANCEL TRANSFER
// ==========================================

function resetTransfer() {

    clearInterval(transferTimer);

    transferTimer = null;
    selectedFile = null;
    uploading = false;
    progress = 0;

    $("fileInput").value = "";

    $("progressPercent").textContent = "0%";

    $("progressFill").style.width = "0%";

    $("progressRing").style.setProperty(
        "--progress", "0%"
    );

    $("progressRing").setAttribute(
        "aria-valuenow", "0"
    );

    $("transferMetadata").textContent = "0 B / 0 B";

    $("copyBtn").textContent = "Copy";

    $("shareLink").value = "";

    $("systemStatus").textContent = "System Ready";

    dropZone.classList.remove("dragging");

    hide("selectedFile");
    hide("transferScreen");
    hide("successScreen");

    show("selectionScreen");
}

$("removeBtn").addEventListener(
    "click", resetTransfer
);

$("cancelBtn").addEventListener(
    "click", resetTransfer
);

$("anotherBtn").addEventListener(
    "click", resetTransfer
);

// ==========================================
// TRANSFER HISTORY
// ==========================================

function renderHistory() {

    const list = $("historyList");

    list.replaceChildren();

    $("historyCount").textContent = history.length;

    if (history.length === 0) {

        const empty = document.createElement("p");

        empty.textContent = "No transfers yet.";

        list.appendChild(empty);

        return;
    }

    history.forEach(item => {

        const row = document.createElement("div");
        row.className = "history-item";

        const icon = document.createElement("div");
        icon.className = "file-symbol";
        icon.textContent = "▤";

        const info = document.createElement("div");
        info.className = "file-info";

        const name = document.createElement("strong");
        name.textContent = item.name;

        const size = document.createElement("p");
        size.textContent = formatSize(item.size);

        const date = document.createElement("p");
        date.textContent = item.date;

        const status = document.createElement("span");
        status.className = "completed-label";
        status.textContent = "✓ Completed";

        info.append(name, size, date);

        row.append(icon, info, status);

        list.appendChild(row);
    });
}

// ==========================================
// CLEAR TRANSFER HISTORY
// ==========================================

$("clearHistoryBtn").addEventListener("click", function() {

    if (confirm("Clear transfer history?")) {

        history = [];

        saveStorage("history", "[]");

        renderHistory();
    }
});

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

checkLogin();
