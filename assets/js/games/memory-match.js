/**
 * NIR Agri-Match Game (Lives & Timer Edition)
 * Match the local crops and livestock!
 * Features:
 * - Levels 1-4 with increasing difficulty
 * - Health/Lives system (Per round)
 * - Countdown Timer
 * - Educational theme
 */

let gameCanvas, ctx;
let gameState = 'ready'; // ready, playing, levelup, ended, gameover
let score = 0;
let moves = 0;
let level = 1;
let lives = 0;
let timeLeft = 0;
let matchedPairs = 0;
let totalPairs = 0;
let gameConfig;
let timerInterval;

// Level Configuration
const levels = [
    { level: 1, name: 'Seedling', rows: 2, cols: 3, time: 30, lives: 5 },   // 3 pairs
    { level: 2, name: 'Sprout',   rows: 3, cols: 4, time: 45, lives: 8 },   // 6 pairs
    { level: 3, name: 'Harvest',  rows: 4, cols: 4, time: 60, lives: 10 },  // 8 pairs
    { level: 4, name: 'Hacienda', rows: 4, cols: 5, time: 90, lives: 12 }   // 10 pairs
];

// Card Theme: NIR Agriculture
const cardEmojis = [
    '🌾', '🥥', '🥭', '🍌', '🐟', '🐖', '☕', '🍫', 
    '🌽', '🥔', '🍍', '🐔', '🐮', '🚜', '👩‍🌾'
];

let cards = [];
let flippedCards = [];
let matchedCards = [];
let canFlip = true;

// Dynamic Card Dimensions
let cardWidth = 80;
let cardHeight = 100;
let cardGap = 15;
let gridRows = 4;
let gridCols = 4;

function initGame(container, config) {
    gameConfig = config;
    container.innerHTML = '';
    
    gameCanvas = document.createElement('canvas');
    gameCanvas.id = 'memory-match-canvas';
    gameCanvas.style.width = '100%';
    gameCanvas.style.height = '100%';
    container.appendChild(gameCanvas);
    ctx = gameCanvas.getContext('2d');
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    setupInputHandlers();
    showStartScreen();
}

function resizeCanvas() {
    if (!gameCanvas.parentElement) return;

    const rect = gameCanvas.parentElement.getBoundingClientRect();
    gameCanvas.width = rect.width;
    gameCanvas.height = rect.height;
    
    calculateCardDimensions();
    
    if (gameState !== 'ready') {
        updateCardPositions();
        render();
    }
}

function calculateCardDimensions() {
    const currentLevelData = levels[level - 1] || levels[0];
    gridRows = currentLevelData.rows;
    gridCols = currentLevelData.cols;

    // Calculate max card size that fits
    const availableWidth = gameCanvas.width - 60; 
    const availableHeight = gameCanvas.height - 180; // Extra space for HUD
    
    const maxW = (availableWidth - (gridCols - 1) * cardGap) / gridCols;
    const maxH = (availableHeight - (gridRows - 1) * cardGap) / gridRows;
    
    cardWidth = Math.min(80, Math.min(maxW, maxH * 0.8));
    cardHeight = cardWidth * 1.25;
}

function setupInputHandlers() {
    gameCanvas.addEventListener('click', (e) => {
        if (gameState === 'ready') { startGame(); return; }
        if (gameState === 'ended' || gameState === 'gameover') { restartGame(); return; }
        if (gameState === 'playing' && canFlip) { handleClick(e); }
    });
    
    document.addEventListener('keydown', (e) => {
        if (gameState === 'ready' && e.key === ' ') { startGame(); }
    });
}

function handleClick(e) {
    const rect = gameCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        
        if (x >= card.x && x <= card.x + cardWidth &&
            y >= card.y && y <= card.y + cardHeight) {
            
            if (!card.flipped && !card.matched && flippedCards.length < 2) {
                flipCard(i);
            }
            break;
        }
    }
}

