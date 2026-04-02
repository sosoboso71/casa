 // =============================
// CONFIG
// =============================
const FPS = 30;
const FRAME_TIME = 1000 / FPS;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// =============================
// STATE
// =============================
let lastFrame = 0;
let objects = [];
const avatarCache = {};

let chatEffects = [];
let shareEffects = [];
let giftEffects = [];

let chatMessageCounter = 0;

// =============================
// AVATAR CACHE
// =============================
function loadAvatar(url, callback) {
    if (!url) return;
    if (avatarCache[url]) {
        callback(avatarCache[url]);
        return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        avatarCache[url] = img;
        callback(img);
    };
    img.src = url;
}

// =============================
// HOUSE CONFIG
// =============================
const HOUSE_WIDTH = 400;
const HOUSE_HEIGHT = 100;
const BRICK_WIDTH = 40;
const BRICK_HEIGHT = 20;

let houseX = 0;
let houseY = 0;

// =============================
// HOUSE LOGIC
// =============================
const House = {
    bricks: [],
    likeCounter: 0,

    windows: [],
    doorPlaced: false,

    roofTiles: [],
    glowEffect: 0,

    init() {
        houseX = canvas.width / 2 - HOUSE_WIDTH / 2;
        houseY = canvas.height - 25 - HOUSE_HEIGHT;

        // =============================
        // FERESTRE
        // =============================
        this.windows = [];
        const winW = BRICK_WIDTH * 2;
        const winH = BRICK_HEIGHT * 2;

        this.windows.push({ x: houseX + 40, y: houseY + 20, width: winW, height: winH, filled: false });
        this.windows.push({ x: houseX + HOUSE_WIDTH - 120, y: houseY + 20, width: winW, height: winH, filled: false });
        this.windows.push({ x: houseX + 40, y: houseY + 60, width: winW, height: winH, filled: false });
        this.windows.push({ x: houseX + HOUSE_WIDTH - 120, y: houseY + 60, width: winW, height: winH, filled: false });

        // =============================
        // ACOPERIȘ — ȚIGLE 10–8–6
        // =============================
        this.roofTiles = [];

        const tileW = BRICK_WIDTH;
        const tileH = BRICK_HEIGHT;

        const rows = [
            { count: 10, yOffset: 1 },
            { count: 8,  yOffset: 2 },
            { count: 6,  yOffset: 3 }
        ];

        rows.forEach(row => {
            const totalWidth = row.count * tileW;
            const startX = houseX + (HOUSE_WIDTH - totalWidth) / 2;
            const y = houseY - row.yOffset * tileH;

            for (let i = 0; i < row.count; i++) {
                this.roofTiles.push({
                    x: startX + i * tileW,
                    y: y,
                    filled: false,
                    userName: null,
                    avatarUrl: null
                });
            }
        });
    },

    // =============================
    // LIKE → CĂRĂMIZI
    // =============================
    addLike(userName, avatarUrl, count = 1) {
        this.likeCounter += count;

        while (this.likeCounter >= 500) {
            this.likeCounter -= 500;
            this.addBrick(userName, avatarUrl);
        }
    },

    addBrick(userName, avatarUrl) {
        const index = this.bricks.length;
        if (index >= 50) return;

        const pos = this.getBrickPosition(index);
        this.bricks.push({});

        loadAvatar(avatarUrl, (img) => {
            objects.push({
                type: "avatarEffect",
                img,
                name: userName,
                x: pos.x + BRICK_WIDTH + 5,
                y: pos.y - 5,
                life: 60,
                alpha: 1
            });
        });

        this.checkComplete();
    },

    // =============================
    // CHAT → FERESTRE
    // =============================
    addWindow(userName, avatarUrl) {
        for (let w of this.windows) {
            if (!w.filled) {
                w.filled = true;

                loadAvatar(avatarUrl, (img) => {
                    objects.push({
                        type: "avatarEffect",
                        img,
                        name: userName,
                        x: w.x + w.width + 5,
                        y: w.y - 5,
                        life: 60,
                        alpha: 1
                    });
                });

                this.checkComplete();
                return;
            }
        }
    },

    // =============================
    // SHARE → UȘĂ
    // =============================
    placeDoor(userName, avatarUrl) {
        if (this.doorPlaced) return;
        if (this.bricks.length < 10) return;

        this.doorPlaced = true;

        const doorX = houseX + (HOUSE_WIDTH - BRICK_WIDTH * 2) / 2;
        const doorY = houseY + BRICK_HEIGHT * 4;

        loadAvatar(avatarUrl, (img) => {
            objects.push({
                type: "avatarEffect",
                img,
                name: userName,
                x: doorX - 50,
                y: doorY - 10,
                life: 60,
                alpha: 1
            });
        });

        this.checkComplete();
    },

    // =============================
    // GIFT → ȚIGLE ACOPERIȘ
    // =============================
    placeRoofTile(userName, avatarUrl) {
        for (let t of this.roofTiles) {
            if (!t.filled) {
                t.filled = true;

                loadAvatar(avatarUrl, (img) => {
                    objects.push({
                        type: "avatarEffect",
                        img,
                        name: userName,
                        x: t.x + BRICK_WIDTH + 5,
                        y: t.y - 5,
                        life: 60,
                        alpha: 1
                    });
                });

                this.checkComplete();
                return;
            }
        }
    },

    // =============================
    // CHECK COMPLETE
    // =============================
    checkComplete() {
        if (
            this.bricks.length >= 50 &&
            this.windows.every(w => w.filled) &&
            this.doorPlaced &&
            this.roofTiles.every(t => t.filled)
        ) {
            this.startGlow();
        }
    },

    startGlow() {
        this.glowEffect = 1;
        setTimeout(() => this.resetHouse(), 1000);
    },

    resetHouse() {
        this.bricks = [];
        this.windows.forEach(w => w.filled = false);
        this.doorPlaced = false;
        this.roofTiles.forEach(t => t.filled = false);
        this.glowEffect = 0;
    },

    // =============================
    // POZIȚIE CĂRĂMIDĂ
    // =============================
    getBrickPosition(index) {
        const row = Math.floor(index / 10);
        const col = index % 10;
        return {
            x: houseX + col * BRICK_WIDTH,
            y: houseY + (4 - row) * BRICK_HEIGHT
        };
    },
        // =============================
    // RENDER
    // =============================
    render(ctx) {

        // Glow final
        if (this.glowEffect > 0) {
            ctx.save();
            ctx.globalAlpha = this.glowEffect;
            ctx.fillStyle = "rgba(0,255,255,0.2)";
            ctx.fillRect(houseX - 30, houseY - 120, HOUSE_WIDTH + 60, HOUSE_HEIGHT + 200);
            ctx.restore();

            this.glowEffect -= 0.02;
        }

        // FUNDATIE
        ctx.fillStyle = "#202020";
        ctx.fillRect(houseX, canvas.height - 25, HOUSE_WIDTH, 25);

        // =============================
        // CONTUR NEON PEREȚI
        // =============================
        for (let i = 0; i < 50; i++) {
            const pos = this.getBrickPosition(i);

            ctx.save();
            ctx.strokeStyle = "#00FFFF";
            ctx.lineWidth = 2;
            ctx.shadowColor = "#00FFFF";
            ctx.shadowBlur = 2; // subțire, clar, fără efect de plin
            ctx.strokeRect(pos.x, pos.y, BRICK_WIDTH, BRICK_HEIGHT);
            ctx.restore();
        }
        // CĂRĂMIZI UMPLETE
        for (let i = 0; i < this.bricks.length; i++) {
            const pos = this.getBrickPosition(i);
            ctx.fillStyle = "#C0392B";
            ctx.fillRect(pos.x, pos.y, BRICK_WIDTH, BRICK_HEIGHT);
        }

        // =============================
        // FERESTRE
        // =============================
        this.windows.forEach(w => {
            ctx.save();
            ctx.strokeStyle = "#F1C40F";
            ctx.lineWidth = 2;
            ctx.shadowColor = "#F1C40F";
            ctx.shadowBlur = 8;
            ctx.strokeRect(w.x, w.y, w.width, w.height);
            ctx.restore();

            if (w.filled) {
                ctx.fillStyle = "#F1C40F";
                ctx.fillRect(w.x + 3, w.y + 3, w.width - 6, w.height - 6);
            }
        });

        // =============================
        // UȘĂ
        // =============================
        const doorW = BRICK_WIDTH * 2;
        const doorH = BRICK_HEIGHT * 2;
        const doorX = houseX + (HOUSE_WIDTH - doorW) / 2;
        const doorY = houseY + BRICK_HEIGHT * 4;

        ctx.save();
        ctx.strokeStyle = "#9B59B6";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#9B59B6";
        ctx.shadowBlur = 10;
        ctx.strokeRect(doorX, doorY, doorW, doorH);
        ctx.restore();

        if (this.doorPlaced) {
            ctx.fillStyle = "#8E44AD";
            ctx.fillRect(doorX + 3, doorY + 3, doorW - 6, doorH - 6);
        }

        // =============================
       // ACOPERIȘ – TRIUNGHI NEON SUBȚIRE
       // =============================
      const baseLeftX = houseX - 20;
      const baseRightX = houseX + HOUSE_WIDTH + 20;
      const baseY = houseY;
      const topX = houseX + HOUSE_WIDTH / 2;
      const topY = houseY - 60;

      ctx.save();
      ctx.strokeStyle = "#E74C3C";
      ctx.lineWidth = 2;          // subțire, clar
      ctx.shadowColor = "#E74C3C";
      ctx.shadowBlur = 2;         // glow mic, controlat
      ctx.beginPath();
      ctx.moveTo(baseLeftX, baseY);
      ctx.lineTo(baseRightX, baseY);
      ctx.lineTo(topX, topY);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

        // =============================
        // ȚIGLE ACOPERIȘ
        // =============================
        this.roofTiles.forEach(t => {
            ctx.save();
            ctx.strokeStyle = "#E74C3C";
            ctx.lineWidth = 2;
            ctx.shadowColor = "#E74C3C";
            ctx.shadowBlur = 8;
            ctx.strokeRect(t.x, t.y, BRICK_WIDTH, BRICK_HEIGHT);
            ctx.restore();

            if (t.filled) {
                ctx.fillStyle = "#E74C3C";
                ctx.fillRect(t.x + 3, t.y + 3, BRICK_WIDTH - 6, BRICK_HEIGHT - 6);
            }
        });
    }
};

