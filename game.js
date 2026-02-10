// ============================================================
// ENDLESS DEPTHS - A Procedural Roguelike Dungeon Crawler
// ============================================================

// ===== CONSTANTS =====
const TILE = {
    WALL: 0, FLOOR: 1, DOOR: 2, STAIRS: 3,
    WATER: 4, LAVA: 5, GRASS: 6, CRYSTAL: 7,
    SHRINE: 8, CHEST: 9, SHOP: 10, TRAP: 11
};

const MAP_W = 48;
const MAP_H = 28;
const VIEW_RADIUS = 8;

const THEMES = [
    { name: 'Steinhöhlen', wall: '#3a3530', floor: '#1a1815', accent: '#8a7560', water: '#2a4a6a', symbol: '▓', enemies: ['Ratte', 'Fledermaus', 'Schlange', 'Spinne', 'Goblin'], boss: 'Höhlentroll' },
    { name: 'Alte Ruinen', wall: '#2a2a40', floor: '#151520', accent: '#6a6a9a', water: '#2a3a5a', symbol: '▒', enemies: ['Skelett', 'Geist', 'Mumie', 'Wächter', 'Kultist'], boss: 'Lich' },
    { name: 'Pilzwald', wall: '#1a3020', floor: '#0f1a10', accent: '#4a8a4a', water: '#2a5a3a', symbol: '♣', enemies: ['Pilzling', 'Ranke', 'Waldgeist', 'Giftkröte', 'Ent'], boss: 'Sporenkönig' },
    { name: 'Kristallhöhlen', wall: '#2a3540', floor: '#121820', accent: '#5aafcf', water: '#1a3a5a', symbol: '◆', enemies: ['Kristallwurm', 'Eisfee', 'Golem', 'Schwebequalle', 'Prisma'], boss: 'Kristalldrache' },
    { name: 'Lavakammern', wall: '#402a1a', floor: '#1a1008', accent: '#cf6a2a', water: '#8a2a0a', symbol: '≈', enemies: ['Magmaschleimer', 'Feuerimp', 'Aschedämon', 'Lavawurm', 'Flammengeist'], boss: 'Feuerlord' },
    { name: 'Schattenreich', wall: '#1a1028', floor: '#0a0815', accent: '#7a3aaa', water: '#3a1a5a', symbol: '░', enemies: ['Schatten', 'Nachtmahr', 'Seelenfresser', 'Dunkelelf', 'Voidwalker'], boss: 'Schattenfürst' },
    { name: 'Unterwelt', wall: '#301015', floor: '#180810', accent: '#aa3040', water: '#5a1020', symbol: '☠', enemies: ['Dämon', 'Höllenhund', 'Succubus', 'Knochendrache', 'Erzteufel'], boss: 'Archidämon' },
];

const ITEM_COLORS = { common: '#aaa', uncommon: '#5a5', rare: '#55f', epic: '#a5f', legendary: '#fa0' };

// ===== UTILITY =====
function rng(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(x1, y1, x2, y2) { return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2); }
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = rng(0, i); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

// ===== ITEM GENERATION =====
const WEAPON_NAMES = ['Dolch', 'Schwert', 'Axt', 'Hammer', 'Speer', 'Klinge', 'Hellebarde', 'Streitkolben', 'Säbel', 'Katana'];
const WEAPON_PREFIX = ['Rostig', 'Scharf', 'Vergiftet', 'Glühend', 'Eisig', 'Heilig', 'Verfluchte', 'Uralte', 'Legendäre', 'Zwerg-'];
const ARMOR_NAMES = ['Lederwams', 'Kettenhemd', 'Plattenpanzer', 'Robe', 'Schuppenpanzer', 'Umhang'];
const ARMOR_PREFIX = ['Zerlumpt', 'Verstärkt', 'Verzaubert', 'Gesegnet', 'Schattiert', 'Runenverziert'];
const RING_NAMES = ['Ring der Stärke', 'Ring der Zähigkeit', 'Ring des Glücks', 'Ring der Hast', 'Ring des Vampirs', 'Ring der Dornen'];
const AMULET_NAMES = ['Amulett des Schutzes', 'Amulett der Macht', 'Amulett der Heilung', 'Amulett des Mutes', 'Amulett des Sehens'];
const POTION_TYPES = [
    { name: 'Heiltrank', effect: 'heal', power: 20, desc: 'Stellt 20 HP her' },
    { name: 'Großer Heiltrank', effect: 'heal', power: 50, desc: 'Stellt 50 HP her' },
    { name: 'Stärketrank', effect: 'buff_atk', power: 5, duration: 30, desc: '+5 ATK für 30 Züge' },
    { name: 'Eisenhaut-Trank', effect: 'buff_def', power: 5, duration: 30, desc: '+5 DEF für 30 Züge' },
    { name: 'Teleport-Schriftrolle', effect: 'teleport', desc: 'Teleportiert an zufälligen Ort' },
    { name: 'Karten-Schriftrolle', effect: 'reveal', desc: 'Enthüllt die gesamte Karte' },
    { name: 'Feuerschriftrolle', effect: 'fire', power: 30, desc: '30 Schaden an alle nahen Feinde' },
];

function getRarity(floor) {
    const r = Math.random();
    if (floor >= 20 && r < 0.05) return 'legendary';
    if (floor >= 10 && r < 0.12) return 'epic';
    if (floor >= 5 && r < 0.25) return 'rare';
    if (r < 0.45) return 'uncommon';
    return 'common';
}

function rarityMult(rarity) {
    return { common: 1, uncommon: 1.3, rare: 1.7, epic: 2.2, legendary: 3 }[rarity];
}

function rarityNameDE(rarity) {
    return { common: 'Gewöhnlich', uncommon: 'Ungewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär' }[rarity];
}

function generateWeapon(floor) {
    const rarity = getRarity(floor);
    const base = Math.ceil((3 + floor * 0.8) * rarityMult(rarity));
    const name = (rarity !== 'common' ? pick(WEAPON_PREFIX) + 'er ' : '') + pick(WEAPON_NAMES);
    return { type: 'equipment', slot: 'weapon', name, atk: base, rarity, color: ITEM_COLORS[rarity] };
}

function generateArmor(floor) {
    const rarity = getRarity(floor);
    const base = Math.ceil((2 + floor * 0.6) * rarityMult(rarity));
    const name = (rarity !== 'common' ? pick(ARMOR_PREFIX) + 'es ' : '') + pick(ARMOR_NAMES);
    return { type: 'equipment', slot: 'armor', name, def: base, rarity, color: ITEM_COLORS[rarity] };
}

function generateRing(floor) {
    const rarity = getRarity(floor);
    const template = pick(RING_NAMES);
    const mult = rarityMult(rarity);
    const ring = { type: 'equipment', slot: 'ring', name: template, rarity, color: ITEM_COLORS[rarity], atk: 0, def: 0, maxHpBonus: 0, regenBonus: 0, critBonus: 0 };
    if (template.includes('Stärke')) ring.atk = Math.ceil(2 * mult);
    else if (template.includes('Zähigkeit')) { ring.def = Math.ceil(1 * mult); ring.maxHpBonus = Math.ceil(10 * mult); }
    else if (template.includes('Glücks')) ring.critBonus = Math.ceil(5 * mult);
    else if (template.includes('Hast')) ring.atk = Math.ceil(1 * mult);
    else if (template.includes('Vampir')) ring.regenBonus = Math.ceil(1 * mult);
    else if (template.includes('Dornen')) ring.def = Math.ceil(2 * mult);
    return ring;
}

function generateAmulet(floor) {
    const rarity = getRarity(floor);
    const template = pick(AMULET_NAMES);
    const mult = rarityMult(rarity);
    const amu = { type: 'equipment', slot: 'amulet', name: template, rarity, color: ITEM_COLORS[rarity], atk: 0, def: 0, maxHpBonus: 0, regenBonus: 0 };
    if (template.includes('Schutz')) amu.def = Math.ceil(2 * mult);
    else if (template.includes('Macht')) amu.atk = Math.ceil(2 * mult);
    else if (template.includes('Heilung')) amu.regenBonus = Math.ceil(2 * mult);
    else if (template.includes('Mutes')) { amu.atk = Math.ceil(1 * mult); amu.def = Math.ceil(1 * mult); }
    else if (template.includes('Sehens')) amu.maxHpBonus = Math.ceil(15 * mult);
    return amu;
}

