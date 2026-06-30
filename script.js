const STORAGE_KEYS = {
  TIMER: "summer-study-planner-timer-v1",
  QUICK_MEMO: "summer-study-planner-quick-memo-v1",
  NOTES: "summer-study-planner-notes-v1",
  GALLERY: "summer-study-planner-gallery-v1"
};

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);

const todayText = $("#todayText");
const summarySessions = $("#summarySessions");
const summaryStudyTime = $("#summaryStudyTime");
const summaryNotes = $("#summaryNotes");
const summaryImages = $("#summaryImages");
const timerDisplay = $("#timerDisplay");
const timerModeBadge = $("#timerModeBadge");
const focusMinutesInput = $("#focusMinutes");
const shortBreakMinutesInput = $("#shortBreakMinutes");
const longBreakMinutesInput = $("#longBreakMinutes");
const startPauseBtn = $("#startPauseBtn");
const resetTimerBtn = $("#resetTimerBtn");
const skipTimerBtn = $("#skipTimerBtn");
const cycleText = $("#cycleText");
const sessionCount = $("#sessionCount");
const quickMemo = $("#quickMemo");
const saveQuickMemoBtn = $("#saveQuickMemoBtn");
const clearQuickMemoBtn = $("#clearQuickMemoBtn");
const quickMemoMessage = $("#quickMemoMessage");
const newNoteBtn = $("#newNoteBtn");
const tabs = $$(".tab");
const noteSearchInput = $("#noteSearchInput");
const noteList = $("#noteList");
const noteDateInput = $("#noteDateInput");
const noteSubjectInput = $("#noteSubjectInput");
const noteTitleInput = $("#noteTitleInput");
const memoContentInput = $("#memoContentInput");
const codeLanguageInput = $("#codeLanguageInput");
const codeContentInput = $("#codeContentInput");
const codePreview = $("#codePreview");
const copyCodeBtn = $("#copyCodeBtn");
const markdownContentInput = $("#markdownContentInput");
const markdownPreview = $("#markdownPreview");
const saveNoteBtn = $("#saveNoteBtn");
const deleteNoteBtn = $("#deleteNoteBtn");
const noteMessage = $("#noteMessage");
const imageTitleInput = $("#imageTitleInput");
const imageDescInput = $("#imageDescInput");
const imageInput = $("#imageInput");
const addImageBtn = $("#addImageBtn");
const galleryGrid = $("#galleryGrid");
const galleryMessage = $("#galleryMessage");
const imageDialog = $("#imageDialog");
const closeDialogBtn = $("#closeDialogBtn");
const dialogImage = $("#dialogImage");
const dialogTitle = $("#dialogTitle");
const dialogDesc = $("#dialogDesc");

let timer = {
  mode: "focus",
  remainingSeconds: 25 * 60,
  isRunning: false,
  intervalId: null,
  cycle: 1,
  sessionsToday: 0,
  studySecondsToday: 0,
  lastSavedDate: todayKey()
};
let notes = loadJson(STORAGE_KEYS.NOTES, []);
let selectedNoteId = null;
let activeNoteType = "memo";
let gallery = loadJson(STORAGE_KEYS.GALLERY, []);
let selectedImageData = null;

function init() {
  todayText.textContent = new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
  initTimer();
  initQuickMemo();
  initNotes();
  initGallery();
  updateSummary();
}
function loadJson(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; } }
function saveJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function makeId(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c])); }

