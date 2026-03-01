// Gacha Item Database
const gachaPool = {
    5: [
        { id: '5_1', name: 'Celestial Sword', icon: '⚔️' },
        { id: '5_2', name: 'Void Dragon', icon: '🐉' },
        { id: '5_3', name: 'Aegis Shield', icon: '🛡️' },
        { id: '5_4', name: 'Crown of Gods', icon: '👑' }
    ],
    4: [
        { id: '4_1', name: 'Magic Staff', icon: '🪄' },
        { id: '4_2', name: 'Shadow Wolf', icon: '🐺' },
        { id: '4_3', name: 'Energy Bow', icon: '🏹' },
        { id: '4_4', name: 'Healing Aura', icon: '✨' },
        { id: '4_5', name: 'Crystal Orb', icon: '🔮' }
    ],
    3: [
        { id: '3_1', name: 'Iron Dagger', icon: '🗡️' },
        { id: '3_2', name: 'Blue Slime', icon: '💧' },
        { id: '3_3', name: 'Leather Boots', icon: '👢' },
        { id: '3_4', name: 'Health Potion', icon: '🏺' },
        { id: '3_5', name: 'Wooden Buckler', icon: '🪤' },
        { id: '3_6', name: 'Magic Scroll', icon: '📜' },
        { id: '3_7', name: 'Silver Coin', icon: '🪙' }
    ]
};

// Game State
let currentState = {
    gems: 1600,
    inventory: {}
};

const PULL_COST = 160;

// DOM Elements
const gemCountEl = document.getElementById('gem-count');
const pull1Btn = document.getElementById('pull-1-btn');
const pull10Btn = document.getElementById('pull-10-btn');
const addGemsBtn = document.getElementById('add-gems-btn');
const gachaResultEl = document.getElementById('gacha-result');
const summonAnimationEl = document.getElementById('summon-animation');
const summonMeteorEl = document.getElementById('summon-meteor');
const quickSellBtn = document.getElementById('quick-sell-btn');
const cardsContainer = document.getElementById('cards-container');
const closeResultBtn = document.getElementById('close-result-btn');
const inventoryList = document.getElementById('inventory-list');
const resultTitle = document.getElementById('result-title');
const currencyIcon = document.querySelector('.currency-icon');

// Initialize
function init() {
    updateGemsDisplay();
    updateInventoryDisplay();
}

// UI Updates
function updateGemsDisplay() {
    // Optional: Animate the number change
    gemCountEl.textContent = currentState.gems;

    // Disable buttons if not enough gems
    if (currentState.gems < PULL_COST) {
        pull1Btn.style.opacity = '0.5';
        pull10Btn.style.opacity = '0.5';
    } else if (currentState.gems < PULL_COST * 10) {
        pull1Btn.style.opacity = '1';
        pull10Btn.style.opacity = '0.5';
    } else {
        pull1Btn.style.opacity = '1';
        pull10Btn.style.opacity = '1';
    }
}

function updateInventoryDisplay() {
    const keys = Object.keys(currentState.inventory);

    if (keys.length === 0) {
        inventoryList.innerHTML = '<div class="empty-inv">Your inventory is empty. Start summoning!</div>';
        return;
    }

    inventoryList.innerHTML = '';

    // Sort inventory: 5 stars first, then 4, then 3
    const sortedKeys = keys.sort((a, b) => {
        const starA = parseInt(a[0]);
        const starB = parseInt(b[0]);

        // If same star rating, sort by ID
        if (starA === starB) {
            return a.localeCompare(b);
        }
        return starB - starA;
    });

    sortedKeys.forEach(id => {
        const count = currentState.inventory[id];
        const star = id.split('_')[0];
        const itemObj = gachaPool[star].find(i => i.id === id);

        const div = document.createElement('div');
        div.className = `inv-item star-${star}`;
        const sellValue = SELL_VALUES[star];
        div.innerHTML = `
            <div class="inv-icon">${itemObj.icon}</div>
            <div class="inv-name">${itemObj.name}</div>
            <div class="inv-count">x${count}</div>
            <button class="sell-btn" onclick="sellItem('${id}')" title="Sell for ${sellValue} gems">Sell</button>
        `;
        inventoryList.appendChild(div);
    });
}