function generateConsumable(floor) {
    const available = POTION_TYPES.filter(p => {
        if (p.name === 'Großer Heiltrank') return floor >= 5;
        if (p.name === 'Feuerschriftrolle') return floor >= 8;
        return true;
    });
    const template = pick(available);
    return { type: 'consumable', ...template };
}

function generateItemDrop(floor) {
    const r = Math.random();
    if (r < 0.30) return generateConsumable(floor);
    if (r < 0.55) return generateWeapon(floor);
    if (r < 0.75) return generateArmor(floor);
    if (r < 0.88) return generateRing(floor);
    return generateAmulet(floor);
}

function itemDescription(item) {
    if (item.type === 'consumable') return item.desc || '';
    const parts = [];
    if (item.atk) parts.push(`ATK +${item.atk}`);
    if (item.def) parts.push(`DEF +${item.def}`);
    if (item.maxHpBonus) parts.push(`HP +${item.maxHpBonus}`);
    if (item.regenBonus) parts.push(`Reg +${item.regenBonus}`);
    if (item.critBonus) parts.push(`Krit +${item.critBonus}%`);
    return `[${rarityNameDE(item.rarity)}] ${parts.join(', ')}`;
}

// ===== ENEMY DEFINITIONS =====
function getEnemyDef(name, floor) {
    const scale = 1 + (floor - 1) * 0.15;
    const defs = {
        'Ratte':          { ch: 'r', color: '#a87', hp: 6, atk: 2, def: 0, xp: 3, gold: 1, behavior: 'wander' },
        'Fledermaus':     { ch: 'f', color: '#88a', hp: 5, atk: 3, def: 0, xp: 3, gold: 1, behavior: 'erratic' },
        'Schlange':       { ch: 's', color: '#6a6', hp: 8, atk: 4, def: 1, xp: 5, gold: 2, behavior: 'chase' },
        'Spinne':         { ch: 'S', color: '#666', hp: 10, atk: 4, def: 2, xp: 6, gold: 2, behavior: 'ambush' },
        'Goblin':         { ch: 'g', color: '#6a4', hp: 12, atk: 5, def: 2, xp: 8, gold: 5, behavior: 'chase' },
        'Höhlentroll':    { ch: 'T', color: '#a84', hp: 50, atk: 10, def: 5, xp: 40, gold: 25, behavior: 'chase', boss: true },
        'Skelett':        { ch: 'k', color: '#ccb', hp: 10, atk: 5, def: 3, xp: 7, gold: 3, behavior: 'chase' },
        'Geist':          { ch: 'G', color: '#aaf', hp: 8, atk: 6, def: 1, xp: 8, gold: 4, behavior: 'erratic' },
        'Mumie':          { ch: 'M', color: '#ba8', hp: 15, atk: 5, def: 4, xp: 9, gold: 5, behavior: 'chase' },
        'Wächter':        { ch: 'W', color: '#8aa', hp: 20, atk: 7, def: 5, xp: 12, gold: 6, behavior: 'guard' },
        'Kultist':        { ch: 'K', color: '#a4a', hp: 12, atk: 8, def: 2, xp: 10, gold: 5, behavior: 'chase' },
        'Lich':           { ch: 'L', color: '#a6f', hp: 70, atk: 14, def: 6, xp: 55, gold: 35, behavior: 'ranged', boss: true },
        'Pilzling':       { ch: 'p', color: '#8a5', hp: 9, atk: 3, def: 2, xp: 5, gold: 2, behavior: 'wander' },
        'Ranke':          { ch: 'R', color: '#4a4', hp: 14, atk: 6, def: 3, xp: 8, gold: 3, behavior: 'ambush' },
        'Waldgeist':      { ch: 'w', color: '#6c8', hp: 10, atk: 5, def: 2, xp: 7, gold: 3, behavior: 'erratic' },
        'Giftkröte':      { ch: 't', color: '#6a0', hp: 12, atk: 7, def: 2, xp: 8, gold: 3, behavior: 'chase' },
        'Ent':            { ch: 'E', color: '#584', hp: 22, atk: 6, def: 6, xp: 12, gold: 5, behavior: 'guard' },
        'Sporenkönig':    { ch: 'P', color: '#4e4', hp: 80, atk: 12, def: 7, xp: 65, gold: 40, behavior: 'summon', boss: true },
        'Kristallwurm':   { ch: 'w', color: '#8cf', hp: 14, atk: 6, def: 5, xp: 9, gold: 4, behavior: 'chase' },
        'Eisfee':         { ch: 'e', color: '#aef', hp: 8, atk: 9, def: 2, xp: 8, gold: 4, behavior: 'erratic' },
        'Golem':          { ch: 'G', color: '#89a', hp: 25, atk: 7, def: 8, xp: 14, gold: 6, behavior: 'guard' },
        'Schwebequalle':  { ch: 'q', color: '#6ae', hp: 10, atk: 8, def: 1, xp: 8, gold: 3, behavior: 'erratic' },
        'Prisma':         { ch: 'P', color: '#efa', hp: 12, atk: 10, def: 3, xp: 10, gold: 5, behavior: 'chase' },
        'Kristalldrache': { ch: 'D', color: '#4ef', hp: 100, atk: 16, def: 9, xp: 80, gold: 50, behavior: 'chase', boss: true },
        'Magmaschleimer': { ch: 'm', color: '#e84', hp: 16, atk: 8, def: 3, xp: 9, gold: 4, behavior: 'wander' },
        'Feuerimp':       { ch: 'i', color: '#f64', hp: 10, atk: 10, def: 2, xp: 9, gold: 4, behavior: 'erratic' },
        'Aschedämon':     { ch: 'A', color: '#c53', hp: 20, atk: 9, def: 5, xp: 12, gold: 5, behavior: 'chase' },
        'Lavawurm':       { ch: 'w', color: '#f80', hp: 18, atk: 10, def: 6, xp: 11, gold: 5, behavior: 'chase' },
        'Flammengeist':   { ch: 'F', color: '#fc4', hp: 14, atk: 12, def: 2, xp: 10, gold: 5, behavior: 'erratic' },
        'Feuerlord':      { ch: 'F', color: '#f42', hp: 120, atk: 18, def: 8, xp: 100, gold: 60, behavior: 'chase', boss: true },
        'Schatten':       { ch: 's', color: '#648', hp: 12, atk: 10, def: 3, xp: 10, gold: 5, behavior: 'ambush' },
        'Nachtmahr':      { ch: 'N', color: '#86a', hp: 16, atk: 11, def: 4, xp: 12, gold: 5, behavior: 'chase' },
        'Seelenfresser':  { ch: 'S', color: '#a4c', hp: 14, atk: 13, def: 3, xp: 13, gold: 6, behavior: 'chase' },
        'Dunkelelf':      { ch: 'd', color: '#748', hp: 18, atk: 12, def: 6, xp: 14, gold: 7, behavior: 'chase' },
        'Voidwalker':     { ch: 'V', color: '#c6e', hp: 20, atk: 14, def: 5, xp: 16, gold: 8, behavior: 'erratic' },
        'Schattenfürst':  { ch: 'S', color: '#f4f', hp: 140, atk: 20, def: 10, xp: 120, gold: 70, behavior: 'chase', boss: true },
        'Dämon':          { ch: 'd', color: '#c33', hp: 22, atk: 14, def: 6, xp: 16, gold: 7, behavior: 'chase' },
        'Höllenhund':     { ch: 'h', color: '#e44', hp: 18, atk: 15, def: 5, xp: 15, gold: 6, behavior: 'chase' },
        'Succubus':       { ch: 's', color: '#e6a', hp: 16, atk: 16, def: 4, xp: 14, gold: 8, behavior: 'erratic' },
        'Knochendrache':  { ch: 'D', color: '#dca', hp: 30, atk: 16, def: 8, xp: 20, gold: 10, behavior: 'chase' },
        'Erzteufel':      { ch: 'E', color: '#f66', hp: 24, atk: 18, def: 7, xp: 22, gold: 10, behavior: 'chase' },
        'Archidämon':     { ch: 'A', color: '#f00', hp: 180, atk: 24, def: 12, xp: 150, gold: 100, behavior: 'chase', boss: true },
    };
    const d = defs[name];
    if (!d) return { ch: '?', color: '#f00', hp: 5, atk: 2, def: 0, xp: 3, gold: 1, behavior: 'wander' };
    return {
        ...d,
        hp: Math.ceil(d.hp * scale),
        maxHp: Math.ceil(d.hp * scale),
        atk: Math.ceil(d.atk * scale),
        def: Math.ceil(d.def * scale),
        xp: Math.ceil(d.xp * scale),
        gold: Math.ceil(d.gold * scale),
    };
}