function flipCard(index) {
    const card = cards[index];
    card.flipped = true;
    flippedCards.push(index);
    render(); // Immediate render to show flip
    
    if (flippedCards.length === 2) {
        moves++;
        canFlip = false;
        
        const card1 = cards[flippedCards[0]];
        const card2 = cards[flippedCards[1]];
        
        if (card1.emoji === card2.emoji) {
            // Match found!
            setTimeout(() => {
                card1.matched = true;
                card2.matched = true;
                matchedPairs++;
                
                const matchBonus = 50 + (level * 10);
                score += matchBonus;
                updateScoreDisplay();
                
                flippedCards = [];
                canFlip = true;
                render();
                
                if (matchedPairs === totalPairs) {
                    handleLevelComplete();
                }
            }, 300);
        } else {
            // No match - LOSE A LIFE
            setTimeout(() => {
                lives--;
                
                if (lives <= 0) {
                    gameOver("Out of Lives!");
                    return;
                }

                card1.flipped = false;
                card2.flipped = false;
                flippedCards = [];
                canFlip = true;
                render();
            }, 1000);
        }
    }
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        if (gameState === 'playing') {
            timeLeft--;
            render(); // Update timer UI
            
            if (timeLeft <= 0) {
                gameOver("Time's Up!");
            }
        }
    }, 1000);
}

function updateScoreDisplay() {
    const scoreEl = document.getElementById('current-score');
    if (scoreEl) scoreEl.textContent = score;
}

function showStartScreen() {
    gameState = 'ready';
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px Fredoka One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🧠 Agri-Match!', gameCanvas.width / 2, gameCanvas.height / 2 - 80);
    
    ctx.font = '24px Nunito, sans-serif';
    ctx.fillStyle = '#a0a0a0';
    ctx.fillText('Match the crops before time runs out!', gameCanvas.width / 2, gameCanvas.height / 2 - 20);
    
    ctx.fillStyle = '#FF4757';
    ctx.fillText('❤️ Watch your lives!', gameCanvas.width / 2, gameCanvas.height / 2 + 20);
    
    ctx.fillStyle = '#4D96FF';
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.fillText('Click or Press SPACE to Start', gameCanvas.width / 2, gameCanvas.height / 2 + 100);
}

function startGame() {
    score = 0;
    level = 1;
    startLevel();
}

function startLevel() {
    const levelConfig = levels[level - 1];
    
    gameState = 'playing';
    moves = 0;
    matchedPairs = 0;
    flippedCards = [];
    canFlip = true;
    
    // Set Level Specifics
    timeLeft = levelConfig.time;
    lives = levelConfig.lives;
    
    // Grid Setup
    gridRows = levelConfig.rows;
    gridCols = levelConfig.cols;
    totalPairs = (gridRows * gridCols) / 2;
    
    // Card Selection
    const shuffledEmojis = [...cardEmojis].sort(() => Math.random() - 0.5);
    const selectedEmojis = shuffledEmojis.slice(0, totalPairs);
    const deck = [...selectedEmojis, ...selectedEmojis];
    
    // Shuffle Deck
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    
    cards = deck.map((emoji, index) => ({
        emoji: emoji,
        flipped: false,
        matched: false,
        x: 0,
        y: 0,
        index: index
    }));
    
    calculateCardDimensions();
    updateCardPositions();
    startTimer();
    render();
}

function updateCardPositions() {
    const totalWidth = gridCols * cardWidth + (gridCols - 1) * cardGap;
    const totalHeight = gridRows * cardHeight + (gridRows - 1) * cardGap;
    const startX = (gameCanvas.width - totalWidth) / 2;
    const startY = (gameCanvas.height - totalHeight) / 2 + 40; // Shifted down for HUD
    
    for (let i = 0; i < cards.length; i++) {
        const row = Math.floor(i / gridCols);
        const col = i % gridCols;
        cards[i].x = startX + col * (cardWidth + cardGap);
        cards[i].y = startY + row * (cardHeight + cardGap);
    }
}

function handleLevelComplete() {
    clearInterval(timerInterval);
    
    if (level < levels.length) {
        gameState = 'levelup';
        const levelBonus = 100 * level;
        const timeBonus = timeLeft * 10;
        score += levelBonus + timeBonus;
        updateScoreDisplay();
        
        render(); // Show level up
        
        setTimeout(() => {
            level++;
            startLevel();
        }, 2500);
    } else {
        endGame();
    }
}

function gameOver(reason) {
    gameState = 'gameover';
    clearInterval(timerInterval);
    render(reason);
}

