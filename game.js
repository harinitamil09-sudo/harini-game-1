const GRID_SIZE = 6;

const INITIAL_WALLS = new Set([
  "1,1", "1,2", "3,3", "4,1", "4,4"
]);

const FRAGMENTS = [
  {
    id: "frag-var",
    pos: "0,4",
    code: 'let key = "CUCKOO";',
    desc: "1. Declare the access key variable"
  },
  {
    id: "frag-if",
    pos: "2,2",
    code: 'if (key == "CUCKOO") {',
    desc: "2. Check if the key matches"
  },
  {
    id: "frag-unlock",
    pos: "4,0",
    code: "  unlockSystem(1); }",
    desc: "3. Execute the unlock command"
  }
];

const SYSTEM_POS = "5,5";

let state = {};

function initGame() {
  state = {
    player: { x: 0, y: 0 },
    collectedIds: [],
    bufferIds: [],
    unlocked: false
  };

  document.getElementById("victory-modal").classList.add("hidden");
  document.getElementById("lock-status").textContent = "🔒 LOCKED";
  document.getElementById("lock-status").className = "status-locked";
  document.getElementById("step-badge").textContent = "STEP 1 / 3: CONTROLS";
  setWorldLog("Welcome, Operator. Move to the glowing <strong>Code Fragments</strong> to collect them, then approach <strong>SYSTEM 01</strong>.");
  setConsole([{ text: "> Awaiting logic sequence...", cls: "muted" }]);
  renderAll();
}

function posKey(x, y) {
  return `${x},${y}`;
}

function setWorldLog(html) {
  document.getElementById("world-log").innerHTML = `<p><strong>[SYS]:</strong> ${html}</p>`;
}

function setConsole(lines) {
  const el = document.getElementById("console-output");
  el.innerHTML = lines
    .map(l => `<div class="console-line ${l.cls}">${l.text}</div>`)
    .join("");
}

function movePlayer(dx, dy) {
  if (state.unlocked) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  if (nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE) return;
  if (INITIAL_WALLS.has(posKey(nx, ny))) {
    setWorldLog("Path blocked by containment wall.");
    return;
  }

  state.player = { x: nx, y: ny };
  const key = posKey(nx, ny);

  // Check fragment pickup
  const frag = FRAGMENTS.find(f => f.pos === key && !state.collectedIds.includes(f.id));
  if (frag) {
    state.collectedIds.push(frag.id);
    setWorldLog(`Collected fragment: <code>${frag.code}</code> (${state.collectedIds.length}/3)`);
    if (state.collectedIds.length === FRAGMENTS.length) {
      document.getElementById("step-badge").textContent = "STEP 2 / 3: ASSEMBLE LOGIC";
      setWorldLog("All 3 fragments collected! Assemble them in the <strong>Logic Terminal</strong> on the right.");
    }
  } else if (key === SYSTEM_POS) {
    if (state.collectedIds.length < FRAGMENTS.length) {
      setWorldLog("System 01 is locked. Collect all 3 Code Fragments first!");
    } else {
      setWorldLog("At System 01. Arrange your fragments in the Execution Buffer and press <strong>RUN LOGIC</strong>.");
    }
  }

  renderAll();
}

function addFragmentToBuffer(id) {
  if (state.bufferIds.includes(id) || state.unlocked) return;
  state.bufferIds.push(id);
  renderTerminal();
}

function removeFragmentFromBuffer(id) {
  if (state.unlocked) return;
  state.bufferIds = state.bufferIds.filter(item => item !== id);
  renderTerminal();
}

function runLogic() {
  const expected = ["frag-var", "frag-if", "frag-unlock"];
  const isCorrect =
    state.bufferIds.length === expected.length &&
    state.bufferIds.every((id, idx) => id === expected[idx]);

  if (!isCorrect) {
    setConsole([
      { text: "> Executing buffer...", cls: "info" },
      { text: "> ERROR: Logic order invalid. Hint: Declare variable -> Check condition -> Unlock.", cls: "err" }
    ]);
    return;
  }

  state.unlocked = true;
  document.getElementById("step-badge").textContent = "STEP 3 / 3: COMPLETE";
  document.getElementById("lock-status").textContent = "🔓 UNLOCKED";
  document.getElementById("lock-status").className = "status-unlocked";

  setConsole([
    { text: '> let key = "CUCKOO"; // Variable set', cls: "info" },
    { text: '> if (key == "CUCKOO") -> TRUE', cls: "info" },
    { text: "> unlockSystem(1) -> SYSTEM 01 ONLINE!", cls: "ok" }
  ]);

  renderGrid();
  setTimeout(() => {
    document.getElementById("victory-modal").classList.remove("hidden");
  }, 550);
}