// ===== LEVEL UP PERKS =====
const ALL_PERKS = [
    { name: '+10 Max HP', desc: 'Erhöht maximale Lebenspunkte um 10', apply: p => { p.maxHp += 10; p.hp += 10; } },
    { name: '+15 Max HP', desc: 'Erhöht maximale Lebenspunkte um 15', apply: p => { p.maxHp += 15; p.hp += 15; }, minLvl: 5 },
    { name: '+3 Angriff', desc: 'Erhöht Angriffskraft um 3', apply: p => { p.baseAtk += 3; } },
    { name: '+5 Angriff', desc: 'Erhöht Angriffskraft um 5', apply: p => { p.baseAtk += 5; }, minLvl: 8 },
    { name: '+2 Verteidigung', desc: 'Erhöht Verteidigung um 2', apply: p => { p.baseDef += 2; } },
    { name: '+4 Verteidigung', desc: 'Erhöht Verteidigung um 4', apply: p => { p.baseDef += 4; }, minLvl: 8 },
    { name: 'Vollheilung', desc: 'Stellt alle HP wieder her', apply: p => { p.hp = p.maxHp; } },
    { name: '+5% Kritchance', desc: 'Erhöht kritische Trefferchance um 5%', apply: p => { p.critChance += 5; } },
    { name: '+1 Regeneration', desc: 'Heilt 1 HP mehr beim Warten', apply: p => { p.regenRate += 1; } },
    { name: '+2 Sichtweite', desc: 'Sehe 2 Felder weiter', apply: p => { p.viewRadius += 2; }, minLvl: 3 },
    { name: 'Schatzhändler', desc: 'Gegner lassen doppelt Gold fallen (permanent)', apply: p => { p.goldMult *= 2; }, minLvl: 5, unique: true },
    { name: 'Plünderer', desc: 'Erhöht Item-Drop-Chance um 20%', apply: p => { p.dropBonus += 0.2; }, minLvl: 3 },
];

// ===== GAME STATE =====
const game = {
    state: 'start', // start, playing, levelup, dead, inventory
    player: null,
    map: [],
    explored: [],
    visible: [],
    entities: [],
    items: [],
    rooms: [],
    floor: 0,
    turn: 0,
    messages: [],
    shakeTimer: 0,
    floatingTexts: [],
    activeBuffs: [],
    stats: { kills: 0, damageDealt: 0, itemsFound: 0, floorsCleared: 0, bossesKilled: 0 },
    pendingPerks: [],
    showMinimap: true,
    animFrame: 0,
};

function createPlayer() {
    return {
        x: 0, y: 0,
        hp: 30, maxHp: 30,
        baseAtk: 5, baseDef: 2,
        level: 1, xp: 0, xpToNext: 12,
        gold: 0,
        equipment: { weapon: null, armor: null, ring: null, amulet: null },
        inventory: [],
        maxInventory: 10,
        critChance: 5,
        regenRate: 1,
        viewRadius: VIEW_RADIUS,
        goldMult: 1,
        dropBonus: 0,
        pickedPerks: [],
    };
}

function getPlayerAtk() {
    const p = game.player;
    let atk = p.baseAtk;
    if (p.equipment.weapon) atk += p.equipment.weapon.atk;
    if (p.equipment.ring && p.equipment.ring.atk) atk += p.equipment.ring.atk;
    if (p.equipment.amulet && p.equipment.amulet.atk) atk += p.equipment.amulet.atk;
    game.activeBuffs.forEach(b => { if (b.type === 'buff_atk') atk += b.power; });
    return atk;
}

function getPlayerDef() {
    const p = game.player;
    let def = p.baseDef;
    if (p.equipment.armor) def += p.equipment.armor.def;
    if (p.equipment.ring && p.equipment.ring.def) def += p.equipment.ring.def;
    if (p.equipment.amulet && p.equipment.amulet.def) def += p.equipment.amulet.def;
    game.activeBuffs.forEach(b => { if (b.type === 'buff_def') def += b.power; });
    return def;
}

function getPlayerMaxHp() {
    const p = game.player;
    let hp = p.maxHp;
    if (p.equipment.ring && p.equipment.ring.maxHpBonus) hp += p.equipment.ring.maxHpBonus;
    if (p.equipment.amulet && p.equipment.amulet.maxHpBonus) hp += p.equipment.amulet.maxHpBonus;
    return hp;
}

function getPlayerRegen() {
    const p = game.player;
    let r = p.regenRate;
    if (p.equipment.ring && p.equipment.ring.regenBonus) r += p.equipment.ring.regenBonus;
    if (p.equipment.amulet && p.equipment.amulet.regenBonus) r += p.equipment.amulet.regenBonus;
    return r;
}

function getPlayerCrit() {
    const p = game.player;
    let c = p.critChance;
    if (p.equipment.ring && p.equipment.ring.critBonus) c += p.equipment.ring.critBonus;
    return c;
}