function initTimer() {
  const saved = loadJson(STORAGE_KEYS.TIMER, null);
  if (saved && saved.lastSavedDate === todayKey()) {
    timer.sessionsToday = saved.sessionsToday || 0;
    timer.studySecondsToday = saved.studySecondsToday || 0;
    timer.cycle = saved.cycle || 1;
  }
  setTimerMode("focus", false);
  renderTimer();
  startPauseBtn.addEventListener("click", toggleTimer);
  resetTimerBtn.addEventListener("click", resetTimer);
  skipTimerBtn.addEventListener("click", completeCurrentTimer);
  [focusMinutesInput, shortBreakMinutesInput, longBreakMinutesInput].forEach(input => input.addEventListener("change", () => { if (!timer.isRunning) setTimerMode(timer.mode); }));
}
function getModeSeconds(mode) { if (mode === "focus") return Number(focusMinutesInput.value || 25) * 60; if (mode === "shortBreak") return Number(shortBreakMinutesInput.value || 5) * 60; return Number(longBreakMinutesInput.value || 15) * 60; }
function setTimerMode(mode, shouldRender = true) { timer.mode = mode; timer.remainingSeconds = getModeSeconds(mode); if (shouldRender) renderTimer(); }
function toggleTimer() { timer.isRunning ? pauseTimer() : startTimer(); }
function startTimer() { timer.isRunning = true; startPauseBtn.textContent = "일시정지"; timer.intervalId = setInterval(tickTimer, 1000); renderTimer(); }
function pauseTimer() { timer.isRunning = false; startPauseBtn.textContent = "시작"; clearInterval(timer.intervalId); timer.intervalId = null; persistTimer(); renderTimer(); }
function tickTimer() { timer.remainingSeconds -= 1; if (timer.mode === "focus") timer.studySecondsToday += 1; if (timer.remainingSeconds <= 0) { completeCurrentTimer(); return; } renderTimer(); persistTimer(); }
function resetTimer() { pauseTimer(); setTimerMode(timer.mode); }
function completeCurrentTimer() { pauseTimer(); if (timer.mode === "focus") { timer.sessionsToday += 1; timer.cycle += 1; if (timer.cycle > 4) { timer.cycle = 1; setTimerMode("longBreak"); } else setTimerMode("shortBreak"); } else setTimerMode("focus"); persistTimer(); renderTimer(); updateSummary(); }
function persistTimer() { saveJson(STORAGE_KEYS.TIMER, { lastSavedDate: todayKey(), sessionsToday: timer.sessionsToday, studySecondsToday: timer.studySecondsToday, cycle: timer.cycle }); }
function renderTimer() { const m = Math.floor(timer.remainingSeconds / 60); const s = timer.remainingSeconds % 60; timerDisplay.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`; timerModeBadge.textContent = timer.mode === "focus" ? "집중" : timer.mode === "shortBreak" ? "짧은 휴식" : "긴 휴식"; sessionCount.textContent = timer.sessionsToday; cycleText.textContent = `${timer.cycle} / 4`; updateSummary(); }

function initQuickMemo() {
  quickMemo.value = localStorage.getItem(STORAGE_KEYS.QUICK_MEMO) || "";
  saveQuickMemoBtn.addEventListener("click", () => { localStorage.setItem(STORAGE_KEYS.QUICK_MEMO, quickMemo.value); quickMemoMessage.textContent = "빠른 메모가 저장되었습니다."; });
  clearQuickMemoBtn.addEventListener("click", () => { quickMemo.value = ""; localStorage.removeItem(STORAGE_KEYS.QUICK_MEMO); quickMemoMessage.textContent = "빠른 메모를 비웠습니다."; });
}

function initNotes() {
  noteDateInput.value = todayKey();
  tabs.forEach(tab => tab.addEventListener("click", () => { activeNoteType = tab.dataset.noteType; switchNoteType(activeNoteType); clearNoteForm(false); renderNotes(); }));
  newNoteBtn.addEventListener("click", () => clearNoteForm(true));
  saveNoteBtn.addEventListener("click", saveCurrentNote);
  deleteNoteBtn.addEventListener("click", deleteCurrentNote);
  noteSearchInput.addEventListener("input", renderNotes);
  codeContentInput.addEventListener("input", renderCodePreview);
  markdownContentInput.addEventListener("input", renderMarkdownPreview);
  copyCodeBtn.addEventListener("click", copyCurrentCode);
  switchNoteType("memo"); renderNotes(); renderCodePreview(); renderMarkdownPreview();
}
function switchNoteType(type) { activeNoteType = type; tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.noteType === type)); $$(".editor-panel").forEach(panel => panel.classList.remove("active")); if (type === "memo") $("#memoPanel").classList.add("active"); if (type === "code") $("#codePanel").classList.add("active"); if (type === "markdown") $("#markdownPanel").classList.add("active"); }
function clearNoteForm(showMessage = true) { selectedNoteId = null; noteDateInput.value = todayKey(); noteSubjectInput.value = ""; noteTitleInput.value = ""; memoContentInput.value = ""; codeLanguageInput.value = "JavaScript"; codeContentInput.value = ""; markdownContentInput.value = ""; renderCodePreview(); renderMarkdownPreview(); if (showMessage) noteMessage.textContent = "새 노트를 작성하세요."; renderNotes(); }
function saveCurrentNote() { const base = { type: activeNoteType, date: noteDateInput.value || todayKey(), subject: noteSubjectInput.value.trim(), title: noteTitleInput.value.trim(), updatedAt: new Date().toISOString() }; let payload = {}; if (activeNoteType === "memo") payload = { content: memoContentInput.value.trim() }; if (activeNoteType === "code") payload = { language: codeLanguageInput.value, content: codeContentInput.value }; if (activeNoteType === "markdown") payload = { content: markdownContentInput.value }; if (!base.subject && !base.title && !payload.content) { noteMessage.textContent = "저장할 내용을 입력해 주세요."; return; } if (selectedNoteId) { const target = notes.find(n => n.id === selectedNoteId); if (target) Object.assign(target, base, payload); noteMessage.textContent = "노트가 수정되었습니다."; } else { const note = { id: makeId("note"), createdAt: new Date().toISOString(), ...base, ...payload }; notes.push(note); selectedNoteId = note.id; noteMessage.textContent = "새 노트가 저장되었습니다."; } saveJson(STORAGE_KEYS.NOTES, notes); renderNotes(); updateSummary(); }
function deleteCurrentNote() { if (!selectedNoteId) { noteMessage.textContent = "삭제할 노트를 먼저 선택해 주세요."; return; } const target = notes.find(n => n.id === selectedNoteId); if (!confirm(`"${target?.title || "제목 없음"}" 노트를 삭제할까요?`)) return; notes = notes.filter(n => n.id !== selectedNoteId); saveJson(STORAGE_KEYS.NOTES, notes); clearNoteForm(false); noteMessage.textContent = "노트가 삭제되었습니다."; updateSummary(); }
function renderNotes() { const keyword = noteSearchInput.value.trim().toLowerCase(); const filtered = notes.filter(n => n.type === activeNoteType).filter(n => !keyword || [n.title, n.subject, n.content, n.language].join(" ").toLowerCase().includes(keyword)).sort((a,b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))); if (filtered.length === 0) { noteList.innerHTML = `<li class="empty">저장된 노트가 없습니다.</li>`; return; } noteList.innerHTML = ""; filtered.forEach(note => { const item = document.createElement("li"); const button = document.createElement("button"); button.type = "button"; button.className = note.id === selectedNoteId ? "active" : ""; button.innerHTML = `<div class="note-list-title">${escapeHtml(note.title || "제목 없음")}</div><div class="note-list-meta">${escapeHtml(note.date || "-")} · ${escapeHtml(note.subject || "과목 없음")}</div>`; button.addEventListener("click", () => loadNote(note)); item.appendChild(button); noteList.appendChild(item); }); }
function loadNote(note) { selectedNoteId = note.id; switchNoteType(note.type); noteDateInput.value = note.date || todayKey(); noteSubjectInput.value = note.subject || ""; noteTitleInput.value = note.title || ""; memoContentInput.value = note.type === "memo" ? note.content || "" : ""; codeLanguageInput.value = note.language || "JavaScript"; codeContentInput.value = note.type === "code" ? note.content || "" : ""; markdownContentInput.value = note.type === "markdown" ? note.content || "" : ""; renderCodePreview(); renderMarkdownPreview(); renderNotes(); noteMessage.textContent = "노트를 불러왔습니다."; }
function renderCodePreview() { codePreview.textContent = codeContentInput.value || "// 코드 미리보기가 여기에 표시됩니다."; }
async function copyCurrentCode() { try { await navigator.clipboard.writeText(codeContentInput.value); noteMessage.textContent = "코드를 클립보드에 복사했습니다."; } catch { noteMessage.textContent = "브라우저에서 복사를 허용하지 않았습니다."; } }
function renderMarkdownPreview() { markdownPreview.innerHTML = convertMarkdown(markdownContentInput.value || "마크다운 미리보기가 여기에 표시됩니다."); }
function convertMarkdown(text) { const escaped = escapeHtml(text); return escaped.replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>").replace(/^### (.*$)/gim, "<h3>$1</h3>").replace(/^## (.*$)/gim, "<h2>$1</h2>").replace(/^# (.*$)/gim, "<h1>$1</h1>").replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>").replace(/\*(.*?)\*/gim, "<em>$1</em>").replace(/`(.*?)`/gim, "<code>$1</code>").replace(/^- (.*$)/gim, "• $1").replace(/\n/g, "<br>"); }

function initGallery() { imageInput.addEventListener("change", handleImageSelect); addImageBtn.addEventListener("click", addImageToGallery); closeDialogBtn.addEventListener("click", () => imageDialog.close()); renderGallery(); }
function handleImageSelect(event) { const file = event.target.files[0]; if (!file) { selectedImageData = null; return; } if (!file.type.startsWith("image/")) { galleryMessage.textContent = "이미지 파일만 업로드할 수 있습니다."; selectedImageData = null; return; } if (file.size > 1024 * 1024 * 2) galleryMessage.textContent = "이미지는 2MB 이하를 권장합니다."; const reader = new FileReader(); reader.onload = () => { selectedImageData = reader.result; galleryMessage.textContent = "이미지가 선택되었습니다. 제목을 입력하고 추가하세요."; }; reader.readAsDataURL(file); }
function addImageToGallery() { if (!selectedImageData) { galleryMessage.textContent = "먼저 이미지를 선택해 주세요."; return; } const item = { id: makeId("image"), title: imageTitleInput.value.trim() || "제목 없는 이미지", description: imageDescInput.value.trim(), imageData: selectedImageData, createdAt: new Date().toISOString() }; gallery.unshift(item); saveJson(STORAGE_KEYS.GALLERY, gallery); imageTitleInput.value = ""; imageDescInput.value = ""; imageInput.value = ""; selectedImageData = null; galleryMessage.textContent = "이미지가 갤러리에 추가되었습니다."; renderGallery(); updateSummary(); }
function renderGallery() { if (gallery.length === 0) { galleryGrid.innerHTML = `<div class="empty">저장된 이미지가 없습니다.</div>`; return; } galleryGrid.innerHTML = ""; gallery.forEach(item => { const card = document.createElement("article"); card.className = "gallery-item"; card.innerHTML = `<img src="${item.imageData}" alt="${escapeHtml(item.title)}" /><div class="gallery-body"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description || "설명 없음")}</p><button class="danger" type="button">삭제</button></div>`; card.querySelector("img").addEventListener("click", () => openImageDialog(item)); card.querySelector("button").addEventListener("click", () => deleteGalleryImage(item.id)); galleryGrid.appendChild(card); }); }
function openImageDialog(item) { dialogImage.src = item.imageData; dialogTitle.textContent = item.title; dialogDesc.textContent = item.description || "설명 없음"; imageDialog.showModal(); }
function deleteGalleryImage(id) { if (!confirm("이미지를 삭제할까요?")) return; gallery = gallery.filter(item => item.id !== id); saveJson(STORAGE_KEYS.GALLERY, gallery); galleryMessage.textContent = "이미지가 삭제되었습니다."; renderGallery(); updateSummary(); }
function updateSummary() { summarySessions.textContent = timer.sessionsToday || 0; summaryStudyTime.textContent = `${Math.floor((timer.studySecondsToday || 0) / 60)}분`; summaryNotes.textContent = notes.length; summaryImages.textContent = `${gallery.length}장`; }

init();
