import { COLORS, NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class MenuScene extends Phaser.Scene {
    constructor() { super({ key: 'MenuScene' }); }
    create() {
        this.soundManager = new SoundManager(this);
        const bg = this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, COLORS.BACKGROUND).setOrigin(0);

        // Title
        const title = this.add.text(this.cameras.main.centerX, 120, 'BLOCK PUZZLE', {
            fontSize: '64px', fill: NEON_COLORS.NEON_GREEN, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(0.5);

        // Start button
        const startBtn = Utils.createButton(this, this.cameras.main.centerX, 280, 'Start Game', () => {
            this.soundManager.playMenuSound();
            this.scene.start('GameScene');
        }, { backgroundColor: NEON_COLORS.NEON_GREEN, fontSize: '28px', fill: '#000000' });
        startBtn.setOrigin(0.5);

        // Settings button
        const settingsBtn = Utils.createButton(this, this.cameras.main.centerX, 360, 'Settings', () => {
            this.soundManager.playMenuSound();
            this.scene.start('SettingsScene');
        }, { backgroundColor: NEON_COLORS.NEON_PURPLE, fontSize: '24px', fill: '#ffffff' });
        settingsBtn.setOrigin(0.5);

        // High score - load from localStorage
        const highScore = Utils.getHighScore('block-puzzle');
        this.registry.set('highScore', highScore);
        this.add.text(this.cameras.main.centerX, 440, `Best: ${Utils.formatScore(highScore)}`, {
            fontSize: '24px', fill: NEON_COLORS.NEON_YELLOW, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(0.5);
    }
}