// ===== MAP GENERATION =====
function generateMap(floorNum) {
    const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(TILE.WALL));
    const rooms = [];
    const theme = getTheme(floorNum);
    const isBoss = floorNum % 5 === 0;
    const numRooms = isBoss ? rng(4, 6) : rng(7, 12);

    // Place rooms
    for (let attempt = 0; attempt < 200 && rooms.length < numRooms; attempt++) {
        const w = rng(4, 10);
        const h = rng(4, 8);
        const x = rng(1, MAP_W - w - 1);
        const y = rng(1, MAP_H - h - 1);
        const overlaps = rooms.some(r =>
            x < r.x + r.w + 1 && x + w + 1 > r.x &&
            y < r.y + r.h + 1 && y + h + 1 > r.y
        );
        if (!overlaps) {
            rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
            for (let ry = y; ry < y + h; ry++)
                for (let rx = x; rx < x + w; rx++)
                    map[ry][rx] = TILE.FLOOR;
        }
    }

    // Connect rooms with corridors
    for (let i = 1; i < rooms.length; i++) {
        const a = rooms[i - 1], b = rooms[i];
        let cx = a.cx, cy = a.cy;
        // L-shaped corridor
        if (Math.random() < 0.5) {
            while (cx !== b.cx) { map[cy][cx] = TILE.FLOOR; cx += cx < b.cx ? 1 : -1; }
            while (cy !== b.cy) { map[cy][cx] = TILE.FLOOR; cy += cy < b.cy ? 1 : -1; }
        } else {
            while (cy !== b.cy) { map[cy][cx] = TILE.FLOOR; cy += cy < b.cy ? 1 : -1; }
            while (cx !== b.cx) { map[cy][cx] = TILE.FLOOR; cx += cx < b.cx ? 1 : -1; }
        }
        map[cy][cx] = TILE.FLOOR;
    }

    // Place theme decorations
    const decorTile = theme.name.includes('Pilz') ? TILE.GRASS :
                      theme.name.includes('Kristall') ? TILE.CRYSTAL :
                      theme.name.includes('Lava') ? TILE.LAVA :
                      theme.name.includes('Wasser') ? TILE.WATER : null;
    if (decorTile) {
        for (let y = 0; y < MAP_H; y++)
            for (let x = 0; x < MAP_W; x++)
                if (map[y][x] === TILE.FLOOR && Math.random() < 0.04)
                    map[y][x] = decorTile;
    }
    // Water puddles in caves & ruins
    if (theme.name.includes('Stein') || theme.name.includes('Ruinen')) {
        for (let i = 0; i < rng(1, 3); i++) {
            const room = pick(rooms);
            const wx = rng(room.x + 1, room.x + room.w - 2);
            const wy = rng(room.y + 1, room.y + room.h - 2);
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++)
                    if (map[wy+dy] && map[wy+dy][wx+dx] === TILE.FLOOR && Math.random() < 0.6)
                        map[wy+dy][wx+dx] = TILE.WATER;
        }
    }

    // Fallback: ensure at least 2 rooms
    if (rooms.length < 2) {
        rooms.push({ x: 2, y: 2, w: 6, h: 5, cx: 5, cy: 4 });
        for (let ry = 2; ry < 7; ry++)
            for (let rx = 2; rx < 8; rx++)
                map[ry][rx] = TILE.FLOOR;
        rooms.push({ x: MAP_W - 10, y: MAP_H - 8, w: 6, h: 5, cx: MAP_W - 7, cy: MAP_H - 5 });
        for (let ry = MAP_H - 8; ry < MAP_H - 3; ry++)
            for (let rx = MAP_W - 10; rx < MAP_W - 4; rx++)
                map[ry][rx] = TILE.FLOOR;
        // Connect them
        let cx2 = 5, cy2 = 4;
        while (cx2 !== MAP_W - 7) { map[cy2][cx2] = TILE.FLOOR; cx2 += cx2 < MAP_W - 7 ? 1 : -1; }
        while (cy2 !== MAP_H - 5) { map[cy2][cx2] = TILE.FLOOR; cy2 += cy2 < MAP_H - 5 ? 1 : -1; }
        map[cy2][cx2] = TILE.FLOOR;
    }

    // Place stairs in the last room
    const lastRoom = rooms[rooms.length - 1];
    map[lastRoom.cy][lastRoom.cx] = TILE.STAIRS;

    // Place traps on higher floors
    if (floorNum >= 3) {
        const numTraps = rng(1, Math.min(5, Math.floor(floorNum / 2)));
        for (let i = 0; i < numTraps; i++) {
            const room = pick(rooms);
            const tx = rng(room.x + 1, room.x + room.w - 2);
            const ty = rng(room.y + 1, room.y + room.h - 2);
            if (map[ty][tx] === TILE.FLOOR) map[ty][tx] = TILE.TRAP;
        }
    }

    // Place special features
    if (!isBoss && Math.random() < 0.3) {
        const room = rooms.length > 2 ? rooms[rng(1, rooms.length - 2)] : rooms[0];
        map[room.cy][room.cx] = TILE.SHRINE;
    }
    if (!isBoss && Math.random() < 0.25) {
        const room = rooms.length > 2 ? rooms[rng(1, rooms.length - 2)] : rooms[0];
        const cx2 = rng(room.x + 1, room.x + room.w - 2);
        const cy2 = rng(room.y + 1, room.y + room.h - 2);
        if (map[cy2][cx2] === TILE.FLOOR) map[cy2][cx2] = TILE.CHEST;
    }

    return { map, rooms };
}

function getTheme(floor) {
    const idx = (Math.floor((floor - 1) / 5)) % THEMES.length;
    return THEMES[idx];
}

// ===== ENTITY PLACEMENT =====
function populateFloor(floorNum, rooms) {
    const entities = [];
    const items = [];
    const theme = getTheme(floorNum);
    const isBoss = floorNum % 5 === 0;

    // Place enemies
    const firstRoom = rooms[0];
    for (let i = 1; i < rooms.length; i++) {
        const room = rooms[i];
        const isLast = i === rooms.length - 1;

        if (isBoss && isLast) {
            // Boss in last room
            const def = getEnemyDef(theme.boss, floorNum);
            entities.push({ ...def, name: theme.boss, x: room.cx, y: room.cy });
        } else {
            const numEnemies = rng(1, Math.min(3, 1 + Math.floor(floorNum / 3)));
            for (let e = 0; e < numEnemies; e++) {
                const ex = rng(room.x + 1, room.x + room.w - 2);
                const ey = rng(room.y + 1, room.y + room.h - 2);
                if (!entities.some(en => en.x === ex && en.y === ey)) {
                    const name = pick(theme.enemies);
                    const def = getEnemyDef(name, floorNum);
                    entities.push({ ...def, name, x: ex, y: ey, alerted: false });
                }
            }
        }
    }

    // Place items on the floor
    const numItems = rng(2, 4 + Math.floor(floorNum / 3));
    for (let i = 0; i < numItems; i++) {
        const room = rooms[rng(0, rooms.length - 1)];
        const ix = rng(room.x + 1, room.x + room.w - 2);
        const iy = rng(room.y + 1, room.y + room.h - 2);
        if (!items.some(it => it.x === ix && it.y === iy)) {
            if (Math.random() < 0.4) {
                // Gold pile
                items.push({ x: ix, y: iy, type: 'gold', amount: rng(3, 8 + floorNum * 2) });
            } else {
                const item = generateItemDrop(floorNum);
                items.push({ x: ix, y: iy, ...item });
            }
        }
    }

    return { entities, items };
}

// ===== FIELD OF VIEW =====
function computeFOV() {
    const p = game.player;
    const radius = p.viewRadius;
    game.visible = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(false));

    for (let angle = 0; angle < 360; angle += 1) {
        const rad = angle * Math.PI / 180;
        const dx = Math.cos(rad);
        const dy = Math.sin(rad);
        let x = p.x + 0.5;
        let y = p.y + 0.5;
        for (let step = 0; step < radius; step++) {
            const ix = Math.floor(x);
            const iy = Math.floor(y);
            if (ix < 0 || ix >= MAP_W || iy < 0 || iy >= MAP_H) break;
            game.visible[iy][ix] = true;
            game.explored[iy][ix] = true;
            if (game.map[iy][ix] === TILE.WALL) break;
            x += dx * 0.5;
            y += dy * 0.5;
        }
    }
}

// ===== COMBAT =====
function calcDamage(atk, def) {
    const raw = Math.max(1, atk - Math.floor(def / 2) + rng(-1, 2));
    return raw;
}

function playerAttack(enemy) {
    const atk = getPlayerAtk();
    const isCrit = Math.random() * 100 < getPlayerCrit();
    let dmg = calcDamage(atk, enemy.def);
    if (isCrit) dmg = Math.ceil(dmg * 2);

    enemy.hp -= dmg;
    game.stats.damageDealt += dmg;
    game.shakeTimer = 6;
    addFloatingText(enemy.x, enemy.y, `-${dmg}`, isCrit ? '#ff0' : '#f88');

    if (isCrit) {
        addMessage(`Kritischer Treffer! Du triffst ${enemy.name} für ${dmg} Schaden!`, 'combat');
    } else {
        addMessage(`Du triffst ${enemy.name} für ${dmg} Schaden.`, 'combat');
    }

    if (enemy.hp <= 0) {
        killEnemy(enemy);
    }
}

function enemyAttack(enemy) {
    const def = getPlayerDef();
    const dmg = calcDamage(enemy.atk, def);
    game.player.hp -= dmg;
    addFloatingText(game.player.x, game.player.y, `-${dmg}`, '#f44');
    addMessage(`${enemy.name} trifft dich für ${dmg} Schaden!`, 'combat');
    game.shakeTimer = 4;

    if (game.player.hp <= 0) {
        game.player.hp = 0;
        playerDeath();
    }
}

function killEnemy(enemy) {
    const idx = game.entities.indexOf(enemy);
    if (idx !== -1) game.entities.splice(idx, 1);

    const goldGain = Math.ceil(enemy.gold * game.player.goldMult);
    game.player.gold += goldGain;
    game.player.xp += enemy.xp;
    game.stats.kills++;

    addMessage(`${enemy.name} besiegt! +${enemy.xp} XP, +${goldGain} Gold`, 'special');
    addFloatingText(enemy.x, enemy.y, `+${enemy.xp}XP`, '#ff0');

    if (enemy.boss) {
        game.stats.bossesKilled++;
        addMessage(`BOSS BESIEGT: ${enemy.name}!`, 'special');
    }

    // Item drop
    const dropChance = 0.3 + game.player.dropBonus + (enemy.boss ? 0.7 : 0);
    if (Math.random() < dropChance) {
        const item = generateItemDrop(game.floor);
        game.items.push({ x: enemy.x, y: enemy.y, ...item });
        game.stats.itemsFound++;
    }

    // Check level up
    checkLevelUp();
}