function render(customMessage = "") {
    // 1. Background
    const gradient = ctx.createLinearGradient(0, 0, 0, gameCanvas.height);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    
    // 2. HUD (Heads-Up Display)
    const levelName = levels[level - 1].name;
    
    // HUD Background Bar
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, gameCanvas.width, 60);
    
    // Level Info (Left)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4D96FF';
    ctx.font = 'bold 20px Nunito, sans-serif';
    ctx.fillText(`Lvl ${level}: ${levelName}`, 20, 38);
    
    // Timer (Center Left)
    const timerColor = timeLeft < 10 ? '#FF4757' : '#ffffff';
    ctx.fillStyle = timerColor;
    ctx.textAlign = 'center';
    ctx.fillText(`⏱️ ${timeLeft}s`, gameCanvas.width * 0.35, 38);

    // Lives (Center Right)
    ctx.fillStyle = '#FF4757';
    ctx.fillText(`❤️ ${lives}`, gameCanvas.width * 0.65, 38);
    
    // Score (Right)
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFD93D';
    ctx.fillText(`⭐ ${score}`, gameCanvas.width - 20, 38);
    
    // 3. Draw Game State Overlays or Cards
    if (gameState === 'levelup') {
        drawOverlay('LEVEL COMPLETE!', `Next: ${levels[level].name}`, '#6BCB77');
        return;
    }
    
    if (gameState === 'gameover') {
        drawOverlay('GAME OVER', customMessage, '#FF4757');
        return;
    }
    
    if (gameState === 'ended') { // Win
        // This is handled in endGame() usually, but for render loop safety:
        return;
    }
    
    // 4. Draw Cards
    for (const card of cards) {
        drawCard(card);
    }
}

function drawOverlay(title, subtitle, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    
    ctx.fillStyle = color;
    ctx.font = 'bold 48px Fredoka One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, gameCanvas.width / 2, gameCanvas.height / 2 - 20);
    
    ctx.font = '24px Nunito, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtitle, gameCanvas.width / 2, gameCanvas.height / 2 + 30);
    
    if (gameState === 'gameover') {
        ctx.fillStyle = '#4D96FF';
        ctx.font = 'bold 20px Nunito, sans-serif';
        ctx.fillText('Click to Try Again', gameCanvas.width / 2, gameCanvas.height / 2 + 80);
    }
}

function drawCard(card) {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.roundRect(card.x + 4, card.y + 4, cardWidth, cardHeight, 10);
    ctx.fill();
    
    if (card.matched) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#6BCB77';
        ctx.strokeStyle = '#27ae60';
    } else if (card.flipped) {
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#27ae60';
    } else {
        ctx.globalAlpha = 1.0;
        const cardGradient = ctx.createLinearGradient(card.x, card.y, card.x + cardWidth, card.y + cardHeight);
        cardGradient.addColorStop(0, '#27ae60');
        cardGradient.addColorStop(1, '#f39c12');
        ctx.fillStyle = cardGradient;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    }
    
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, cardWidth, cardHeight, 10);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1.0;
    
    // Content
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    if (card.flipped || card.matched) {
        ctx.font = `${cardWidth * 0.6}px serif`;
        ctx.fillStyle = '#000'; 
        ctx.fillText(card.emoji, card.x + cardWidth / 2, card.y + cardHeight / 2);
    } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.font = `${cardWidth * 0.4}px serif`;
        ctx.fillText('🚜', card.x + cardWidth / 2, card.y + cardHeight / 2);
    }
}

function endGame() {
    gameState = 'ended';
    clearInterval(timerInterval);
    
    submitScore(score, {
        levels_completed: level,
        total_pairs: totalPairs
    }).then(result => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px Fredoka One, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎉 MASTER FARMER!', gameCanvas.width / 2, gameCanvas.height / 2 - 80);
        
        ctx.font = 'bold 36px Nunito, sans-serif';
        ctx.fillStyle = '#FFD93D';
        ctx.fillText(`Final Score: ${score}`, gameCanvas.width / 2, gameCanvas.height / 2 - 20);
        
        ctx.font = '20px Nunito, sans-serif';
        ctx.fillStyle = '#a0a0a0';
        ctx.fillText(`You cleared all 4 levels!`, gameCanvas.width / 2, gameCanvas.height / 2 + 20);
        
        if (result.success && result.data.points_earned > 0) {
            ctx.fillStyle = '#6BCB77';
            ctx.font = '24px Nunito, sans-serif';
            ctx.fillText(`+${result.data.points_earned} Points Earned!`, gameCanvas.width / 2, gameCanvas.height / 2 + 60);
        }
        
        ctx.fillStyle = '#4D96FF';
        ctx.font = 'bold 24px Nunito, sans-serif';
        ctx.fillText('Click to Play Again', gameCanvas.width / 2, gameCanvas.height / 2 + 110);
    });
}

function restartGame() {
    location.reload();
}

window.restartGame = restartGame;