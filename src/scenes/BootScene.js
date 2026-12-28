import { COLORS } from '../../../../shared/config/gameConfig.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class BootScene extends Phaser.Scene {
    constructor() { super({ key: 'BootScene' }); }
    preload() {
        // No external assets needed - everything drawn with graphics
    }
    create() {
        this.registry.set('volume', 1.0);
        this.registry.set('score', 0);
        this.registry.set('highScore', 0);
        this.scene.start('MenuScene');
    }
}