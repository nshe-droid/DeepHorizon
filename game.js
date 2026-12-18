const config = {
    type: Phaser.AUTO,
    width: 450,
    height: 800,
    parent: 'game-container',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 }, debug: false }
    },
    scene: { preload: preload, create: create, update: update }
};

const game = new Phaser.Game(config);

let player, cursors, bullets, enemyBullets, enemies, powerUps, background, starfield, scoreText, highScoreText, healthText, muteText;
let lastFired = 0, score = 0, highScore = 0;
let currentLevel = 1;
let hasRockets = false, rocketTimer = 0;
let hasShield = false, shieldTimer = 0, shieldCircle, shieldText;
let boss, bossActive = false, bossHP = 50, bossHealthBar, bossNextShotTime = 0;
let gameStarted = false, gameWin = false, gameOver = false, isTransitioning = false;
let playerHealth = 3;
const MAX_HEALTH = 5;

function preload() {
    this.load.setPath('Assets/');
    this.load.image('background', 'background.PNG');
    this.load.image('background2', 'background nest level.PNG');
    this.load.image('player', 'Player.png');
    this.load.image('boss1', 'boss1.png');
    this.load.image('boss2', 'boss2.png');
    this.load.image('boss3', 'boss3.png');

    // Laddar in power-up-bilder
    this.load.image('shield', 'shild.png');
    this.load.image('life', 'life.png');

    for (let i = 1; i <= 10; i++) {
        this.load.image('enemy' + i, 'enemy' + i + '.png');
    }

    this.load.image('laserPlayer', 'laser from player.PNG');
    this.load.image('laserEnemy', 'laser from enemy.PNG');
    this.load.image('rockets', 'rockets from player.PNG');
    this.load.image('exp1', 'explotion1.PNG');
    this.load.image('exp2', 'explotion2.PNG');
    this.load.image('exp3', 'explotion3.PNG');

    this.load.setPath('Sound/');
    this.load.audio('explosion', 'explotion.wav');
    this.load.audio('laser', 'Laser.wav');
    this.load.audio('powerup', 'PowerUp.wav');
}

// Retro Techno Synth Engine
let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;
let musicTimeoutId = null;
let isMuted = false;

function stopRetroMusic() {
    if (musicTimeoutId !== null) {
        clearTimeout(musicTimeoutId);
        musicTimeoutId = null;
    }
    if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
    }
}