// Core Gacha Math
function getRandomItem() {
    const rand = Math.random() * 100;
    let star = 3;

    // 1% for 5-star, 9% for 4-star, 90% for 3-star
    if (rand < 1) {
        star = 5;
    } else if (rand < 10) {
        star = 4;
    }

    const possibleItems = gachaPool[star];
    const picked = possibleItems[Math.floor(Math.random() * possibleItems.length)];
    return { ...picked, star };
}

// Execute Pull
function executePull(times) {
    const totalCost = PULL_COST * times;

    if (currentState.gems < totalCost) {
        // Simple shake animation on gem icon if not enough
        currencyIcon.style.animation = 'none';
        setTimeout(() => {
            currencyIcon.style.animation = 'shake 0.5s';
        }, 10);

        // Ensure bounce animation comes back
        setTimeout(() => {
            currencyIcon.style.animation = 'bounce 2s infinite ease-in-out';
        }, 500);
        return;
    }

    // Deduct cost
    currentState.gems -= totalCost;
    updateGemsDisplay();

    // Generate items
    const results = [];
    for (let i = 0; i < times; i++) {
        const item = getRandomItem();
        results.push(item);

        // Add to inventory
        if (currentState.inventory[item.id]) {
            currentState.inventory[item.id]++;
        } else {
            currentState.inventory[item.id] = 1;
        }
    }

    // Play the animation first
    let highestStar = 3;
    results.forEach(item => {
        if (item.star > highestStar) highestStar = item.star;
    });

    playSummonAnimation(highestStar, () => {
        displayResults(results);
        updateInventoryDisplay();
    });
}

// Sell Values
const SELL_VALUES = {
    3: 10,
    4: 50,
    5: 800
};

// Expose to window so inline onclick handlers in dynamic HTML work
window.sellItem = function (id) {
    if (!currentState.inventory[id] || currentState.inventory[id] <= 0) return;

    const star = id.split('_')[0];
    const value = SELL_VALUES[star];

    // Decrease count or remove
    currentState.inventory[id]--;
    if (currentState.inventory[id] === 0) {
        delete currentState.inventory[id];
    }

    // Add gems
    currentState.gems += value;
    updateGemsDisplay();
    updateInventoryDisplay();

    // Small confetti for selling
    if (typeof confetti !== 'undefined') {
        confetti({
            particleCount: 15,
            spread: 40,
            origin: { y: 0.8 },
            colors: ['#10b981', '#34d399', '#ffffff']
        });
    }
};

// Summon Animation Logic
function playSummonAnimation(highestStar, callback) {
    summonAnimationEl.classList.remove('hidden');

    // Reset classes based on highest rarity
    summonMeteorEl.className = `wish-beam star-${highestStar}`;

    // Trigger beam drop animation
    summonMeteorEl.style.animation = 'none';
    void summonMeteorEl.offsetWidth; // trigger reflow
    summonMeteorEl.style.animation = 'shootBeam 1.2s cubic-bezier(0.4, 0, 1, 1) forwards';

    // Trigger shockwave and flash when beam "hits" the ground (around 70-80% of 1.2s)
    setTimeout(() => {
        const shockwave = document.getElementById('shockwave');
        shockwave.className = `shockwave star-${highestStar}`;
        shockwave.style.animation = 'none';
        void shockwave.offsetWidth;
        shockwave.style.animation = 'explodeShockwave 0.8s ease-out forwards';

        const flash = document.getElementById('flash-overlay');
        flash.style.animation = 'none';
        void flash.offsetWidth;
        flash.style.animation = 'flashScreen 1.5s ease-out forwards';

        // Very fast timeout so the cards appear during the brightest point of the flash
        setTimeout(() => {
            summonAnimationEl.classList.add('hidden');
            callback();
        }, 300); // 300ms after flash starts

    }, 900); // Trigger 900ms after the beam started falling
}

