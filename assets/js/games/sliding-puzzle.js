/**
 * NIR Agri-Puzzle Game (With Timer & Reference Photo)
 * Slide the tiles to reveal the agricultural picture!
 * Features:
 * - Reference Thumbnail (Little Photo)
 * - Digital Timer
 * - Faded Background Hint
 */

let gameCanvas, ctx;
let gameState = 'ready'; // ready, loading, playing, solved, ended
let score = 0;
let moves = 0;
let gameConfig;
let startTime;
let currentLevelIndex = 0;
let loadedImage = null; 
let useFallback = false; 
let timerInterval;
let elapsedTime = 0;

// Puzzle Levels
const puzzleLevels = [
    {
        id: 'farmers',
        imageSrc: '../assets/images/games/farmers.jpg', 
        fallbackEmoji: '👨‍🌾',
        fallbackColor1: '#d35400', 
        fallbackColor2: '#e67e22', 
        title: 'Hardworking Farmers',
        description: 'You revealed the Local Farmers! They are the backbone of the Negros Island Region. Their hard work ensures food security for the entire community.'
    },
    {
        id: 'rice_field',
        imageSrc: '../assets/images/games/Rice field.jpg',
        fallbackEmoji: '🌾',
        fallbackColor1: '#2ecc71', 
        fallbackColor2: '#27ae60', 
        title: 'Rice Fields of Negros',
        description: 'Puzzle Solved! These sprawling green fields (likely from Bago City, the "Rice Granary of Negros Occidental") produce the essential grain that feeds the region.'
    }
];

// Puzzle setup
const gridSize = 4; // 4x4 grid (15 puzzle)
let tiles = [];
let emptyPos = { row: 3, col: 3 };

// Tile dimensions
let tileSize = 80;
let tileGap = 2; 

function initGame(container, config) {
    gameConfig = config;
    container.innerHTML = '';

    gameCanvas = document.createElement('canvas');
    gameCanvas.id = 'sliding-puzzle-canvas';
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
    
    // Calculate tile size
    const availableSize = Math.min(gameCanvas.width - 40, gameCanvas.height - 160); // Adjusted for header space
    tileSize = Math.floor((availableSize - tileGap * (gridSize - 1)) / gridSize);
    
    if (gameState !== 'ready') {
        render();
    }
}

function setupInputHandlers() {
    gameCanvas.addEventListener('click', (e) => {
        if (gameState === 'ready') { startGame(); return; }
        if (gameState === 'solved') { nextLevel(); return; }
        if (gameState === 'ended') { restartGame(); return; }
        if (gameState === 'playing') { handleClick(e); }
    });
    
    document.addEventListener('keydown', (e) => {
        if (gameState === 'ready' && e.key === ' ') { startGame(); return; }
        if (gameState === 'solved' && e.key === 'Enter') { nextLevel(); return; }
        if (gameState === 'playing') {
            let moved = false;
            switch (e.key) {
                case 'ArrowUp': moved = moveTile(emptyPos.row + 1, emptyPos.col); break;
                case 'ArrowDown': moved = moveTile(emptyPos.row - 1, emptyPos.col); break;
                case 'ArrowLeft': moved = moveTile(emptyPos.row, emptyPos.col + 1); break;
                case 'ArrowRight': moved = moveTile(emptyPos.row, emptyPos.col - 1); break;
            }
            if (moved) e.preventDefault();
        }
    });
}

function handleClick(e) {
    const rect = gameCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const puzzleSize = gridSize * tileSize + (gridSize - 1) * tileGap;
    const startX = (gameCanvas.width - puzzleSize) / 2;
    const startY = (gameCanvas.height - puzzleSize) / 2 + 50; // Shifted down for header
    
    const col = Math.floor((x - startX) / (tileSize + tileGap));
    const row = Math.floor((y - startY) / (tileSize + tileGap));
    
    if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
        moveTile(row, col);
    }
}