function renderGrid() {
  const grid = document.getElementById("game-grid");
  grid.innerHTML = "";

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const key = posKey(x, y);
      const tile = document.createElement("div");
      tile.className = "tile";

      const isPlayer = state.player.x === x && state.player.y === y;
      const isWall = INITIAL_WALLS.has(key);
      const frag = FRAGMENTS.find(f => f.pos === key && !state.collectedIds.includes(f.id));
      const isSystem = key === SYSTEM_POS;

      if (isWall) {
        tile.classList.add("wall");
        tile.textContent = "▪";
      } else if (isPlayer) {
        tile.classList.add("player");
        tile.textContent = "🤖";
      } else if (frag) {
        tile.classList.add("fragment");
        tile.textContent = "🧩";
        tile.title = "Code Fragment";
      } else if (isSystem) {
        tile.classList.add("system");
        if (state.unlocked) tile.classList.add("unlocked");
        tile.textContent = state.unlocked ? "🔓" : "🔒";
        tile.title = "System 01";
      }

      tile.addEventListener("click", () => {
        const dx = x - state.player.x;
        const dy = y - state.player.y;
        if (Math.abs(dx) + Math.abs(dy) === 1) {
          movePlayer(dx, dy);
        }
      });

      grid.appendChild(tile);
    }
  }
}

function renderTerminal() {
  const tray = document.getElementById("fragment-tray");
  if (state.collectedIds.length === 0) {
    tray.innerHTML = `<div class="empty-tray">No fragments collected yet. Explore Sector 01!</div>`;
  } else {
    tray.innerHTML = "";
    state.collectedIds.forEach(id => {
      const frag = FRAGMENTS.find(f => f.id === id);
      const used = state.bufferIds.includes(id);
      const btn = document.createElement("button");
      btn.className = `frag-chip ${used ? "used" : ""}`;
      btn.textContent = frag.code;
      btn.disabled = used;
      btn.addEventListener("click", () => addFragmentToBuffer(id));
      tray.appendChild(btn);
    });
  }

  const buffer = document.getElementById("code-buffer");
  if (state.bufferIds.length === 0) {
    buffer.innerHTML = `<div class="buffer-placeholder">// Click collected fragments above to build your unlock script...</div>`;
  } else {
    buffer.innerHTML = "";
    state.bufferIds.forEach(id => {
      const frag = FRAGMENTS.find(f => f.id === id);
      const row = document.createElement("div");
      row.className = "code-line";
      row.innerHTML = `<span>${frag.code}</span><button title="Remove">✕</button>`;
      row.querySelector("button").addEventListener("click", () => removeFragmentFromBuffer(id));
      buffer.appendChild(row);
    });
  }

  document.getElementById("run-code-btn").disabled = state.bufferIds.length === 0 || state.unlocked;
}

function renderAll() {
  renderGrid();
  renderTerminal();
}

// Keyboard controls
window.addEventListener("keydown", e => {
  const map = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
    ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], D: [1, 0]
  };
  if (map[e.key]) {
    e.preventDefault();
    movePlayer(...map[e.key]);
  }
});

// On-screen D-pad
document.querySelectorAll(".key-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    movePlayer(...dirs[btn.dataset.dir]);
  });
});

document.getElementById("clear-code-btn").addEventListener("click", () => {
  if (state.unlocked) return;
  state.bufferIds = [];
  renderTerminal();
});

document.getElementById("run-code-btn").addEventListener("click", runLogic);
document.getElementById("reset-btn").addEventListener("click", initGame);
document.getElementById("play-again-btn").addEventListener("click", initGame);

initGame();
