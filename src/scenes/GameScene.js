import { COLORS, NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
// Block shapes - each is an array of [x, y] offsets
const BLOCK_SHAPES = [
    [[0, 0]], // 1x1
    [[0, 0], [1, 0]], // 1x2 horizontal
    [[0, 0], [0, 1]], // 2x1 vertical
    [[0, 0], [1, 0], [2, 0], [3, 0]], // 1x4 horizontal
    [[0, 0], [0, 1], [0, 2], [0, 3]], // 4x1 vertical
    [[0, 0], [1, 0], [2, 0]], // 1x3 horizontal
    [[0, 0], [0, 1], [0, 2]], // 3x1 vertical
    [[0, 0], [1, 0], [0, 1]], // L shape
    [[0, 0], [1, 0], [1, 1]], // reverse L
    [[0, 0], [0, 1], [1, 1]], // reverse L 2
    [[0, 0], [1, 0], [1, 1], [2, 1]], // zigzag
    [[0, 1], [1, 1], [1, 0], [2, 0]], // zigzag 2
    [[0, 0], [1, 0], [2, 0], [1, 1]], // T shape
    [[1, 0], [0, 1], [1, 1], [2, 1]], // T inverted
    [[0, 0], [1, 0], [0, 1], [1, 1]], // 2x2 square
];

const GRID_SIZE = 8;
const CELL_SIZE = 60;

export class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'GameScene' }); }

    init() {
        this.grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(0));
        this.score = 0;
        this.blocks = []; // current set of 3 blocks
        this.draggedBlock = null;
        this.dragOffset = { x: 0, y: 0 };
        this.availableCells = [];
        this.paused = false;
    }

    create() {
        this.soundManager = new SoundManager(this);

        // Background
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, COLORS.BACKGROUND).setOrigin(0);

        // Score UI
        this.scoreText = this.add.text(20, 20, 'Score: 0', {
            fontSize: '24px', fill: NEON_COLORS.NEON_GREEN, fontFamily: 'Arial Black, sans-serif'
        });

        // New Game button
        const newBtn = Utils.createButton(this, this.cameras.main.width - 120, 20, 'New Game', () => {
            this.soundManager.playMenuSound();
            this.restartGame();
        }, { backgroundColor: NEON_COLORS.NEON_PURPLE, fontSize: '18px' });

        // Grid container centered
        const gridWidth = GRID_SIZE * CELL_SIZE;
        const gridHeight = GRID_SIZE * CELL_SIZE;
        const gridX = (this.cameras.main.width - gridWidth) / 2;
        const gridY = 120;

        // Draw grid
        this.gridGraphics = this.add.graphics();
        this.drawGrid();

        // Cell highlights for valid placements
        this.highlightGraphics = this.add.graphics();

        // Create blocks (3 blocks shown below grid)
        this.createBlocks(gridX, gridY + gridHeight + 60);

        // Input handling
        this.input.on('pointerdown', this.onPointerDown, this);
        this.input.on('pointermove', this.onPointerMove, this);
        this.input.on('pointerup', this.onPointerUp, this);

        // Pause menu (ESC)
        this.input.keyboard.on('keydown-ESC', this.togglePause, this);

        // Game over check
        this.checkGameOver();
    }

    drawGrid() {
        this.gridGraphics.clear();
        this.gridGraphics.lineStyle(2, NEON_COLORS.NEON_CYAN, 0.5);
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                const x = c * CELL_SIZE;
                const y = r * CELL_SIZE;
                this.gridGraphics.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
                if (this.grid[r][c] === 1) {
                    this.gridGraphics.fillStyle(NEON_COLORS.NEON_GREEN, 0.8);
                    this.gridGraphics.fillRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
                }
            }
        }
    }

    createBlocks(startX, startY) {
        // Remove old blocks
        this.blocks.forEach(b => b.graphics.destroy());
        this.blocks = [];

        const colors = [NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_YELLOW, NEON_COLORS.NEON_ORANGE, NEON_COLORS.NEON_PURPLE];

        for (let i = 0; i < 3; i++) {
            const shape = BLOCK_SHAPES[Phaser.Math.Between(0, BLOCK_SHAPES.length - 1)];
            const color = colors[Phaser.Math.Between(0, colors.length - 1)];
            const block = {
                shape,
                color,
                placed: false,
                x: startX + i * (CELL_SIZE * 5 + 20),
                y: startY,
                graphics: null
            };
            block.graphics = this.add.graphics();
            this.drawBlock(block);
            block.graphics.setInteractive({ draggable: true });
            block.graphics.on('drag', (pointer, dragX, dragY) => {
                block.x = dragX;
                block.y = dragY;
                this.drawBlock(block);
                this.updateHighlights(block);
            });
            this.blocks.push(block);
        }
    }

    drawBlock(block) {
        const g = block.graphics;
        g.clear();
        g.fillStyle(block.color, 1);
        g.lineStyle(2, 0xffffff, 0.5);
        for (const [bx, by] of block.shape) {
            g.fillRect(bx * CELL_SIZE + 2, by * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            g.strokeRect(bx * CELL_SIZE + 2, by * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        }
    }

    updateHighlights(block) {
        this.highlightGraphics.clear();
        if (block.placed) return;

        const gridX = (this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2;
        const gridY = 120;

        // Find grid cell under block center
        const cx = block.x + (block.shape.reduce((m, [bx]) => m + bx, 0) / block.shape.length) * CELL_SIZE + CELL_SIZE / 2;
        const cy = block.y + (block.shape.reduce((m, [, by]) => m + by, 0) / block.shape.length) * CELL_SIZE + CELL_SIZE / 2;

        const gx = Math.floor((cx - gridX) / CELL_SIZE);
        const gy = Math.floor((cy - gridY) / CELL_SIZE);

        // Check if valid placement
        let valid = true;
        for (const [bx, by] of block.shape) {
            const rx = gx + bx - Math.floor(block.shape.reduce((m, [x]) => m + x, 0) / block.shape.length);
            const ry = gy + by - Math.floor(block.shape.reduce((m, [, y]) => m + y, 0) / block.shape.length);
            if (rx < 0 || rx >= GRID_SIZE || ry < 0 || ry >= GRID_SIZE || this.grid[ry][rx] === 1) {
                valid = false;
                break;
            }
        }

        this.highlightGraphics.fillStyle(valid ? 0x00ff00 : 0xff0000, 0.3);
        for (const [bx, by] of block.shape) {
            const rx = gx + bx - Math.floor(block.shape.reduce((m, [x]) => m + x, 0) / block.shape.length);
            const ry = gy + by - Math.floor(block.shape.reduce((m, [, y]) => m + y, 0) / block.shape.length);
            if (rx >= 0 && rx < GRID_SIZE && ry >= 0 && ry < GRID_SIZE) {
                const hx = gridX + rx * CELL_SIZE;
                const hy = gridY + ry * CELL_SIZE;
                this.highlightGraphics.fillRect(hx + 2, hy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            }
        }
    }

    onPointerDown(pointer) {
        if (this.paused) return;
        // Check if clicking a block
        for (const block of this.blocks) {
            if (block.placed) continue;
            const g = block.graphics;
            if (g.getBounds().contains(pointer.x, pointer.y)) {
                this.draggedBlock = block;
                this.dragOffset.x = pointer.x - block.x;
                this.dragOffset.y = pointer.y - block.y;
                break;
            }
        }
    }

    onPointerMove(pointer) {
        if (this.paused) return;
        if (!this.draggedBlock) return;
        this.draggedBlock.x = pointer.x - this.dragOffset.x;
        this.draggedBlock.y = pointer.y - this.dragOffset.y;
        this.drawBlock(this.draggedBlock);
        this.updateHighlights(this.draggedBlock);
    }

    onPointerUp() {
        if (this.paused) return;
        if (!this.draggedBlock) return;
        const block = this.draggedBlock;
        this.draggedBlock = null;

        const gridX = (this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2;
        const gridY = 120;

        // Find grid cell under block center
        const cx = block.x + CELL_SIZE / 2;
        const cy = block.y + CELL_SIZE / 2;
        const gx = Math.floor((cx - gridX) / CELL_SIZE);
        const gy = Math.floor((cy - gridY) / CELL_SIZE);

        // Check valid placement
        let valid = true;
        const cells = [];
        const shapeCenterX = Math.floor(block.shape.reduce((m, [x]) => m + x, 0) / block.shape.length);
        const shapeCenterY = Math.floor(block.shape.reduce((m, [, y]) => m + y, 0) / block.shape.length);

        for (const [bx, by] of block.shape) {
            const rx = gx + bx - shapeCenterX;
            const ry = gy + by - shapeCenterY;
            if (rx < 0 || rx >= GRID_SIZE || ry < 0 || ry >= GRID_SIZE || this.grid[ry][rx] === 1) {
                valid = false;
                break;
            }
            cells.push({ rx, ry });
        }

        if (valid) {
            // Place block
            for (const { rx, ry } of cells) {
                this.grid[ry][rx] = 1;
            }
            block.placed = true;
            block.graphics.clear();
            this.soundManager.playCollectSound();
            this.drawGrid();
            this.checkClears();
            this.checkGameOver();
        } else {
            // Snap back to original position
            block.x = this.blocks.indexOf(block) * (CELL_SIZE * 5 + 20) + ((this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2 - 200);
            block.y = 120 + GRID_SIZE * CELL_SIZE + 60;
            this.drawBlock(block);
        }
        this.highlightGraphics.clear();
    }

    checkClears() {
        let rowsCleared = 0;
        let colsCleared = 0;

        // Check rows
        for (let r = 0; r < GRID_SIZE; r++) {
            if (this.grid[r].every(cell => cell === 1)) {
                this.particleFlash(r, 'row');
                for (let c = 0; c < GRID_SIZE; c++) this.grid[r][c] = 0;
                rowsCleared++;
            }
        }

        // Check columns
        for (let c = 0; c < GRID_SIZE; c++) {
            let full = true;
            for (let r = 0; r < GRID_SIZE; r++) {
                if (this.grid[r][c] === 0) { full = false; break; }
            }
            if (full) {
                this.particleFlash(c, 'col');
                for (let r = 0; r < GRID_SIZE; r++) this.grid[r][c] = 0;
                colsCleared++;
            }
        }

        if (rowsCleared > 0 || colsCleared > 0) {
            this.cameras.main.shake(100, 0.01);
            const cleared = rowsCleared + colsCleared;
            this.score += cleared * 100 + (cleared - 1) * 50;
            this.scoreText.setText(`Score: ${this.score}`);
            this.soundManager.playScoreSound();
            this.drawGrid();

            // Check if all blocks placed - spawn new set
            if (this.blocks.every(b => b.placed)) {
                this.time.addEvent({
                    delay: 300,
                    callback: () => this.createBlocks(
                        (this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2 - 200,
                        120 + GRID_SIZE * CELL_SIZE + 60
                    )
                });
            }
        }
    }

    particleFlash(index, type) {
        const particles = [];
        for (let i = 0; i < 10; i++) {
            const x = type === 'row' 
                ? (this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2 + index * CELL_SIZE + CELL_SIZE / 2
                : (this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2 + index * CELL_SIZE + CELL_SIZE / 2;
            const y = type === 'row' 
                ? index * CELL_SIZE + 120
                : (this.cameras.main.height / 2) - (GRID_SIZE * CELL_SIZE) / 2;
            const p = this.add.circle(x, y, 5, NEON_COLORS.NEON_PINK, 0.8);
            this.tweens.add({
                targets: p,
                scale: 10,
                alpha: 0,
                duration: 300,
                onComplete: () => p.destroy()
            });
            particles.push(p);
        }
    }

    checkGameOver() {
        // Check if any block can be placed anywhere
        for (const block of this.blocks) {
            if (block.placed) continue;
            const shapeCenterX = Math.floor(block.shape.reduce((m, [x]) => m + x, 0) / block.shape.length);
            const shapeCenterY = Math.floor(block.shape.reduce((m, [, y]) => m + y, 0) / block.shape.length);
            for (let r = 0; r < GRID_SIZE; r++) {
                for (let c = 0; c < GRID_SIZE; c++) {
                    let valid = true;
                    for (const [bx, by] of block.shape) {
                        const rx = c + bx - shapeCenterX;
                        const ry = r + by - shapeCenterY;
                        if (rx < 0 || rx >= GRID_SIZE || ry < 0 || ry >= GRID_SIZE || this.grid[ry][rx] === 1) {
                            valid = false;
                            break;
                        }
                    }
                    if (valid) return; // Can still place
                }
            }
        }

        // Game over
        this.cameras.main.shake(300, 0.03);
        this.createLineClearAnimation();
        const highScore = this.registry.get('highScore') || 0;
        if (this.score > highScore) this.registry.set('highScore', this.score);
        this.time.addEvent({
            delay: 500,
            callback: () => {
                this.soundManager.playGameOverSound();
                this.scene.start('GameOverScene', { score: this.score });
            }
        });
    }

    createLineClearAnimation() {
        this.tweens.add({
            targets: this.scoreText,
            scale: 1.5,
            duration: 200,
            yoyo: true,
            repeat: 2
        });
        this.tweens.add({
            targets: { alpha: [1, 0, 1] },
            alpha: 1,
            duration: 300,
            repeat: 1
        });
    }

    restartGame() {
        this.grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(0));
        this.score = 0;
        this.scoreText.setText('Score: 0');
        this.drawGrid();
        this.createBlocks(
            (this.cameras.main.width - GRID_SIZE * CELL_SIZE) / 2 - 200,
            120 + GRID_SIZE * CELL_SIZE + 60
        );
    }

    togglePause() {
        if (this.gameOver) return;
        this.paused = !this.paused;

        if (this.paused) {
            this.pauseText = this.add.text(
                this.cameras.main.centerX,
                this.cameras.main.centerY,
                'PAUSED\nPress ESC to resume',
                { fontSize: '28px', fill: NEON_COLORS.NEON_YELLOW, fontFamily: 'Arial Black, sans-serif', align: 'center', stroke: '#000000', strokeThickness: 3 }
            ).setOrigin(0.5).setDepth(101);
            this.pauseOverlay = this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x000000, 0.5).setOrigin(0).setDepth(100);
        } else {
            if (this.pauseText) this.pauseText.destroy();
            if (this.pauseOverlay) this.pauseOverlay.destroy();
        }
    }
}
