# Deep Horizon - Projektstatus & Specifikation

Detta dokument fungerar som en sammanfattning och instruktion för utvecklingen av **Deep Horizon**, ett 2D scroller shooter-spel i NES-stil byggt med Phaser 3.

## 🚀 Övergripande Mål
Skapa ett klassiskt arkadspel som skrollar nerifrån och upp där spelaren kämpar mot vågor av fiender och en slutboss.

## 🎮 Spelmekanik (Status: Klart)
- **Rörelse:** Piltangenter eller WASD (hastighet: 400).
- **Skjut:** Blanksteg eller musknapp.
- **Poäng:** 10 poäng per nedskjuten fiende.
- **Game Over:** Sker vid kollision med fiender eller fiendeskott. Centrerad text vid förlust.
- **Mission Complete:** Visas när bossen är besegrad.

## 💥 Power-ups
- **Röda Raketer:** Dyker upp var 15:e sekund som en roterande ikon.
- **Effekt:** Dubbla röda raketer, högre eldhastighet och ökad skada i 10 sekunder.

## 👾 Fiender & Boss
- **Vanliga fiender:** 10 olika skeppstyper (`enemy1` till `enemy10`). Spawna slumpmässigt.
- **Boss-fight:** Triggas vid **500 poäng**.
  - Vanliga fiender slutar spawna.
  - Bossen flyger in och rör sig horisontellt.
  - **HP:** 50 (visas med en röd hälsobalk högst upp).
  - **Attack:** Skjuter tre lila skott i en solfjäderform.

## 📁 Filstruktur & Assets
- **`index.html`**: Huvudfil som laddar Phaser.
- **`game.js`**: All spellogik och grafikhantering.
- **`/Assets`**: Innehåller PNG-filer för alla objekt.
  - `Player.png`
  - `enemy1.png` till `enemy10.png`
  - `boss1.png` (samt `boss2.png` och `boss3.png` tillgängliga)
  - `laser from player.PNG`, `laser from enemy.PNG`, `rockets from player.PNG`
  - `explotion1.PNG` till `explotion2.PNG`, `explotion3.PNG`
  - `background.PNG`

## 🛠 Pågående Uppgifter (Nästa steg)
1. **Kod-rensning:** KLART - `setBlendMode('ADD')` borttaget för att stödja nya transparenta assets.
2. **Ljud:** Lägg till NES-liknande ljudeffekter för skott och explosioner.

---
*Skapad: 7 april 2026 - Deep Horizon Dev Team*