function startRetroMusic() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.connect(audioCtx.destination);

        // Skapa en återanvändbar brus-buffer för snare och hi-hat (sparar CPU & minne)
        const bufferLength = Math.floor(audioCtx.sampleRate * 0.2);
        noiseBuffer = audioCtx.createBuffer(1, bufferLength, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferLength; i++) {
            data[i] = Math.random() * 2 - 1;
        }
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    if (musicTimeoutId !== null) {
        clearTimeout(musicTimeoutId);
        musicTimeoutId = null;
    }

    masterGain.gain.setTargetAtTime(isMuted ? 0 : 0.6, audioCtx.currentTime, 0.05);

    const tempo = 132;
    const secondsPerStep = (60 / tempo) / 4;
    let step = 0;

    const progressions = [
        { root: 130.81, scale: [0, 3, 7, 10] },
        { root: 103.83, scale: [0, 4, 7, 11] },
        { root: 116.54, scale: [0, 4, 7, 10] },
        { root: 98.00,  scale: [0, 3, 7, 10] }
    ];

    function playStep() {
        if (!gameStarted || gameOver || gameWin) {
            stopRetroMusic();
            return;
        }

        const time = audioCtx.currentTime;
        const bar = Math.floor(step / 16);
        const currentProg = progressions[Math.floor(bar / 2) % 4];
        const root = currentProg.root;

        // Kick
        if (step % 4 === 0) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.frequency.setValueAtTime(150, time);
            osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.15);
            g.gain.setValueAtTime(1.2, time);
            g.gain.exponentialRampToValueAtTime(0.01, time + 0.15);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(time);
            osc.stop(time + 0.15);
        }

        // Snare (återanvänder noiseBuffer)
        if (step % 8 === 4) {
            const sn = audioCtx.createBufferSource();
            sn.buffer = noiseBuffer;
            const f = audioCtx.createBiquadFilter();
            f.type = 'bandpass';
            f.frequency.value = 1500;
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(0.4, time);
            g.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
            sn.connect(f);
            f.connect(g);
            g.connect(masterGain);
            sn.start(time, 0, 0.1);
        }

        // Hi-hat (återanvänder noiseBuffer)
        const hhGain = (step % 2 === 0) ? 0.1 : 0.2;
        const hh = audioCtx.createBufferSource();
        hh.buffer = noiseBuffer;
        const hhf = audioCtx.createBiquadFilter();
        hhf.type = 'highpass';
        hhf.frequency.value = 8000;
        const hhg = audioCtx.createGain();
        hhg.gain.setValueAtTime(hhGain, time);
        hhg.gain.exponentialRampToValueAtTime(0.01, time + 0.03);
        hh.connect(hhf);
        hhf.connect(hhg);
        hhg.connect(masterGain);
        hh.start(time, 0, 0.03);

        // Bass
        const bassPattern = [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0];
        if (bassPattern[step % 16]) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(root / 2, time);
            if (step % 8 === 0) osc.frequency.exponentialRampToValueAtTime(root / 4, time + 0.1);
            g.gain.setValueAtTime(0.3, time);
            g.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(time);
            osc.stop(time + 0.1);
        }

        // Lead synth
        const filterFreq = 1000 + Math.abs(Math.sin(step / 10)) * 3000;
        const noteIdx = [0, 2, 1, 3, 2, 4, 3, 5][step % 8];
        const freq = root * Math.pow(2, currentProg.scale[noteIdx % 4] / 12);

        if (step % 16 >= 4) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 2, time);
            filter.type = 'lowpass';
            filter.frequency.value = filterFreq;
            g.gain.setValueAtTime(0.12, time);
            g.gain.exponentialRampToValueAtTime(0.01, time + 0.15);
            osc.connect(filter);
            filter.connect(g);
            g.connect(masterGain);
            osc.start(time);
            osc.stop(time + 0.15);
        }

        step = (step + 1) % 128;
        musicTimeoutId = setTimeout(playStep, secondsPerStep * 1000);
    }

    playStep();
}

function toggleMute(scene) {
    isMuted = !isMuted;
    scene.sound.mute = isMuted;
    if (masterGain && audioCtx) {
        const targetVolume = (isMuted || !gameStarted || gameOver || gameWin) ? 0 : 0.6;
        masterGain.gain.setTargetAtTime(targetVolume, audioCtx.currentTime, 0.05);
    }
    if (muteText) {
        muteText.setText(isMuted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)');
        muteText.setFill(isMuted ? '#f55' : '#0ff');
    }
}

function spawnExplosion(scene, x, y, scale = 0.7) {
    const exp = scene.add.sprite(x, y, 'exp1');
    exp.setScale(scale);
    exp.play('explode');
    exp.once('animationcomplete', () => exp.destroy());
}

function getEnemyShotDelay(level) {
    if (level === 1) return Phaser.Math.Between(1200, 2200);
    if (level === 2) return Phaser.Math.Between(650, 1200);
    return Phaser.Math.Between(350, 700);
}

function getBossShotDelay(level) {
    if (level === 1) return Phaser.Math.Between(600, 1000);
    if (level === 2) return Phaser.Math.Between(320, 550);
    return Phaser.Math.Between(180, 300);
}

