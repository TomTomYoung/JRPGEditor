import { mergeLegacyMaps, parseUnifiedMap, serializeUnifiedMap } from "./unified-map.mjs";
import { createUnifiedPreviewModel } from "./unified-preview-model.mjs";
import { createCellSelectionChannel } from "./cell-selection-channel.mjs";

const $ = selector => document.querySelector(selector);
let selectedCoordinate = null;

function showSelectedCoordinate(x, y) {
  selectedCoordinate = { x, y };
  document.querySelectorAll(".preview-cell").forEach(card => {
    card.classList.toggle("selected", Number(card.dataset.x) === x && Number(card.dataset.y) === y);
  });
}

const selectionChannel = createCellSelectionChannel({
  source: "unified-preview",
  onSelection: ({ x, y, source }) => {
    showSelectedCoordinate(x, y);
    setStatus(`(${x},${y}) を ${source} から受信しました。`);
  },
});

function setStatus(message, error = false) {
  const status = $("#previewStatus");
  status.textContent = message;
  status.classList.toggle("error", error);
}

function renderMap(map) {
  const model = createUnifiedPreviewModel(map);
  $("#previewTitle").textContent = model.title;
  $("#previewMeta").textContent = `${model.type} / ${model.width}×${model.height} cells / ${model.cellResolution}px`;
  const grid = $("#previewGrid");
  grid.textContent = "";
  grid.style.gridTemplateColumns = `repeat(${model.width}, minmax(104px, 1fr))`;
  for (const cell of model.cells) {
    const card = document.createElement("article");
    card.className = `preview-cell ${cell.passable ? "passable" : "blocked"}`;
    card.tabIndex = 0;
    card.dataset.x = String(cell.x);
    card.dataset.y = String(cell.y);
    const selectCell = () => {
      showSelectedCoordinate(cell.x, cell.y);
      selectionChannel.publish(cell.x, cell.y);
      setStatus(`(${cell.x},${cell.y}) をcurrent cellとして送信しました。`);
    };
    card.addEventListener("click", selectCell);
    card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectCell(); } });
    const image = document.createElement("div");
    image.className = "preview-image";
    if (cell.bakedImage) {
      const img = document.createElement("img");
      img.src = cell.bakedImage;
      img.alt = `Visual cell ${cell.x},${cell.y}`;
      image.appendChild(img);
    } else {
      image.textContent = "visualなし";
    }
    const heading = document.createElement("strong");
    heading.textContent = `(${cell.x},${cell.y}) tile ${cell.tileId}`;
    const detail = document.createElement("span");
    detail.textContent = `${cell.terrain} / ${cell.passable ? "通行可" : "通行不可"}`;
    const extra = document.createElement("small");
    extra.textContent = [cell.eventType && `event: ${cell.eventType}`, cell.encounterZone && `encounter: ${cell.encounterZone}`, `${cell.layerCount} layers`].filter(Boolean).join(" / ");
    card.append(image, heading, detail, extra);
    grid.appendChild(card);
  }
  if (selectedCoordinate) showSelectedCoordinate(selectedCoordinate.x, selectedCoordinate.y);
  setStatus(`${model.cells.length}セルを読取専用で表示しました。`);
}

function parseBox(selector, label) {
  const text = $(selector).value.trim();
  if (!text) throw new Error(`${label}を入力してください。`);
  return JSON.parse(text);
}

$("#renderUnified").addEventListener("click", () => {
  try {
    renderMap(parseUnifiedMap($("#unifiedJson").value));
  } catch (error) {
    setStatus(error.message, true);
  }
});

$("#mergeLegacy").addEventListener("click", () => {
  try {
    const map = mergeLegacyMaps(parseBox("#gameplayJson", "gameplay JSON"), parseBox("#visualJson", "visual JSON"));
    $("#unifiedJson").value = serializeUnifiedMap(map);
    renderMap(map);
  } catch (error) {
    setStatus(error.message, true);
  }
});

for (const [inputSelector, boxSelector] of [["#gameplayFile", "#gameplayJson"], ["#visualFile", "#visualJson"], ["#unifiedFile", "#unifiedJson"]]) {
  $(inputSelector).addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    $(boxSelector).value = await file.text();
    event.target.value = "";
    setStatus(`${file.name}を読み込みました。`);
  });
}