function checkLevelUp() {
    while (game.player.xp >= game.player.xpToNext) {
        game.player.xp -= game.player.xpToNext;
        game.player.level++;
        game.player.xpToNext = Math.floor(12 * Math.pow(1.4, game.player.level - 1));
        game.player.hp = Math.min(game.player.hp + 10, getPlayerMaxHp());
        addMessage(`LEVEL UP! Du bist jetzt Level ${game.player.level}!`, 'special');
        showLevelUpChoices();
    }
}

function showLevelUpChoices() {
    const available = ALL_PERKS.filter(p => {
        if (p.minLvl && game.player.level < p.minLvl) return false;
        if (p.unique && game.player.pickedPerks.includes(p.name)) return false;
        return true;
    });
    const choices = shuffle([...available]).slice(0, 3);
    game.pendingPerks = choices;
    game.state = 'levelup';
    renderLevelUpUI(choices);
}

function renderLevelUpUI(choices) {
    const overlay = document.getElementById('levelup-overlay');
    const container = document.getElementById('levelup-choices');
    container.innerHTML = '';
    choices.forEach((perk, i) => {
        const btn = document.createElement('button');
        btn.className = 'levelup-choice';
        btn.innerHTML = `<span class="choice-key">[${i + 1}]</span> ${perk.name}<span class="choice-desc">${perk.desc}</span>`;
        btn.onclick = () => selectPerk(i);
        container.appendChild(btn);
    });
    overlay.classList.remove('hidden');
}

function selectPerk(index) {
    const perk = game.pendingPerks[index];
    if (!perk) return;
    perk.apply(game.player);
    if (perk.unique) game.player.pickedPerks.push(perk.name);
    addMessage(`Verbesserung gewählt: ${perk.name}`, 'special');
    game.pendingPerks = [];
    document.getElementById('levelup-overlay').classList.add('hidden');
    game.state = 'playing';
}

function playerDeath() {
    game.state = 'dead';
    const overlay = document.getElementById('death-overlay');
    document.getElementById('death-stats').innerHTML = `
        <div><span class="death-stat-label">Erreichte Etage:</span> <span class="death-stat-value">${game.floor}</span></div>
        <div><span class="death-stat-label">Level:</span> <span class="death-stat-value">${game.player.level}</span></div>
        <div><span class="death-stat-label">Besiegte Gegner:</span> <span class="death-stat-value">${game.stats.kills}</span></div>
        <div><span class="death-stat-label">Bosse besiegt:</span> <span class="death-stat-value">${game.stats.bossesKilled}</span></div>
        <div><span class="death-stat-label">Gesammeltes Gold:</span> <span class="death-stat-value">${game.player.gold}</span></div>
        <div><span class="death-stat-label">Zuganzahl:</span> <span class="death-stat-value">${game.turn}</span></div>
    `;
    overlay.classList.remove('hidden');
}

// ===== FLOOR MANAGEMENT =====
function enterFloor(floorNum) {
    game.floor = floorNum;
    const { map, rooms } = generateMap(floorNum);
    game.map = map;
    game.rooms = rooms;
    game.explored = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(false));
    game.visible = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(false));

    const { entities, items } = populateFloor(floorNum, rooms);
    game.entities = entities;
    game.items = items;

    // Place player in first room
    const firstRoom = rooms[0];
    game.player.x = firstRoom.cx;
    game.player.y = firstRoom.cy;

    const theme = getTheme(floorNum);
    const isBoss = floorNum % 5 === 0;
    document.getElementById('floor-display').textContent = `Etage ${floorNum}`;
    document.getElementById('theme-display').textContent = theme.name;

    if (isBoss) {
        addMessage(`--- ETAGE ${floorNum}: ${theme.name} (BOSS) ---`, 'danger');
    } else {
        addMessage(`--- Etage ${floorNum}: ${theme.name} ---`, 'info');
    }

    game.stats.floorsCleared = Math.max(game.stats.floorsCleared, floorNum - 1);
    computeFOV();
}

// ===== AI =====
function processEnemies() {
    const p = game.player;
    for (const e of game.entities) {
        if (!game.visible[e.y] || !game.visible[e.y][e.x]) {
            // Not visible: only alerted enemies wander toward last known pos
            if (e.behavior === 'guard') continue;
            if (e.alerted && Math.random() < 0.3) {
                moveEnemyRandom(e);
            }
            continue;
        }

        e.alerted = true;
        const d = dist(e.x, e.y, p.x, p.y);

        switch (e.behavior) {
            case 'chase':
            case 'ranged':
            case 'summon':
                moveEnemyToward(e, p.x, p.y);
                break;
            case 'wander':
                if (d <= 4) moveEnemyToward(e, p.x, p.y);
                else moveEnemyRandom(e);
                break;
            case 'erratic':
                if (Math.random() < 0.6) moveEnemyToward(e, p.x, p.y);
                else moveEnemyRandom(e);
                break;
            case 'ambush':
                if (d <= 2) moveEnemyToward(e, p.x, p.y);
                // else stay still
                break;
            case 'guard':
                if (d <= 5) moveEnemyToward(e, p.x, p.y);
                break;
        }
    }
}

function moveEnemyToward(e, tx, ty) {
    const dx = Math.sign(tx - e.x);
    const dy = Math.sign(ty - e.y);
    // Adjacent to player? Attack!
    if (Math.abs(e.x - tx) <= 1 && Math.abs(e.y - ty) <= 1 && (dx !== 0 || dy !== 0)) {
        if (Math.abs(e.x - tx) + Math.abs(e.y - ty) <= 1) {
            enemyAttack(e);
            return;
        }
    }
    // Try to move toward player
    const moves = [];
    if (dx !== 0) moves.push({ x: e.x + dx, y: e.y });
    if (dy !== 0) moves.push({ x: e.x, y: e.y + dy });
    if (dx !== 0 && dy !== 0) moves.push({ x: e.x + dx, y: e.y + dy });
    shuffle(moves);
    for (const m of moves) {
        if (canMoveTo(m.x, m.y) && !entityAt(m.x, m.y) && !(m.x === game.player.x && m.y === game.player.y)) {
            e.x = m.x;
            e.y = m.y;
            return;
        }
    }
}

function moveEnemyRandom(e) {
    const dirs = shuffle([{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }]);
    for (const d of dirs) {
        const nx = e.x + d.x, ny = e.y + d.y;
        if (canMoveTo(nx, ny) && !entityAt(nx, ny) && !(nx === game.player.x && ny === game.player.y)) {
            e.x = nx;
            e.y = ny;
            return;
        }
    }
}

function canMoveTo(x, y) {
    if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return false;
    const t = game.map[y][x];
    return t !== TILE.WALL && t !== TILE.LAVA;
}

function entityAt(x, y) {
    return game.entities.find(e => e.x === x && e.y === y);
}

function itemsAt(x, y) {
    return game.items.filter(i => i.x === x && i.y === y);
}

// ===== PLAYER ACTIONS =====
function movePlayer(dx, dy) {
    if (game.state !== 'playing') return;
    const nx = game.player.x + dx;
    const ny = game.player.y + dy;

    if (!canMoveTo(nx, ny)) return;

    // Check for enemy at target
    const enemy = entityAt(nx, ny);
    if (enemy) {
        playerAttack(enemy);
        endTurn();
        return;
    }

    game.player.x = nx;
    game.player.y = ny;

    // Step on tile effects
    const tile = game.map[ny][nx];
    if (tile === TILE.STAIRS) {
        addMessage('Du siehst eine Treppe nach unten. Drücke E zum Absteigen.', 'info');
    } else if (tile === TILE.TRAP) {
        const dmg = rng(3, 5 + game.floor);
        game.player.hp -= dmg;
        game.map[ny][nx] = TILE.FLOOR;
        addMessage(`Du trittst in eine Falle! ${dmg} Schaden!`, 'danger');
        addFloatingText(nx, ny, `-${dmg}`, '#f44');
        game.shakeTimer = 4;
        if (game.player.hp <= 0) { game.player.hp = 0; playerDeath(); }
    } else if (tile === TILE.WATER) {
        // Slowed in water, no extra cost but flavor
        if (Math.random() < 0.3) addMessage('Du watest durch flaches Wasser.', 'info');
    }

    // Auto-pickup gold
    const floorItems = itemsAt(nx, ny);
    const goldItems = floorItems.filter(i => i.type === 'gold');
    goldItems.forEach(gi => {
        game.player.gold += gi.amount;
        addMessage(`+${gi.amount} Gold aufgehoben.`, 'item');
        addFloatingText(nx, ny, `+${gi.amount}g`, '#ee0');
        game.items.splice(game.items.indexOf(gi), 1);
    });

    // Notify of other items
    const otherItems = floorItems.filter(i => i.type !== 'gold');
    if (otherItems.length > 0) {
        addMessage(`Du siehst: ${otherItems.map(i => i.name).join(', ')}. Drücke E zum Aufheben.`, 'item');
    }

    endTurn();
}