function create() {
    // Återställ spelstatus (gör att omstart med R fungerar rent utan sidladdning)
    stopRetroMusic();
    lastFired = 0;
    score = 0;
    currentLevel = 1;
    hasRockets = false;
    rocketTimer = 0;
    hasShield = false;
    shieldTimer = 0;
    boss = null;
    bossActive = false;
    bossHP = 40;
    bossNextShotTime = 0;
    gameStarted = false;
    gameWin = false;
    gameOver = false;
    isTransitioning = false;
    playerHealth = 3;
    this.enemySpawner = null;
    this.powerUpSpawner = null;
    this.sound.mute = isMuted;

    if (!this.textures.exists('stars')) {
        const starGraphics = this.make.graphics({ x: 0, y: 0, add: false });
        starGraphics.fillStyle(0xffffff, 0.8);
        for (let i = 0; i < 150; i++) {
            const size = Phaser.Math.Between(1, 3);
            starGraphics.fillRect(Phaser.Math.Between(0, 450), Phaser.Math.Between(0, 800), size, size);
        }
        starGraphics.generateTexture('stars', 450, 800);
        starGraphics.destroy();
    }

    background = this.add.tileSprite(225, 400, 450, 800, 'background');
    background.setDisplaySize(450, 800);

    starfield = this.add.tileSprite(225, 400, 450, 800, 'stars');
    starfield.setBlendMode(Phaser.BlendModes.ADD);

    this.physics.pause();

    if (!this.anims.exists('explode')) {
        this.anims.create({
            key: 'explode',
            frames: [{ key: 'exp1' }, { key: 'exp2' }, { key: 'exp3' }],
            frameRate: 12,
            hideOnComplete: true
        });
    }

    player = this.physics.add.sprite(225, 700, 'player');
    player.setScale(0.18);
    player.setCollideWorldBounds(true);
    player.body.setSize(player.width * 0.6, player.height * 0.6);
    player.isInvulnerable = false;

    shieldCircle = this.add.circle(0, 0, 40, 0x00ffff, 0.4);
    shieldCircle.setStrokeStyle(3, 0x00ffff);
    shieldCircle.setVisible(false);

    bullets = this.physics.add.group();
    enemyBullets = this.physics.add.group();
    enemies = this.physics.add.group();
    powerUps = this.physics.add.group();

    cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D');
    this.restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.muteKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M);

    this.physics.add.overlap(bullets, enemies, hitEnemy, null, this);
    this.physics.add.overlap(player, enemies, hitPlayer, null, this);
    this.physics.add.overlap(player, enemyBullets, hitPlayer, null, this);
    this.physics.add.overlap(player, powerUps, collectPowerUp, null, this);

    highScore = parseInt(localStorage.getItem('deepHorizonHighScore'), 10) || 0;

    // HUD Layout
    highScoreText = this.add.text(16, 60, 'HIGH SCORE: ' + highScore, { fontSize: '20px', fill: '#ff0', stroke: '#000', strokeThickness: 3 });
    scoreText = this.add.text(16, 100, 'SCORE: 0', { fontSize: '28px', fill: '#0f0', stroke: '#000', strokeThickness: 4 });
    this.rocketText = this.add.text(16, 130, '', { fontSize: '20px', fill: '#f00', stroke: '#000', strokeThickness: 3 });
    shieldText = this.add.text(16, 160, '', { fontSize: '20px', fill: '#0ff', stroke: '#000', strokeThickness: 3 });
    healthText = this.add.text(16, 190, 'LIVES: ' + playerHealth, { fontSize: '20px', fill: '#fff', stroke: '#000', strokeThickness: 3 });

    muteText = this.add.text(434, 16, isMuted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)', {
        fontSize: '14px',
        fill: isMuted ? '#f55' : '#0ff',
        stroke: '#000',
        strokeThickness: 3
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(10);

    muteText.on('pointerdown', (pointer, localX, localY, event) => {
        event.stopPropagation();
        toggleMute(this);
    });

    bossHealthBar = this.add.graphics();

    const clickToStart = this.add.text(225, 400, 'DEEP HORIZON\n\nCLICK OR PRESS KEY\nTO START', {
        fontSize: '32px', fill: '#0ff', align: 'center', stroke: '#000', strokeThickness: 6
    }).setOrigin(0.5).setDepth(10);

    const startGame = (event) => {
        if (gameStarted) return;
        // Låt M-tangenten växla ljud utan att tvinga igång spelet
        if (event && event.code === 'KeyM') return;

        gameStarted = true;
        clickToStart.destroy();
        lastFired = this.time.now + 200;

        if (this.sound.context && this.sound.context.state === 'suspended') {
            this.sound.context.resume();
        }
        startRetroMusic();
        this.physics.resume();

        // Starta spawners först när spelet faktiskt har startat
        this.enemySpawner = this.time.addEvent({ delay: 1200, callback: spawnEnemy, callbackScope: this, loop: true });
        this.powerUpSpawner = this.time.addEvent({ delay: 15000, callback: spawnPowerUp, callbackScope: this, loop: true });
    };

    this.input.on('pointerdown', startGame);
    this.input.keyboard.on('keydown', startGame);
}

