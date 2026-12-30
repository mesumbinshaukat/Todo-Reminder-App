# Logo & graphic prompts — Nano Banana (Gemini image gen)

Generate each asset below, then export/crop to the exact pixel size listed.
Style anchor for ALL prompts: *"minimal flat vector app icon, soft claymorphism, terracotta clay orange #F08A5D on warm near-black #141311, rounded geometric checkmark, matte surface, subtle inner top-light, no text, no gradients-heavy, clean edges"*.

## 1. App icon — `assets/icon.png` (1024×1024)

> Minimal mobile app icon for a todo reminder app called Remindo. A rounded squircle filled with warm terracotta clay orange (#F08A5D), with a bold dark charcoal checkmark centered inside. Soft claymorphism: subtle top-light highlight, gentle inner depth, matte finish. Flat vector style, crisp edges, no text, no border. Dark warm background outside the squircle is transparent.

## 2. Play Store icon — `store-assets/play-icon-512.png` (512×512)

> Same as app icon: rounded squircle, terracotta #F08A5D clay fill, dark checkmark, soft top-light, flat vector, no text. Square 1:1 composition with the squircle filling ~80% of the canvas.

## 3. Feature graphic — `store-assets/feature-graphic-1024x500.png` (1024×500)

> Wide marketing banner for a minimalist todo app. True-black background (#000000). Left side: the terracotta clay app icon (rounded squircle with dark checkmark). Right side: generous negative space — keep it text-free, we overlay copy in the Play Console. Subtle clay-textured dark card shapes floating softly, faint warm orange ambient glow bottom-left. Minimal, premium, OLED-dark aesthetic, no text.

## 4. Screenshots (see docs/SCREENSHOTS.md)

Screenshots should be **real UI captures**, not generated mockups — Play Console rewards authentic screens. Use the in-app capture workflow; optional device-frame polish can be added in any editor.

## After generating

- App icon → replace `assets/icon.png`, then run `npm run android` prebuild or `eas build` (adaptive icons already generated separately — you may also regenerate those from the same artwork).
- Play icon → `store-assets/play-icon-512.png` → upload in Play Console.
- Feature graphic → `store-assets/feature-graphic-1024x500.png` → upload in Play Console.