// =============================
// RESIZE
// =============================
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    House.init();
}
window.addEventListener("resize", resize);
resize();

// =============================
// BACKGROUND
// =============================
function drawBackground() {
    // fundal transparent
}
// =============================
// AVATAR EFFECTS
// =============================
function renderAvatarEffects() {
    objects = objects.filter(o => o.life > 0);

    objects.forEach(o => {
        if (o.type !== "avatarEffect") return;

        ctx.save();
        ctx.globalAlpha = o.alpha;

        if (o.img) {
            ctx.drawImage(o.img, o.x, o.y, 40, 40);
            ctx.strokeStyle = "#000";
            ctx.strokeRect(o.x, o.y, 40, 40);
        }

        ctx.fillStyle = "#FFF";
        ctx.font = "14px Arial";
        ctx.fillText(o.name, o.x, o.y + 55);

        ctx.restore();

        o.life--;
        o.alpha -= 0.02;
    });
}

// =============================
// CHAT EFFECTS
// =============================
function renderChatEffects() {
    chatEffects = chatEffects.filter(e => e.life > 0);

    chatEffects.forEach(e => {
        ctx.save();
        ctx.globalAlpha = e.alpha;

        if (e.img) {
            ctx.drawImage(e.img, e.x, e.y, 35, 35);
            ctx.strokeStyle = "#000";
            ctx.strokeRect(e.x, e.y, 35, 35);
        }

        ctx.fillStyle = "#FFF";
        ctx.font = "14px Arial";
        ctx.fillText(e.name + ": " + e.message, e.x + 45, e.y + 22);

        ctx.restore();

        e.life--;
        e.alpha -= 0.02;
    });
}