function update(time, delta) {
    // Begränsa delta så flikbyte inte ger hopp i fysik/timers
    const dt = Math.min(delta, 50) / 1000;

    if (Phaser.Input.Keyboard.JustDown(this.muteKey)) {
        toggleMute(this);
    }

    // Låt rymdbakgrunden glida mjukt på startskärmen utan att resten av spelet kör
    if (!gameStarted) {
        starfield.tilePositionY -= 60 * dt;
        return;
    }

    if (gameWin || gameOver) {
        if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
            this.scene.restart();
        }
        return;
    }

    // Skärmfrekvensoberoende scrollning (samma hastighet på 60 Hz och 144 Hz)
    background.tilePositionY -= (1 + currentLevel * 0.5) * 60 * dt;
    starfield.tilePositionY -= (3 + currentLevel * 1.5) * 60 * dt;

    // Rörelse med normaliserad diagonal hastighet
    const speed = 400;
    let vx = 0;
    let vy = 0;

    if (cursors.left.isDown || this.keys.A.isDown) vx = -speed;
    else if (cursors.right.isDown || this.keys.D.isDown) vx = speed;
    if (cursors.up.isDown || this.keys.W.isDown) vy = -speed;
    else if (cursors.down.isDown || this.keys.S.isDown) vy = speed;

    player.setVelocity(vx, vy);
    if (vx !== 0 && vy !== 0) {
        player.body.velocity.normalize().scale(speed);
    }

    // Hantering av sköld-timer
    if (hasShield) {
        shieldTimer -= delta;
        shieldCircle.x = player.x;
        shieldCircle.y = player.y;
        shieldText.setText('SHIELD: ' + Math.ceil(Math.max(0, shieldTimer) / 1000) + 's');

        if (shieldTimer < 3000) {
            shieldCircle.alpha = (Math.floor(time / 100) % 2 === 0) ? 0.1 : 0.6;
        } else {
            shieldCircle.alpha = 0.4;
        }

        if (shieldTimer <= 0) {
            hasShield = false;
            shieldCircle.setVisible(false);
            shieldText.setText('');
        }
    }

    if ((cursors.space.isDown || this.input.activePointer.isDown) && time > lastFired) {
        fireBullet.call(this);
        lastFired = time + (hasRockets ? 120 : 180);
    }

    if (hasRockets) {
        rocketTimer -= delta;
        this.rocketText.setText('ROCKETS: ' + Math.ceil(Math.max(0, rocketTimer) / 1000) + 's');
        if (rocketTimer <= 0) {
            hasRockets = false;
            this.rocketText.setText('');
        }
    }

    if (!isTransitioning) {
        if (currentLevel === 1 && score >= 500 && !bossActive) spawnBoss.call(this);
        else if (currentLevel === 2 && score >= 1500 && !bossActive) spawnBoss.call(this);
        else if (currentLevel === 3 && score >= 3000 && !bossActive) spawnBoss.call(this);
    }

    if (bossActive && boss && boss.active) {
        if (boss.y < 150) {
            boss.y = Math.min(150, boss.y + 60 * dt);
        } else {
            if (currentLevel === 1) {
                if (boss.body.velocity.x === 0) boss.setVelocityX(100);
                if (boss.x > 380) boss.setVelocityX(-100);
                if (boss.x < 70) boss.setVelocityX(100);
            } else if (currentLevel === 2) {
                if (boss.body.velocity.x === 0) boss.setVelocityX(150);
                if (boss.x > 380) boss.setVelocityX(-150);
                if (boss.x < 70) boss.setVelocityX(150);
                boss.y = 150 + Math.sin(time * 0.005) * 30;
            } else if (currentLevel === 3) {
                if (boss.body.velocity.x === 0) boss.setVelocityX(250);
                if (boss.x > 380) boss.setVelocityX(-250);
                if (boss.x < 70) boss.setVelocityX(250);
                boss.y = 150 + Math.sin(time * 0.01) * 50;
            }

            if (time >= bossNextShotTime) {
                fireBossBullet.call(this);
                bossNextShotTime = time + getBossShotDelay(currentLevel);
            }
        }
        updateHealthBar.call(this);
    }

    enemies.children.each(enemy => {
        if (enemy.active) {
            if (currentLevel === 3 && enemy.isSine) {
                enemy.x = enemy.startX + Math.sin(time * 0.005) * 100;
            }
            if (enemy.y > 0 && time >= enemy.nextShotTime) {
                fireEnemyBullet.call(this, enemy);
                enemy.nextShotTime = time + getEnemyShotDelay(currentLevel);
            }
            if (enemy.y > 850 || enemy.x < -100 || enemy.x > 550) {
                enemy.destroy();
            }
        }
    });

    bullets.children.each(b => {
        if (b.active && (Math.abs(b.startY - b.y) > 450 || b.y < -50)) {
            b.destroy();
        }
    });

    enemyBullets.children.each(b => {
        if (b.active && (b.y > 850 || b.y < -50 || b.x < -50 || b.x > 500)) {
            b.destroy();
        }
    });

    powerUps.children.each(p => {
        if (p.active && p.y > 850) {
            p.destroy();
        }
    });
}