function moveTile(row, col) {
    const rowDiff = Math.abs(row - emptyPos.row);
    const colDiff = Math.abs(col - emptyPos.col);
    
    if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
        const tileIndex = tiles.findIndex(t => t.row === row && t.col === col);
        
        if (tileIndex !== -1) {
            tiles[tileIndex].row = emptyPos.row;
            tiles[tileIndex].col = emptyPos.col;
            emptyPos = { row, col };
            moves++;
            render();
            
            if (isSolved()) {
                handleLevelComplete();
            }
            return true;
        }
    }
    return false;
}

function showStartScreen() {
    gameState = 'ready';
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px Fredoka One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🧩 Farm Puzzle!', gameCanvas.width / 2, gameCanvas.height / 2 - 80);
    
    ctx.font = '24px Nunito, sans-serif';
    ctx.fillStyle = '#a0a0a0';
    ctx.fillText('Slide the tiles to reveal the picture.', gameCanvas.width / 2, gameCanvas.height / 2 - 20);
    
    ctx.fillStyle = '#4D96FF';
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.fillText('Click or Press SPACE to Start', gameCanvas.width / 2, gameCanvas.height / 2 + 80);
}

function startGame() {
    currentLevelIndex = 0;
    loadLevel(currentLevelIndex);
}

function loadLevel(index) {
    gameState = 'loading'; 
    moves = 0;
    elapsedTime = 0;
    startTime = Date.now();
    useFallback = false;
    
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (gameState === 'playing') {
            elapsedTime = Math.floor((Date.now() - startTime) / 1000);
            render(); // Re-render to update timer
        }
    }, 1000);
    
    const levelData = puzzleLevels[index];
    render(); 

    loadedImage = new Image();
    
    const loadTimeout = setTimeout(() => {
        if (gameState === 'loading') {
            useFallback = true;
            loadedImage = null;
            startLevelLogic();
        }
    }, 1500);

    loadedImage.onload = () => {
        clearTimeout(loadTimeout);
        if (loadedImage.width === 0) { useFallback = true; loadedImage = null; }
        startLevelLogic();
    };
    
    loadedImage.onerror = () => {
        clearTimeout(loadTimeout);
        useFallback = true;
        loadedImage = null;
        startLevelLogic();
    };

    loadedImage.src = levelData.imageSrc;
}

function startLevelLogic() {
    initializePuzzle();
    shufflePuzzle();
    gameState = 'playing';
    render();
}

function initializePuzzle() {
    tiles = [];
    for (let i = 0; i < gridSize * gridSize - 1; i++) {
        tiles.push({ value: i, row: Math.floor(i / gridSize), col: i % gridSize });
    }
    emptyPos = { row: gridSize - 1, col: gridSize - 1 };
}

function shufflePuzzle() {
    const moveCount = 100;
    for (let i = 0; i < moveCount; i++) {
        const possibleMoves = [];
        if (emptyPos.row > 0) possibleMoves.push({ row: emptyPos.row - 1, col: emptyPos.col });
        if (emptyPos.row < gridSize - 1) possibleMoves.push({ row: emptyPos.row + 1, col: emptyPos.col });
        if (emptyPos.col > 0) possibleMoves.push({ row: emptyPos.row, col: emptyPos.col - 1 });
        if (emptyPos.col < gridSize - 1) possibleMoves.push({ row: emptyPos.row, col: emptyPos.col + 1 });
        
        if (possibleMoves.length > 0) {
            const move = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
            const tileIndex = tiles.findIndex(t => t.row === move.row && t.col === move.col);
            
            if (tileIndex !== -1) {
                tiles[tileIndex].row = emptyPos.row;
                tiles[tileIndex].col = emptyPos.col;
                emptyPos = move;
            }
        }
    }
}

function isSolved() {
    for (const tile of tiles) {
        const expectedRow = Math.floor(tile.value / gridSize);
        const expectedCol = tile.value % gridSize;
        if (tile.row !== expectedRow || tile.col !== expectedCol) return false;
    }
    return emptyPos.row === gridSize - 1 && emptyPos.col === gridSize - 1;
}