function playerWait() {
    if (game.state !== 'playing') return;
    // Resting heals
    const regen = getPlayerRegen();
    const maxHp = getPlayerMaxHp();
    if (game.player.hp < maxHp) {
        game.player.hp = Math.min(maxHp, game.player.hp + regen);
        addMessage(`Du rastest... +${regen} HP`, 'info');
    } else {
        addMessage('Du wartest einen Moment.', 'info');
    }
    endTurn();
}

function playerInteract() {
    if (game.state !== 'playing') return;
    const { x, y } = game.player;
    const tile = game.map[y][x];

    // Stairs
    if (tile === TILE.STAIRS) {
        enterFloor(game.floor + 1);
        return;
    }

    // Shrine
    if (tile === TILE.SHRINE) {
        const r = Math.random();
        game.map[y][x] = TILE.FLOOR;
        if (r < 0.4) {
            const heal = rng(10, 20 + game.floor * 2);
            game.player.hp = Math.min(getPlayerMaxHp(), game.player.hp + heal);
            addMessage(`Der Schrein heilt dich! +${heal} HP`, 'special');
        } else if (r < 0.7) {
            game.player.baseAtk += 2;
            addMessage('Der Schrein stärkt deine Waffe! +2 ATK', 'special');
        } else if (r < 0.9) {
            game.player.baseDef += 2;
            addMessage('Der Schrein härtet deine Haut! +2 DEF', 'special');
        } else {
            game.player.maxHp += 10;
            game.player.hp += 10;
            addMessage('Der Schrein stärkt deine Lebenskraft! +10 Max HP', 'special');
        }
        return;
    }

    // Chest
    if (tile === TILE.CHEST) {
        game.map[y][x] = TILE.FLOOR;
        const numItems = rng(1, 3);
        for (let i = 0; i < numItems; i++) {
            const item = generateItemDrop(game.floor + 2); // Chests give slightly better loot
            game.items.push({ x, y, ...item });
        }
        const goldAmount = rng(10, 20 + game.floor * 3);
        game.player.gold += goldAmount;
        addMessage(`Truhe geöffnet! +${goldAmount} Gold und ${numItems} Gegenstände!`, 'special');
        game.stats.itemsFound += numItems;
        return;
    }

    // Pick up items
    const floorItems = itemsAt(x, y).filter(i => i.type !== 'gold');
    if (floorItems.length > 0) {
        const item = floorItems[0];
        if (item.type === 'equipment') {
            // Auto-equip or add to inventory
            const slot = item.slot;
            const current = game.player.equipment[slot];
            if (!current) {
                game.player.equipment[slot] = item;
                addMessage(`${item.name} angelegt!`, 'item');
            } else if (game.player.inventory.length < game.player.maxInventory) {
                game.player.inventory.push(item);
                addMessage(`${item.name} ins Inventar gelegt.`, 'item');
            } else {
                // Swap with equipped
                game.player.equipment[slot] = item;
                game.items.push({ x, y, ...current });
                addMessage(`${item.name} angelegt. ${current.name} abgelegt.`, 'item');
            }
        } else if (item.type === 'consumable') {
            if (game.player.inventory.length < game.player.maxInventory) {
                game.player.inventory.push(item);
                addMessage(`${item.name} aufgehoben.`, 'item');
            } else {
                addMessage('Inventar voll!', 'danger');
                return;
            }
        }
        game.items.splice(game.items.indexOf(item), 1);
    }
}

function useItem(index) {
    if (game.state !== 'playing') return;
    const inv = game.player.inventory;
    if (index < 0 || index >= inv.length) return;
    const item = inv[index];

    if (item.type === 'consumable') {
        switch (item.effect) {
            case 'heal':
                const healed = Math.min(item.power, getPlayerMaxHp() - game.player.hp);
                game.player.hp += healed;
                addMessage(`${item.name} benutzt: +${healed} HP`, 'item');
                break;
            case 'buff_atk':
                game.activeBuffs.push({ type: 'buff_atk', power: item.power, turns: item.duration });
                addMessage(`${item.name} benutzt: +${item.power} ATK für ${item.duration} Züge!`, 'item');
                break;
            case 'buff_def':
                game.activeBuffs.push({ type: 'buff_def', power: item.power, turns: item.duration });
                addMessage(`${item.name} benutzt: +${item.power} DEF für ${item.duration} Züge!`, 'item');
                break;
            case 'teleport':
                const room = pick(game.rooms);
                game.player.x = rng(room.x + 1, room.x + room.w - 2);
                game.player.y = rng(room.y + 1, room.y + room.h - 2);
                addMessage('Du wirst teleportiert!', 'special');
                computeFOV();
                break;
            case 'reveal':
                for (let y = 0; y < MAP_H; y++)
                    for (let x = 0; x < MAP_W; x++)
                        game.explored[y][x] = true;
                addMessage('Die gesamte Karte wurde enthüllt!', 'special');
                break;
            case 'fire':
                let hits = 0;
                game.entities.filter(e => dist(e.x, e.y, game.player.x, game.player.y) <= 3).forEach(e => {
                    e.hp -= item.power;
                    addFloatingText(e.x, e.y, `-${item.power}`, '#f80');
                    if (e.hp <= 0) killEnemy(e);
                    hits++;
                });
                addMessage(`Feuerschriftrolle! ${hits} Feinde getroffen!`, 'combat');
                game.shakeTimer = 8;
                break;
        }
        inv.splice(index, 1);
        endTurn();
    } else if (item.type === 'equipment') {
        // Equip from inventory
        const slot = item.slot;
        const current = game.player.equipment[slot];
        game.player.equipment[slot] = item;
        inv.splice(index, 1);
        if (current) inv.push(current);
        addMessage(`${item.name} angelegt.`, 'item');
    }
}

function dropItem(index) {
    const inv = game.player.inventory;
    if (index < 0 || index >= inv.length) return;
    const item = inv.splice(index, 1)[0];
    game.items.push({ x: game.player.x, y: game.player.y, ...item });
    addMessage(`${item.name} fallengelassen.`, 'info');
}

// ===== TURN PROCESSING =====
function endTurn() {
    game.turn++;
    document.getElementById('turn-display').textContent = `Zug: ${game.turn}`;

    // Process enemy AI
    processEnemies();

    // Tick buffs
    game.activeBuffs = game.activeBuffs.filter(b => {
        b.turns--;
        if (b.turns <= 0) {
            addMessage(`Buff abgelaufen: ${b.type === 'buff_atk' ? 'Stärke' : 'Eisenhaut'}`, 'info');
            return false;
        }
        return true;
    });

    // Recompute FOV
    computeFOV();

    // Update UI
    updateUI();
}

// ===== MESSAGES =====
function addMessage(text, type = '') {
    game.messages.push({ text, type });
    if (game.messages.length > 100) game.messages.shift();
    const container = document.getElementById('messages');
    const div = document.createElement('div');
    div.className = `msg ${type}`;
    div.textContent = text;
    container.appendChild(div);
    container.parentElement.scrollTop = container.parentElement.scrollHeight;
}

function addFloatingText(x, y, text, color) {
    game.floatingTexts.push({ x, y, text, color, life: 30, maxLife: 30 });
}