function fireBullet() {
    this.sound.play('laser');
    if (hasRockets) {
        this.cameras.main.shake(50, 0.002);
        const r1 = bullets.create(player.x - 20, player.y - 40, 'rockets');
        const r2 = bullets.create(player.x + 20, player.y - 40, 'rockets');
        [r1, r2].forEach(r => {
            r.setScale(0.35);
            r.body.velocity.y = -900;
            r.startY = r.y;
        });
    } else {
        const bullet = bullets.create(player.x, player.y - 40, 'laserPlayer');
        bullet.setScale(0.4);
        bullet.body.velocity.y = -800;
        bullet.startY = bullet.y;
    }
}

function fireEnemyBullet(enemy) {
    const bullet = enemyBullets.create(enemy.x, enemy.y + 40, 'laserEnemy');
    bullet.setScale(0.3);
    bullet.setFlipY(true);
    bullet.body.velocity.y = 400 + (currentLevel * 50);
}

function fireBossBullet() {
    let angles = [];
    if (currentLevel === 1) angles = [-60, 60];
    else if (currentLevel === 2) angles = [-100, 0, 100];
    else angles = [-200, -100, 0, 100, 200];

    if (currentLevel === 3 && Phaser.Math.Between(1, 10) > 6) {
        const angleToPlayer = Phaser.Math.Angle.Between(boss.x, boss.y, player.x, player.y);
        const b = enemyBullets.create(boss.x, boss.y + 80, 'laserEnemy');
        b.setScale(0.8);
        b.setTint(0xff0000);
        b.body.velocity.x = Math.cos(angleToPlayer) * 500;
        b.body.velocity.y = Math.sin(angleToPlayer) * 500;
    } else {
        angles.forEach(angle => {
            const b = enemyBullets.create(boss.x, boss.y + 80, 'laserEnemy');
            b.setScale(0.5 + (currentLevel * 0.1));
            b.setTint(currentLevel === 3 ? 0xff0000 : 0xff00ff);
            b.setFlipY(true);
            b.body.velocity.y = 300 + (currentLevel * 100);
            b.body.velocity.x = angle;
        });
    }
}

function spawnEnemy() {
    if (!gameStarted || bossActive || gameOver || gameWin || isTransitioning) return;
    const type = Phaser.Math.Between(1, 10);
    let enemy;
    if (currentLevel === 1) {
        const x = Phaser.Math.Between(50, 400);
        enemy = enemies.create(x, -50, 'enemy' + type);
        enemy.setVelocityY(Phaser.Math.Between(100, 200));
    } else if (currentLevel === 2) {
        const side = Phaser.Math.Between(0, 1);
        if (side === 0) {
            enemy = enemies.create(-50, Phaser.Math.Between(50, 300), 'enemy' + type);
            enemy.setVelocityX(Phaser.Math.Between(100, 250));
            enemy.setVelocityY(Phaser.Math.Between(100, 200));
        } else {
            enemy = enemies.create(500, Phaser.Math.Between(50, 300), 'enemy' + type);
            enemy.setVelocityX(Phaser.Math.Between(-100, -250));
            enemy.setVelocityY(Phaser.Math.Between(100, 200));
        }
    } else if (currentLevel === 3) {
        const x = Phaser.Math.Between(50, 400);
        enemy = enemies.create(x, -50, 'enemy' + type);
        enemy.setVelocityY(Phaser.Math.Between(200, 400));
        enemy.isSine = true;
        enemy.startX = x;
    }
    if (enemy) {
        enemy.setScale(0.18);
        enemy.nextShotTime = this.time.now + getEnemyShotDelay(currentLevel);
    }
}