// =============================
// SHARE EFFECTS
// =============================
function renderShareEffects() {
    shareEffects = shareEffects.filter(e => e.life > 0);

    shareEffects.forEach(e => {
        ctx.save();
        ctx.globalAlpha = e.alpha;

        ctx.fillStyle = "#1ABC9C";
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + 10);
        ctx.lineTo(e.x + 20, e.y);
        ctx.lineTo(e.x + 20, e.y + 20);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        e.life--;
        e.alpha -= 0.02;
    });
}

// =============================
// GIFT EFFECTS
// =============================
function renderGiftEffects() {
    giftEffects = giftEffects.filter(e => e.life > 0);

    giftEffects.forEach(e => {
        ctx.save();
        ctx.globalAlpha = e.alpha;

        ctx.fillStyle = "#E67E22";
        ctx.fillRect(e.x, e.y, 30, 30);
        ctx.strokeStyle = "#000";
        ctx.strokeRect(e.x, e.y, 30, 30);

        ctx.restore();

        e.life--;
        e.alpha -= 0.02;
    });
}

// =============================
// LOOP
// =============================
function update() {}

function render() {
    drawBackground();
    House.render(ctx);
    renderAvatarEffects();
    // renderChatEffects();
    renderShareEffects();
    renderGiftEffects();
}