// ===== UI UPDATE =====
function updateUI() {
    const p = game.player;
    const maxHp = getPlayerMaxHp();

    // HP bar
    const hpPercent = (p.hp / maxHp) * 100;
    document.getElementById('hp-bar').style.width = `${hpPercent}%`;
    document.getElementById('hp-text').textContent = `${p.hp}/${maxHp}`;

    // XP bar
    const xpPercent = (p.xp / p.xpToNext) * 100;
    document.getElementById('xp-bar').style.width = `${xpPercent}%`;
    document.getElementById('xp-text').textContent = `${p.xp}/${p.xpToNext}`;

    // Stats
    document.getElementById('atk-val').textContent = getPlayerAtk();
    document.getElementById('def-val').textContent = getPlayerDef();
    document.getElementById('lvl-val').textContent = p.level;
    document.getElementById('gold-val').textContent = p.gold;

    // Equipment
    const slots = ['weapon', 'armor', 'ring', 'amulet'];
    const slotLabels = { weapon: 'Waffe', armor: 'Rüstung', ring: 'Ring', amulet: 'Amulett' };
    slots.forEach(slot => {
        const el = document.getElementById(`equip-${slot}`);
        const item = p.equipment[slot];
        if (item) {
            el.textContent = `${slotLabels[slot]}: ${item.name}`;
            el.className = 'equip-slot has-item';
            el.style.borderLeftColor = item.color || '#e8c840';
        } else {
            el.textContent = `${slotLabels[slot]}: -`;
            el.className = 'equip-slot';
            el.style.borderLeftColor = '';
        }
    });

    // Inventory
    const invList = document.getElementById('inventory-list');
    invList.innerHTML = '';
    p.inventory.forEach((item, i) => {
        const div = document.createElement('div');
        div.className = 'inv-item';
        const color = item.color || (item.type === 'consumable' ? '#8e8' : '#ccc');
        div.innerHTML = `<span class="inv-key">[${i + 1}]</span> <span style="color:${color}">${item.name}</span>`;
        div.title = itemDescription(item);
        invList.appendChild(div);
    });
}

// ===== RENDERING =====
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');

let tileSize = 20;
let offsetX = 0, offsetY = 0;

function resizeCanvas() {
    const container = canvas.parentElement;
    const sideW = document.getElementById('side-panel').offsetWidth || 260;
    canvas.width = Math.max(400, container.clientWidth - sideW);
    canvas.height = Math.max(300, container.clientHeight);
    tileSize = Math.min(
        Math.floor(canvas.width / MAP_W),
        Math.floor(canvas.height / MAP_H)
    );
    tileSize = Math.max(tileSize, 10);
    offsetX = Math.floor((canvas.width - MAP_W * tileSize) / 2);
    offsetY = Math.floor((canvas.height - MAP_H * tileSize) / 2);
}

function getTileColor(tile, theme) {
    switch (tile) {
        case TILE.WALL: return theme.wall;
        case TILE.FLOOR: return theme.floor || '#1a1815';
        case TILE.DOOR: return '#6a5a3a';
        case TILE.STAIRS: return '#e8c840';
        case TILE.WATER: return theme.water || '#2a4a6a';
        case TILE.LAVA: return '#8a2a0a';
        case TILE.GRASS: return '#1a3018';
        case TILE.CRYSTAL: return '#2a4a5a';
        case TILE.SHRINE: return '#6a4aaa';
        case TILE.CHEST: return '#8a6a20';
        case TILE.SHOP: return '#2a6a3a';
        case TILE.TRAP: return theme.floor || '#1a1815'; // Hidden trap looks like floor
        default: return '#000';
    }
}

function getTileSymbol(tile) {
    switch (tile) {
        case TILE.STAIRS: return '▼';
        case TILE.WATER: return '≈';
        case TILE.LAVA: return '≈';
        case TILE.GRASS: return '♣';
        case TILE.CRYSTAL: return '◆';
        case TILE.SHRINE: return '☆';
        case TILE.CHEST: return '■';
        case TILE.SHOP: return '$';
        default: return '';
    }
}

function render() {
    game.animFrame++;
    resizeCanvas();
    ctx.fillStyle = '#08080e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (game.state === 'start') {
        requestAnimationFrame(render);
        return;
    }

    const theme = getTheme(game.floor);
    const p = game.player;

    // Apply shake
    let sx = 0, sy = 0;
    if (game.shakeTimer > 0) {
        sx = rng(-2, 2);
        sy = rng(-2, 2);
        game.shakeTimer--;
    }

    ctx.save();
    ctx.translate(sx, sy);

    // Draw tiles
    for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
            const px = offsetX + x * tileSize;
            const py = offsetY + y * tileSize;

            if (game.visible[y][x]) {
                const tile = game.map[y][x];
                ctx.fillStyle = getTileColor(tile, theme);
                ctx.fillRect(px, py, tileSize, tileSize);

                // Tile symbol
                const sym = getTileSymbol(tile);
                if (sym) {
                    // Animated water/lava shimmer
                    const shimmer = (tile === TILE.WATER || tile === TILE.LAVA) ?
                        Math.sin(game.animFrame * 0.05 + x * 0.7 + y * 0.5) * 0.2 + 0.8 : 1;
                    ctx.globalAlpha = shimmer;
                    ctx.fillStyle = tile === TILE.STAIRS ? '#fff' :
                                   tile === TILE.LAVA ? '#f84' :
                                   tile === TILE.SHRINE ? '#c8f' :
                                   tile === TILE.CHEST ? '#fd0' :
                                   tile === TILE.WATER ? '#4a7aaa' :
                                   tile === TILE.CRYSTAL ? `hsl(${180 + Math.sin(game.animFrame * 0.03 + x) * 20}, 60%, 65%)` :
                                   theme.accent;
                    ctx.font = `${Math.floor(tileSize * 0.7)}px monospace`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(sym, px + tileSize / 2, py + tileSize / 2);
                    ctx.globalAlpha = 1;
                }

                // Distance-based fog of war dimming
                const d2 = dist(x, y, p.x, p.y);
                if (d2 > 3) {
                    const fogAlpha = Math.min(0.5, (d2 - 3) * 0.06);
                    ctx.fillStyle = `rgba(0,0,0,${fogAlpha})`;
                    ctx.fillRect(px, py, tileSize, tileSize);
                }
                // Wall shading
                if (tile === TILE.WALL) {
                    ctx.fillStyle = 'rgba(0,0,0,0.15)';
                    ctx.fillRect(px, py, tileSize, tileSize);
                }
            } else if (game.explored[y][x]) {
                const tile = game.map[y][x];
                ctx.fillStyle = getTileColor(tile, theme);
                ctx.globalAlpha = 0.3;
                ctx.fillRect(px, py, tileSize, tileSize);
                ctx.globalAlpha = 1.0;
            }
        }
    }

    // Draw items
    for (const item of game.items) {
        if (!game.visible[item.y] || !game.visible[item.y][item.x]) continue;
        const px = offsetX + item.x * tileSize;
        const py = offsetY + item.y * tileSize;
        let ch, color;
        if (item.type === 'gold') { ch = '*'; color = '#fd0'; }
        else if (item.type === 'consumable') { ch = '!'; color = '#4f4'; }
        else if (item.slot === 'weapon') { ch = '/'; color = item.color || '#ccc'; }
        else if (item.slot === 'armor') { ch = '['; color = item.color || '#ccc'; }
        else if (item.slot === 'ring') { ch = '°'; color = item.color || '#ccc'; }
        else if (item.slot === 'amulet') { ch = '♦'; color = item.color || '#ccc'; }
        else { ch = '?'; color = '#ccc'; }

        ctx.fillStyle = color;
        ctx.font = `bold ${Math.floor(tileSize * 0.75)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, px + tileSize / 2, py + tileSize / 2);
    }

    // Draw enemies
    for (const e of game.entities) {
        if (!game.visible[e.y] || !game.visible[e.y][e.x]) continue;
        const px = offsetX + e.x * tileSize;
        const py = offsetY + e.y * tileSize;

        // Background highlight for enemies
        ctx.fillStyle = e.boss ? 'rgba(200,50,50,0.3)' : 'rgba(150,50,50,0.15)';
        ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);

        ctx.fillStyle = e.color;
        ctx.font = `bold ${Math.floor(tileSize * 0.8)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.ch, px + tileSize / 2, py + tileSize / 2);

        // HP bar for damaged enemies
        if (e.hp < e.maxHp) {
            const barW = tileSize - 4;
            const hpRatio = e.hp / e.maxHp;
            ctx.fillStyle = '#300';
            ctx.fillRect(px + 2, py, barW, 3);
            ctx.fillStyle = e.boss ? '#f44' : '#c44';
            ctx.fillRect(px + 2, py, barW * hpRatio, 3);
        }
    }

    // Draw player
    {
        const px = offsetX + p.x * tileSize;
        const py = offsetY + p.y * tileSize;
        // Pulsing glow
        const pulse = 0.12 + Math.sin(game.animFrame * 0.06) * 0.06;
        ctx.fillStyle = `rgba(232,200,64,${pulse})`;
        ctx.fillRect(px - 3, py - 3, tileSize + 6, tileSize + 6);
        // HP-based player color
        const hpRatio = p.hp / getPlayerMaxHp();
        const pColor = hpRatio > 0.6 ? '#e8c840' : hpRatio > 0.3 ? '#e89840' : '#e84840';
        ctx.fillStyle = pColor;
        ctx.font = `bold ${Math.floor(tileSize * 0.9)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('@', px + tileSize / 2, py + tileSize / 2);
    }

    // Draw floating texts
    game.floatingTexts = game.floatingTexts.filter(ft => {
        ft.life--;
        const progress = 1 - ft.life / ft.maxLife;
        const px = offsetX + ft.x * tileSize + tileSize / 2;
        const py = offsetY + ft.y * tileSize - progress * 20;
        ctx.globalAlpha = ft.life / ft.maxLife;
        ctx.fillStyle = ft.color;
        ctx.font = `bold ${Math.floor(tileSize * 0.6)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, px, py);
        ctx.globalAlpha = 1;
        return ft.life > 0;
    });

    ctx.restore();

    // Render minimap
    if (game.showMinimap) renderMinimap();

    requestAnimationFrame(render);
}

