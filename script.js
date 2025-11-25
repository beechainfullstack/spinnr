class TileSpinGame {
    constructor() {
        this.gridSize = 4;
        this.grid = [];
        this.score = 0;
        this.moves = 0;
        this.bestScore = localStorage.getItem('tilespinBest') || 0;
        this.isAnimating = false;
        
        this.initializeElements();
        this.attachEventListeners();
        this.newGame();
    }

    initializeElements() {
        this.gridElement = document.getElementById('grid');
        this.scoreElement = document.getElementById('score');
        this.bestElement = document.getElementById('best');
        this.movesElement = document.getElementById('moves');
        this.gameOverElement = document.getElementById('gameOver');
        this.instructionsElement = document.getElementById('instructions');
        this.finalScoreElement = document.getElementById('finalScore');
        this.finalMovesElement = document.getElementById('finalMoves');
        
        this.bestElement.textContent = this.bestScore;
    }

    attachEventListeners() {
        // Rotation buttons
        document.querySelectorAll('.rotate-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.isAnimating) return;
                
                const type = btn.dataset.type;
                const index = parseInt(btn.dataset.index);
                
                if (type === 'row') {
                    this.rotateRow(index);
                } else {
                    this.rotateColumn(index);
                }
            });
        });

        // Control buttons
        document.getElementById('newGame').addEventListener('click', () => this.newGame());
        document.getElementById('playAgain').addEventListener('click', () => this.newGame());
        document.getElementById('howToPlay').addEventListener('click', () => {
            this.instructionsElement.classList.remove('hidden');
        });
        document.getElementById('closeInstructions').addEventListener('click', () => {
            this.instructionsElement.classList.add('hidden');
        });
    }

    newGame() {
        this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(0));
        this.score = 0;
        this.moves = 0;
        this.isAnimating = false;
        
        // Add initial tiles
        this.addRandomTile();
        this.addRandomTile();
        this.addRandomTile();
        
        this.updateDisplay();
        this.gameOverElement.classList.add('hidden');
    }

    addRandomTile() {
        const emptyCells = [];
        
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                if (this.grid[row][col] === 0) {
                    emptyCells.push({ row, col });
                }
            }
        }
        
        if (emptyCells.length > 0) {
            const { row, col } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            // Spawn tiles with values 1 or 2 (80% chance of 1, 20% chance of 2)
            this.grid[row][col] = Math.random() < 0.8 ? 1 : 2;
            return true;
        }
        
        return false;
    }

    rotateRow(rowIndex) {
        // Rotate right
        const row = this.grid[rowIndex];
        const last = row.pop();
        row.unshift(last);
        
        this.afterMove();
    }

    rotateColumn(colIndex) {
        // Rotate down
        const column = [];
        for (let row = 0; row < this.gridSize; row++) {
            column.push(this.grid[row][colIndex]);
        }
        
        const last = column.pop();
        column.unshift(last);
        
        for (let row = 0; row < this.gridSize; row++) {
            this.grid[row][colIndex] = column[row];
        }
        
        this.afterMove();
    }

    afterMove() {
        this.moves++;
        this.updateDisplay();
        
        // Check for matches and merge
        this.isAnimating = true;
        
        setTimeout(() => {
            const merged = this.checkAndMerge();
            
            if (merged) {
                this.updateDisplay();
                
                setTimeout(() => {
                    this.addRandomTile();
                    this.updateDisplay();
                    this.isAnimating = false;
                    
                    if (this.isGameOver()) {
                        this.endGame();
                    }
                }, 300);
            } else {
                this.addRandomTile();
                this.updateDisplay();
                this.isAnimating = false;
                
                if (this.isGameOver()) {
                    this.endGame();
                }
            }
        }, 300);
    }

    checkAndMerge() {
        let merged = false;
        const toMerge = new Set();
        
        // Check rows
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize - 2; col++) {
                const value = this.grid[row][col];
                if (value === 0) continue;
                
                // Check for 3 in a row
                if (this.grid[row][col + 1] === value && this.grid[row][col + 2] === value) {
                    toMerge.add(`${row},${col}`);
                    toMerge.add(`${row},${col + 1}`);
                    toMerge.add(`${row},${col + 2}`);
                    
                    // Check for 4 in a row
                    if (col < this.gridSize - 3 && this.grid[row][col + 3] === value) {
                        toMerge.add(`${row},${col + 3}`);
                    }
                }
            }
        }
        
        // Check columns
        for (let col = 0; col < this.gridSize; col++) {
            for (let row = 0; row < this.gridSize - 2; row++) {
                const value = this.grid[row][col];
                if (value === 0) continue;
                
                // Check for 3 in a column
                if (this.grid[row + 1][col] === value && this.grid[row + 2][col] === value) {
                    toMerge.add(`${row},${col}`);
                    toMerge.add(`${row + 1},${col}`);
                    toMerge.add(`${row + 2},${col}`);
                    
                    // Check for 4 in a column
                    if (row < this.gridSize - 3 && this.grid[row + 3][col] === value) {
                        toMerge.add(`${row + 3},${col}`);
                    }
                }
            }
        }
        
        if (toMerge.size > 0) {
            merged = true;
            const groups = this.groupMerges(toMerge);
            
            groups.forEach(group => {
                const value = this.grid[group[0].row][group[0].col];
                const newValue = value + 1;
                const points = Math.pow(2, newValue) * group.length;
                
                this.score += points;
                
                // Set the first tile to the new value, rest to 0
                this.grid[group[0].row][group[0].col] = newValue;
                
                for (let i = 1; i < group.length; i++) {
                    this.grid[group[i].row][group[i].col] = 0;
                }
            });
            
            if (this.score > this.bestScore) {
                this.bestScore = this.score;
                localStorage.setItem('tilespinBest', this.bestScore);
            }
        }
        
        return merged;
    }

    groupMerges(mergeSet) {
        const groups = [];
        const processed = new Set();
        
        mergeSet.forEach(pos => {
            if (processed.has(pos)) return;
            
            const [row, col] = pos.split(',').map(Number);
            const value = this.grid[row][col];
            const group = [{ row, col }];
            processed.add(pos);
            
            // Check horizontally
            let checkCol = col + 1;
            while (checkCol < this.gridSize && this.grid[row][checkCol] === value) {
                const checkPos = `${row},${checkCol}`;
                if (mergeSet.has(checkPos)) {
                    group.push({ row, col: checkCol });
                    processed.add(checkPos);
                    checkCol++;
                } else {
                    break;
                }
            }
            
            // If not a horizontal group, check vertically
            if (group.length === 1) {
                let checkRow = row + 1;
                while (checkRow < this.gridSize && this.grid[checkRow][col] === value) {
                    const checkPos = `${checkRow},${col}`;
                    if (mergeSet.has(checkPos)) {
                        group.push({ row: checkRow, col });
                        processed.add(checkPos);
                        checkRow++;
                    } else {
                        break;
                    }
                }
            }
            
            if (group.length >= 3) {
                groups.push(group);
            }
        });
        
        return groups;
    }

    isGameOver() {
        // Check if board is full
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                if (this.grid[row][col] === 0) {
                    return false;
                }
            }
        }
        
        // Check if any moves are possible (simulate rotations)
        // For simplicity, if board is full and no immediate matches, game over
        return true;
    }

    endGame() {
        this.finalScoreElement.textContent = this.score;
        this.finalMovesElement.textContent = this.moves;
        this.gameOverElement.classList.remove('hidden');
    }

    updateDisplay() {
        this.scoreElement.textContent = this.score;
        this.bestElement.textContent = this.bestScore;
        this.movesElement.textContent = this.moves;
        
        this.gridElement.innerHTML = '';
        
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                const tile = document.createElement('div');
                const value = this.grid[row][col];
                
                tile.className = 'tile';
                
                if (value === 0) {
                    tile.classList.add('empty');
                } else {
                    tile.classList.add(`tile-${value}`);
                    tile.textContent = value;
                }
                
                this.gridElement.appendChild(tile);
            }
        }
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new TileSpinGame();
});