function handleLevelComplete() {
    gameState = 'solved';
    clearInterval(timerInterval);
    const levelScore = Math.max(100, 1000 - (moves * 5) - (elapsedTime * 2));
    score += levelScore;
    const scoreEl = document.getElementById('current-score');
    if(scoreEl) scoreEl.textContent = score;
    render(); 
}

function nextLevel() {
    currentLevelIndex++;
    if (currentLevelIndex < puzzleLevels.length) {
        loadLevel(currentLevelIndex);
    } else {
        endGame();
    }
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = context.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            context.fillText(line, x, y);
            line = words[n] + ' ';
            y += lineHeight;
        } else {
            line = testLine;
        }
    }
    context.fillText(line, x, y);
}

function render() {
    // 1. Draw Background
    const gradient = ctx.createLinearGradient(0, 0, 0, gameCanvas.height);
    gradient.addColorStop(0, '#2e4a19'); 
    gradient.addColorStop(1, '#1e2b14');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    
    if (gameState === 'loading') {
        ctx.fillStyle = '#ffffff';
        ctx.font = '24px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Loading Level...', gameCanvas.width / 2, gameCanvas.height / 2);
        return;
    }

    const currentLevelData = puzzleLevels[currentLevelIndex];
    
    // --- TOP HEADER AREA ---
    
    // 2. Reference Thumbnail (Little Photo) - Top Left
    if (!useFallback && loadedImage) {
        const thumbSize = 80;
        const thumbX = 20;
        const thumbY = 20;
        
        // Draw white border
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(thumbX - 2, thumbY - 2, thumbSize + 4, thumbSize + 4);
        
        // Draw image
        ctx.drawImage(loadedImage, thumbX, thumbY, thumbSize, thumbSize);
        
        // Label
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Target', thumbX + thumbSize/2, thumbY + thumbSize + 15);
    }

    // 3. Stats & Timer - Top Right
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;
    const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    ctx.textAlign = 'right';
    
    // Timer Box
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.roundRect(gameCanvas.width - 120, 20, 100, 40, 10);
    ctx.fill();
    
    ctx.fillStyle = '#FFD93D'; // Timer Color
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`⏱ ${timeString}`, gameCanvas.width - 35, 48);
    
    // Moves Count
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Nunito, sans-serif';
    ctx.fillText(`Moves: ${moves}`, gameCanvas.width - 25, 85);

    // Title Center
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.fillText(currentLevelData.title, gameCanvas.width / 2, 50);

    // 4. Draw Puzzle Grid
    const puzzleSize = gridSize * tileSize + (gridSize - 1) * tileGap;
    const startX = (gameCanvas.width - puzzleSize) / 2;
    const startY = (gameCanvas.height - puzzleSize) / 2 + 30;

    // Faded Background Hint (The "Base")
    // This draws the full image faintly behind the tiles so user knows where pieces go
    if (!useFallback && loadedImage) {
        ctx.globalAlpha = 0.2; // Very faint
        ctx.drawImage(loadedImage, startX, startY, puzzleSize, puzzleSize);
        ctx.globalAlpha = 1.0; // Reset opacity
    } else {
        // Dark background if no image
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(startX - 5, startY - 5, puzzleSize + 10, puzzleSize + 10);
    }

    if (gameState === 'solved') {
        // Draw Full Image
        if (!useFallback && loadedImage) {
            ctx.drawImage(loadedImage, startX, startY, puzzleSize, puzzleSize);
        } else {
            const grad = ctx.createLinearGradient(startX, startY, startX + puzzleSize, startY + puzzleSize);
            grad.addColorStop(0, currentLevelData.fallbackColor1);
            grad.addColorStop(1, currentLevelData.fallbackColor2);
            ctx.fillStyle = grad;
            ctx.fillRect(startX, startY, puzzleSize, puzzleSize);
            ctx.fillStyle = '#ffffff';
            ctx.font = '100px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(currentLevelData.fallbackEmoji, startX + puzzleSize/2, startY + puzzleSize/2);
        }
    } else {
        // Draw Tiles
        for (const tile of tiles) {
            drawTile(tile, startX, startY, puzzleSize, currentLevelData);
        }
    }

    // 5. Overlay for Solved State
    if (gameState === 'solved') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

        ctx.fillStyle = '#6BCB77';
        ctx.font = 'bold 40px Fredoka One, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PUZZLE SOLVED!', gameCanvas.width / 2, gameCanvas.height / 2 - 100);

        ctx.fillStyle = '#FFD93D';
        ctx.font = 'bold 28px Nunito, sans-serif';
        ctx.fillText(currentLevelData.title, gameCanvas.width / 2, gameCanvas.height / 2 - 40);

        ctx.fillStyle = '#ffffff';
        ctx.font = '20px Nunito, sans-serif';
        wrapText(ctx, currentLevelData.description, gameCanvas.width / 2, gameCanvas.height / 2 + 20, gameCanvas.width - 60, 30);

        ctx.fillStyle = '#4D96FF';
        ctx.font = 'bold 24px Nunito, sans-serif';
        ctx.fillText('Press ENTER for Next Level', gameCanvas.width / 2, gameCanvas.height - 50);
    }
}

