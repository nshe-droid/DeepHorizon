# Deep Horizon - Projektstatus & Specifikation

Detta dokument sammanfattar status och struktur för **Deep Horizon**, ett 2D vertical scroller shooter-spel i retrostil byggt med Phaser 3.

## Övergripande Mål
Ett klassiskt arkadspel som scrollar nerifrån och upp där spelaren kämpar sig igenom 3 banor med fiendevågor, power-ups och unika slutbossar.

## Spelmekanik
- **Startskärm:** Spelet väntar på musklick eller tangenttryckning innan fiender och fysik startar.
- **Rörelse:** Piltangenter eller WASD (hastighet: 400 px/s, normaliserad diagonal rörelse).
- **Skjut:** Blanksteg eller musknapp.
- **Ljud / Mute:** Tryck `M` eller klicka på `SOUND: ON (M)` uppe till höger för att stänga av/på både musik och ljudeffekter.
- **Liv & Odödlighet:** Startar med 3 liv (max 5). Kort blinkande odödlighet efter träff.
- **Poäng & High Score:** 10 poäng per nedskjuten fiende (+50 poäng vid extra liv på max HP). High Score sparas lokalt i `localStorage`.
- **Game Over / Vinst:** Tryck `R` för omedelbar omstart utan sidladdning.
- **Skärmfrekvensoberoende:** Scrollning, bossrörelser och skjut-timers fungerar likadant på 60 Hz, 120 Hz och 144 Hz+.

## Power-ups (spawnar var 15:e sekund)
- **Röda Raketer (`rockets`):** Dubbla raketer och högre eldhastighet i 10 sekunder.
- **Sköld (`shield`):** Skyddar mot fiender och fiendeskott i 10 sekunder (blinkar sista 3 sekunderna).
- **Extra liv (`life`):** Ger +1 liv upp till max 5 (annars +50 bonuspoäng).

## Banor, Fiender & Bossar
- **Vanliga fiender:** 10 skeppstyper (`enemy1` till `enemy10`).
- **Level 1:** Raka fiendevågor → **Boss 1** vid **500 poäng** (40 HP, dubbla skott).
- **Level 2:** Fiender från sidorna, ny bakgrund (`background2`) → **Boss 2** vid **1500 poäng** (100 HP, vågrörelse & 3-skotts solfjäder).
- **Level 3:** Snabbare sinus-vågor, rödtonad kärna → **Boss 3** vid **3000 poäng** (200 HP, 5-skotts solfjäder & målsökande röda skott).

## Ljud & Musik
- **Inbyggd Web Audio-synth:** Procedurgenererad retro-techno-bakgrundsmusik (återanvänder brus-buffer för låg CPU-belastning).
- **Ljudeffekter (`/Sound`):** `Laser.wav`, `explotion.wav`, `PowerUp.wav`.

## Filstruktur
- **`index.html`**: Huvudfil som laddar Phaser 3 och `game.js`.
- **`game.js`**: All spellogik, HUD, fiender, bossar och Web Audio-synth (UTF-8).
- **`/Assets`**: Sprites och bakgrunder (spelare, 10 fiender, 3 bossar, projektiler, explosioner, power-ups).
- **`/Sound`**: Ljudeffekter för spelet.
- **`.gitignore`**: Ignorerar loggfiler (`nohup.out`), Audacity-projektfiler (`*.aup3`) och OS-skräpfiler.

## Förslag på nästa steg
1. **Nivåkonfiguration:** Samla bandata (poänggränser, boss-HP, spawn-hastigheter) i en gemensam `LEVELS`-tabell för att enkelt kunna lägga till fler banor.
2. **Paus-funktion (`P` / `Esc`):** Möjlighet att pausa mitt i en runda.
3. **Mobil-/touchstöd:** Styrning med fingret för att kunna spela direkt i mobilen via GitHub Pages.
