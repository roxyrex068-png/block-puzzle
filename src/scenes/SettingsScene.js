import { NEON_COLORS } from '../../../../shared/config/gameConfig.js';
import { Utils } from '../../../../shared/utils/Utils.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class SettingsScene extends Phaser.Scene {
    constructor() { super({ key: 'SettingsScene' }); }
    create() {
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x1a1a2e).setOrigin(0);

        const backBtn = Utils.createButton(this, 50, 50, '← Back', () => {
            this.scene.start('MenuScene');
        }, { backgroundColor: 0x39ff14, fontSize: '20px', fill: '#000000' });

        this.add.text(this.cameras.main.centerX, 150, 'Settings', {
            fontSize: '40px', fill: 0x39ff14, fontFamily: 'Arial Black, sans-serif'
        }).setOrigin(0.5);

        const volumeLabel = this.add.text(this.cameras.main.centerX, 240, 'Sound Volume', {
            fontSize: '24px', fill: '#ffffff', fontFamily: 'Arial, sans-serif'
        }).setOrigin(0.5);

        const volumeSlider = this.add.rectangle(this.cameras.main.centerX, 300, 300, 20, 0x444444).setOrigin(0.5);
        const volumeFill = this.add.rectangle(this.cameras.main.centerX - 150, 300, 300, 20, 0x39ff14).setOrigin(0, 0.5);

        const volText = this.add.text(this.cameras.main.centerX, 340, '100%', {
            fontSize: '20px', fill: '#ffffff', fontFamily: 'Arial, sans-serif'
        }).setOrigin(0.5);

        volumeSlider.setInteractive();
        this.input.on('pointerdown', (pointer) => {
            if (volumeSlider.getBounds().contains(pointer.x, pointer.y)) {
                const pct = Phaser.Math.Clamp((pointer.x - (this.cameras.main.centerX - 150)) / 300, 0, 1);
                volumeFill.width = pct * 300;
                volText.setText(`${Math.round(pct * 100)}%`);
            }
        });

        Utils.createButton(this, this.cameras.main.centerX, 420, 'Reset High Score', () => {
            this.registry.set('highScore', 0);
            this.scene.restart();
        }, { backgroundColor: 0xff0040, fontSize: '18px', fill: '#ffffff' }).setOrigin(0.5);
    }
}