function drawTile(tile, startX, startY, totalSize, levelData) {
    const x = startX + tile.col * (tileSize + tileGap);
    const y = startY + tile.row * (tileSize + tileGap);
    
    if (!useFallback && loadedImage) {
        // IMAGE MODE
        const sourceRow = Math.floor(tile.value / gridSize);
        const sourceCol = tile.value % gridSize;
        const imgSourceW = loadedImage.width / gridSize;
        const imgSourceH = loadedImage.height / gridSize;

        ctx.drawImage(loadedImage, sourceCol * imgSourceW, sourceRow * imgSourceH, imgSourceW, imgSourceH, x, y, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
    } else {
        // FALLBACK MODE
        const expectedRow = Math.floor(tile.value / gridSize);
        const expectedCol = tile.value % gridSize;
        const isCorrect = tile.row === expectedRow && tile.col === expectedCol;
        
        const gradient = ctx.createLinearGradient(x, y, x + tileSize, y + tileSize);
        if (isCorrect) {
            gradient.addColorStop(0, '#6BCB77'); 
            gradient.addColorStop(1, '#4CAF50');
        } else {
            gradient.addColorStop(0, levelData.fallbackColor1);
            gradient.addColorStop(1, levelData.fallbackColor2);
        }
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, tileSize, tileSize, 5);
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = `bold ${tileSize * 0.4}px Fredoka One, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((tile.value + 1).toString(), x + tileSize / 2, y + tileSize / 2);
    }
}

function endGame() {
    gameState = 'ended';
    clearInterval(timerInterval);
    submitScore(score, { levels_completed: currentLevelIndex, total_moves: moves }).then(result => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px Fredoka One, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 COMPLETED!', gameCanvas.width / 2, gameCanvas.height / 2 - 80);
        
        ctx.font = 'bold 36px Nunito, sans-serif';
        ctx.fillStyle = '#FFD93D';
        ctx.fillText(`Final Score: ${score}`, gameCanvas.width / 2, gameCanvas.height / 2 - 20);
        
        if (result.success && result.data.points_earned > 0) {
            ctx.fillStyle = '#6BCB77';
            ctx.font = '24px Nunito, sans-serif';
            ctx.fillText(`+${result.data.points_earned} Points Earned!`, gameCanvas.width / 2, gameCanvas.height / 2 + 40);
        }
        
        ctx.fillStyle = '#4D96FF';
        ctx.font = 'bold 24px Nunito, sans-serif';
        ctx.fillText('Click to Play Again', gameCanvas.width / 2, gameCanvas.height / 2 + 100);
    });
}

function restartGame() {
    location.reload();
}

window.restartGame = restartGame;