function spawnBoss() {
    bossActive = true;
    if (this.enemySpawner) {
        this.enemySpawner.remove(false);
        this.enemySpawner = null;
    }
    const bossKey = 'boss' + currentLevel;
    boss = this.physics.add.sprite(225, -200, bossKey);
    if (currentLevel === 1) bossHP = 40;
    else if (currentLevel === 2) bossHP = 100;
    else if (currentLevel === 3) bossHP = 200;
    bossNextShotTime = this.time.now + 800;
    boss.setScale(0.4 + (currentLevel * 0.05));
    boss.body.setSize(boss.width * 0.8, boss.height * 0.6);
    this.physics.add.overlap(bullets, boss, hitBoss, null, this);
    this.physics.add.overlap(player, boss, hitPlayer, null, this);
}

function updateHealthBar() {
    let maxHP = 40;
    if (currentLevel === 2) maxHP = 100;
    if (currentLevel === 3) maxHP = 200;
    const clampedHP = Math.max(0, bossHP);
    bossHealthBar.clear();
    bossHealthBar.fillStyle(0xff0000, 1);
    bossHealthBar.fillRect(50, 40, (clampedHP / maxHP) * 350, 15);
    bossHealthBar.lineStyle(2, 0xffffff);
    bossHealthBar.strokeRect(50, 40, 350, 15);
}

function hitBoss(bossSprite, bullet) {
    if (isTransitioning || !bossActive) return;
    bullet.destroy();
    bossHP -= 1;
    if (bossSprite && bossSprite.active) {
        bossSprite.setTint(0xffaaaa);
        this.time.delayedCall(50, () => {
            if (bossSprite && bossSprite.active) bossSprite.clearTint();
        });
    }
    this.cameras.main.shake(100, 0.005);
    if (bossHP <= 0) winGame.call(this);
}

function spawnPowerUp() {
    if (!gameStarted || gameOver || gameWin) return;
    const x = Phaser.Math.Between(50, 400);
    const types = ['rockets', 'shield', 'life'];
    const chosen = Phaser.Utils.Array.GetRandom(types);

    const p = powerUps.create(x, -50, chosen);

    // Unik skalning per bild
    if (chosen === 'shield') {
        p.setScale(0.06);
    } else if (chosen === 'life') {
        p.setScale(0.2); // Sänkt till 0.2
    } else {
        p.setScale(0.3); // Gamla rockets-skalningen
    }

    p.setVelocityY(150);
    p.setAngularVelocity(100);
}

function collectPowerUp(player, powerUp) {
    const type = powerUp.texture.key;
    powerUp.destroy();
    this.sound.play('powerup');

    if (type === 'rockets') {
        hasRockets = true;
        rocketTimer = 10000;
    } else if (type === 'shield') {
        hasShield = true;
        shieldTimer = 10000; // Skölden räcker i 10 sekunder
        shieldCircle.setVisible(true);
    } else if (type === 'life') {
        if (playerHealth < MAX_HEALTH) {
            playerHealth += 1;
            healthText.setText('LIVES: ' + playerHealth);
        } else {
            score += 50;
            scoreText.setText('SCORE: ' + score);
        }
    }
}

function hitEnemy(bullet, enemy) {
    if (enemy.y < 0) return;
    bullet.destroy();
    this.sound.play('explosion');
    spawnExplosion(this, enemy.x, enemy.y, 0.7);
    enemy.destroy();
    score += 10;
    scoreText.setText('SCORE: ' + score);
}