function gameLoop(ts) {
    if (ts - lastFrame >= FRAME_TIME) {
        update();
        render();
        lastFrame = ts;
    }
    requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

// =============================
// WEBSOCKET
// =============================
const ws = new WebSocket("ws://localhost:62024");

ws.onmessage = (event) => {
    let packet;
    try { packet = JSON.parse(event.data); } catch { return; }

    const data = packet.data || {};

    // LIKE
    if (packet.event === "like") {
        House.addLike(
            data.nickname || data.uniqueId || "Anonim",
            data.profilePictureUrl || "",
            data.likeCount || 1
        );
        return;
    }

    // CHAT
    if (packet.event === "chat") {
        const username = data.nickname || data.uniqueId || "Anonim";
        const avatar = data.profilePictureUrl || "";
        const message = data.comment || "";

        loadAvatar(avatar, (img) => {
            chatEffects.push({
                img,
                name: username,
                message,
                x: 20,
                y: canvas.height - 150 - chatEffects.length * 40,
                life: 60,
                alpha: 1
            });
        });

        chatMessageCounter++;
        if (chatMessageCounter >= 20) {
            chatMessageCounter = 0;
            House.addWindow(username, avatar);
        }
        return;
    }

    // SHARE
    if (packet.event === "share") {
        const username = data.nickname || data.uniqueId || "Anonim";
        const avatar = data.profilePictureUrl || "";

        shareEffects.push({
            name: username,
            x: canvas.width - 260,
            y: canvas.height - 120 - shareEffects.length * 35,
            life: 60,
            alpha: 1
        });

        House.placeDoor(username, avatar);
        return;
    }

    // GIFT
    if (packet.event === "gift") {
        const username = data.nickname || data.uniqueId || "Anonim";
        const avatar = data.profilePictureUrl || "";

        giftEffects.push({
            name: username,
            x: canvas.width - 260,
            y: canvas.height - 220 - giftEffects.length * 40,
            life: 60,
            alpha: 1
        });

        House.placeRoofTile(username, avatar);
        return;
    }
};

ws.onopen = () => {
    console.log("WebSocket connected");
};

ws.onerror = (err) => {
    console.log("WebSocket error:", err);
};

ws.onclose = () => {
    console.log("WebSocket closed");
};