// Result Display Logic
function displayResults(results) {
    cardsContainer.innerHTML = '';
    gachaResultEl.classList.remove('hidden');
    resultTitle.classList.add('hidden');
    closeResultBtn.classList.add('hidden');

    let has5Star = false;
    let has4Star = false;

    results.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = `gacha-card card-star-${item.star}`;
        // Stagger animation timing slightly based on index
        card.style.animationDelay = `${index * 0.15}s`;

        let starsStr = '';
        for (let i = 0; i < item.star; i++) starsStr += '★';

        card.innerHTML = `
            <div class="card-icon">${item.icon}</div>
            <div class="card-name">${item.name}</div>
            <div class="card-stars">${starsStr}</div>
        `;
        cardsContainer.appendChild(card);

        if (item.star === 5) has5Star = true;
        if (item.star === 4) has4Star = true;
    });

    // Timing for showing title and close button
    const totalAnimationTime = (results.length * 0.15 + 0.6) * 1000;

    setTimeout(() => {
        resultTitle.classList.remove('hidden');
        closeResultBtn.classList.remove('hidden');

        // Trigger confetti based on rarity pulled
        if (has5Star) {
            triggerEpicConfetti();
        } else if (has4Star) {
            triggerRareConfetti();
        }
    }, totalAnimationTime);
}

// Effects
function triggerEpicConfetti() {
    if (typeof confetti === 'undefined') return;

    const duration = 3000;
    const end = Date.now() + duration;

    (function frame() {
        confetti({
            particleCount: 5,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#fbbf24', '#f59e0b', '#ffffff']
        });
        confetti({
            particleCount: 5,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#fbbf24', '#f59e0b', '#ffffff']
        });

        if (Date.now() < end) {
            requestAnimationFrame(frame);
        }
    }());
}

function triggerRareConfetti() {
    if (typeof confetti === 'undefined') return;
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#c084fc', '#a855f7', '#ffffff']
    });
}

function triggerGemsConfetti() {
    if (typeof confetti === 'undefined') return;
    confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.1, x: 0.9 },
        colors: ['#3b82f6', '#60a5fa', '#ffffff']
    });
}

// Additional Keyframes dynamically injected
const styleSheet = document.createElement('style');
styleSheet.innerHTML = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
    }
`;
document.head.appendChild(styleSheet);


// Event Listeners
pull1Btn.addEventListener('click', () => executePull(1));
pull10Btn.addEventListener('click', () => executePull(10));

addGemsBtn.addEventListener('click', () => {
    currentState.gems += 1600;
    updateGemsDisplay();
    triggerGemsConfetti();
});

closeResultBtn.addEventListener('click', () => {
    gachaResultEl.classList.add('hidden');
});

if (quickSellBtn) {
    quickSellBtn.addEventListener('click', () => {
        let gemsGained = 0;
        let itemsSold = 0;

        Object.keys(currentState.inventory).forEach(id => {
            if (id.startsWith('3_')) { // It's a 3 star
                const count = currentState.inventory[id];
                gemsGained += count * SELL_VALUES[3];
                itemsSold += count;
                delete currentState.inventory[id]; // removes from inventory
            }
        });

        if (itemsSold > 0) {
            currentState.gems += gemsGained;
            updateGemsDisplay();
            updateInventoryDisplay();

            // Effect check
            if (typeof confetti !== 'undefined') {
                confetti({
                    particleCount: 40,
                    spread: 60,
                    origin: { y: 0.8 },
                    colors: ['#10b981', '#ffffff', '#fbbf24']
                });
            }
        } else {
            // Visual feedback that nothing was sold
            quickSellBtn.style.animation = 'shake 0.5s';
            setTimeout(() => { quickSellBtn.style.animation = 'none'; }, 500);
        }
    });
}

// Run Init
init();