function hitPlayer(player, target) {
    if (gameOver || gameWin || isTransitioning) return;
    if (powerUps.contains(target)) return;

    const isBoss = (bossActive && target === boss);
    const isEnemy = enemies.contains(target);

    if (hasShield) {
        if (isEnemy) {
            target.destroy();
            this.sound.play('explosion');
            spawnExplosion(this, target.x, target.y, 0.7);
            score += 10;
            scoreText.setText('SCORE: ' + score);
        } else if (!isBoss) {
            // Skölden blockerar fiendeskott utan att ge poäng eller explosion
            target.destroy();
        }
        return;
    }

    if (player.isInvulnerable) return;

    if (isBoss) {
        playerHealth = 0;
    } else {
        playerHealth -= 1;
        target.destroy();
    }

    healthText.setText('LIVES: ' + playerHealth);

    if (playerHealth > 0) {
        this.sound.play('explosion');
        player.isInvulnerable = true;
        this.tweens.add({
            targets: player,
            alpha: 0.2,
            yoyo: true,
            repeat: 7,
            duration: 100,
            onComplete: () => {
                player.alpha = 1;
                player.isInvulnerable = false;
            }
        });
    } else {
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('deepHorizonHighScore', highScore);
            highScoreText.setText('HIGH SCORE: ' + highScore);
        }
        this.sound.play('explosion');
        spawnExplosion(this, player.x, player.y, 1.2);
        player.setVelocity(0);
        player.setTint(0xff0000);
        player.body.enable = false;
        if (hasShield) shieldCircle.setVisible(false);
        this.physics.pause();
        gameOver = true;
        stopRetroMusic();
        const gameOverText = this.add.text(225, 400, 'GAME OVER\nPRESS R TO RESTART', {
            fontSize: '32px', fill: '#f00', align: 'center', stroke: '#000', strokeThickness: 8
        });
        gameOverText.setOrigin(0.5).setDepth(10);
    }
}

function winGame() {
    if (isTransitioning) return;
    bossActive = false;
    isTransitioning = true;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('deepHorizonHighScore', highScore);
        highScoreText.setText('HIGH SCORE: ' + highScore);
    }
    const bx = boss.x;
    const by = boss.y;
    boss.destroy();
    boss = null;
    bossHealthBar.clear();
    for (let i = 0; i < 10; i++) {
        this.time.delayedCall(i * 100, () => {
            const x = bx + Phaser.Math.Between(-100, 100);
            const y = by + Phaser.Math.Between(-100, 100);
            this.sound.play('explosion');
            spawnExplosion(this, x, y, 1.5);
        });
    }
    if (currentLevel === 1) {
        const nextLevelText = this.add.text(225, 400, 'LEVEL 1 COMPLETE\nPREPARING NEST LEVEL...', {
            fontSize: '30px', fill: '#0f0', align: 'center', stroke: '#000', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10);
        this.time.delayedCall(3000, () => {
            nextLevelText.destroy();
            currentLevel = 2;
            isTransitioning = false;
            background.setTexture('background2');
            score += 100;
            scoreText.setText('SCORE: ' + score);
            this.enemySpawner = this.time.addEvent({ delay: 900, callback: spawnEnemy, callbackScope: this, loop: true });
        });
    } else if (currentLevel === 2) {
        const nextLevelText = this.add.text(225, 400, 'LEVEL 2 COMPLETE\nENTERING THE CORE...', {
            fontSize: '30px', fill: '#ff0', align: 'center', stroke: '#000', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10);
        this.time.delayedCall(3000, () => {
            nextLevelText.destroy();
            currentLevel = 3;
            isTransitioning = false;
            background.setTint(0xffaaaa);
            score += 250;
            scoreText.setText('SCORE: ' + score);
            this.enemySpawner = this.time.addEvent({ delay: 600, callback: spawnEnemy, callbackScope: this, loop: true });
        });
    } else {
        gameWin = true;
        stopRetroMusic();
        this.add.text(225, 400, 'ALL MISSIONS COMPLETE\nDEEP HORIZON IS SAFE!\n\nPRESS R TO RESTART', {
            fontSize: '26px', fill: '#0f0', align: 'center', stroke: '#000', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10);
    }
}