function renderMinimap() {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    minimapCtx.fillStyle = '#08080e';
    minimapCtx.fillRect(0, 0, mw, mh);

    const scale = Math.min(mw / MAP_W, mh / MAP_H);
    const ox = (mw - MAP_W * scale) / 2;
    const oy = (mh - MAP_H * scale) / 2;

    for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
            if (!game.explored[y][x]) continue;
            const tile = game.map[y][x];
            if (tile === TILE.WALL) {
                minimapCtx.fillStyle = game.visible[y][x] ? '#333' : '#1a1a1a';
            } else if (tile === TILE.STAIRS) {
                minimapCtx.fillStyle = '#e8c840';
            } else {
                minimapCtx.fillStyle = game.visible[y][x] ? '#444' : '#222';
            }
            minimapCtx.fillRect(ox + x * scale, oy + y * scale, Math.ceil(scale), Math.ceil(scale));
        }
    }

    // Enemies on minimap
    for (const e of game.entities) {
        if (!game.visible[e.y] || !game.visible[e.y][e.x]) continue;
        minimapCtx.fillStyle = e.boss ? '#f44' : '#c66';
        minimapCtx.fillRect(ox + e.x * scale, oy + e.y * scale, Math.ceil(scale), Math.ceil(scale));
    }

    // Player on minimap
    minimapCtx.fillStyle = '#ff0';
    const ps = Math.max(2, Math.ceil(scale));
    minimapCtx.fillRect(
        ox + game.player.x * scale - 1,
        oy + game.player.y * scale - 1,
        ps + 1, ps + 1
    );
}

// ===== INPUT =====
const keyState = {};

document.addEventListener('keydown', (e) => {
    if (keyState[e.key]) return;
    keyState[e.key] = true;

    switch (game.state) {
        case 'start':
            if (e.key === 'Enter') startGame();
            break;

        case 'playing':
            handlePlayingInput(e);
            break;

        case 'levelup':
            if (['1', '2', '3'].includes(e.key)) {
                selectPerk(parseInt(e.key) - 1);
            }
            break;

        case 'dead':
            if (e.key === 'Enter') restartGame();
            break;
    }
});

document.addEventListener('keyup', (e) => {
    keyState[e.key] = false;
});

function handlePlayingInput(e) {
    // Prevent default for all game keys
    const gameKeys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','W','a','A','s','S','d','D',' ','e','E','i','I','Tab','1','2','3','4','5','q','Q'];
    if (gameKeys.includes(e.key)) e.preventDefault();

    switch (e.key) {
        case 'ArrowUp': case 'w': case 'W':
            movePlayer(0, -1);
            break;
        case 'ArrowDown': case 's': case 'S':
            movePlayer(0, 1);
            break;
        case 'ArrowLeft': case 'a': case 'A':
            movePlayer(-1, 0);
            break;
        case 'ArrowRight': case 'd': case 'D':
            movePlayer(1, 0);
            break;
        case ' ':
            playerWait();
            break;
        case 'e': case 'E':
            playerInteract();
            break;
        case 'i': case 'I':
            const panel = document.getElementById('inventory-panel');
            panel.style.display = panel.style.display === 'none' ? 'block' : '';
            break;
        case 'Tab':
            game.showMinimap = !game.showMinimap;
            document.getElementById('minimap-container').style.display = game.showMinimap ? 'block' : 'none';
            break;
        case '1': case '2': case '3': case '4': case '5':
            useItem(parseInt(e.key) - 1);
            break;
        case 'q': case 'Q':
            if (game.player.inventory.length > 0) {
                dropItem(game.player.inventory.length - 1);
            }
            break;
    }
}

// ===== GAME INIT =====
function startGame() {
    game.player = createPlayer();
    game.floor = 0;
    game.turn = 0;
    game.messages = [];
    game.activeBuffs = [];
    game.floatingTexts = [];
    game.stats = { kills: 0, damageDealt: 0, itemsFound: 0, floorsCleared: 0, bossesKilled: 0 };
    document.getElementById('messages').innerHTML = '';
    document.getElementById('start-overlay').classList.add('hidden');
    document.getElementById('death-overlay').classList.add('hidden');

    addMessage('Willkommen in den Endlosen Tiefen!', 'special');
    addMessage('Erkunde den Dungeon und werde stärker.', 'info');

    enterFloor(1);
    updateUI();
    game.state = 'playing';
}

function restartGame() {
    document.getElementById('death-overlay').classList.add('hidden');
    startGame();
}

// ===== CANVAS HOVER TOOLTIP =====
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const tileX = Math.floor((mx - offsetX) / tileSize);
    const tileY = Math.floor((my - offsetY) / tileSize);

    let tooltip = '';
    if (tileX >= 0 && tileX < MAP_W && tileY >= 0 && tileY < MAP_H && game.visible[tileY] && game.visible[tileY][tileX]) {
        const entity = entityAt(tileX, tileY);
        if (entity) {
            tooltip = `${entity.name} (HP: ${entity.hp}/${entity.maxHp} ATK: ${entity.atk} DEF: ${entity.def})`;
        } else if (tileX === game.player.x && tileY === game.player.y) {
            tooltip = `Held (HP: ${game.player.hp}/${getPlayerMaxHp()} ATK: ${getPlayerAtk()} DEF: ${getPlayerDef()})`;
        } else {
            const tile = game.map[tileY][tileX];
            const tileNames = { [TILE.STAIRS]: 'Treppe (E zum Absteigen)', [TILE.SHRINE]: 'Schrein (E zum Beten)', [TILE.CHEST]: 'Truhe (E zum Öffnen)', [TILE.WATER]: 'Wasser', [TILE.LAVA]: 'Lava (unpassierbar)', [TILE.TRAP]: '' };
            if (tileNames[tile]) tooltip = tileNames[tile];
            const fItems = itemsAt(tileX, tileY);
            if (fItems.length > 0) tooltip = fItems.map(i => i.name || `${i.amount} Gold`).join(', ');
        }
    }
    canvas.title = tooltip;
});

// Start render loop
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
render();
