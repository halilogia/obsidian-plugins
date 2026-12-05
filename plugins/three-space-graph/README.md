# 3D Space Graph (`three-space-graph`)

<p align="center">
  <a href="#english">English</a> • <a href="#türkçe">Türkçe</a>
</p>

<a id="english"></a>

## English

Visualizes your Obsidian vault as an interactive 3D space constellation in Three.js, with two selectable themes:
- **Black Hole (`blackhole`)**: An Interstellar-inspired Gargantua black hole at the gravitational center (`CLAUDE.md` or center note) with true Schwarzschild null-geodesic raymarching, flared volumetric turbulent accretion disk, relativistic Doppler beaming, razor-thin photon ring, and `ACESFilmicToneMapping` + `UnrealBloomPass` HDR post-processing.
- **Nebula (`nebula`)**: Deep-space glowing star clusters and additive nebula clouds.

### Key Features
- **True Gravitational Lensing**: GLSL RK2 geodesic raymarcher with dual-phase crossfaded Keplerian plasma (zero temporal windup, zero Moiré).
- **Interactive Vault Navigation**: Hover any star node or the central black hole for tooltips; click to open the corresponding note.
- **Controls**: `OrbitControls` (drag/zoom/pan), press `P` to pause/resume orbit and disk animation.

### Build & Install
```bash
npm ci
npx tsc --noEmit
npm run build
```
Copy `manifest.json`, `main.js`, and `styles.css` to `<your-vault>/.obsidian/plugins/three-space-graph/`.

---

<a id="türkçe"></a>

## Türkçe

Obsidian kasanızı Three.js ile etkileşimli 3 boyutlu bir uzay takımyıldızı olarak görselleştirir. İki tema sunar:
- **Karadelik (`blackhole`)**: Merkezde Interstellar Gargantua'dan esinlenen gerçek Schwarzschild jeodezik ışın bükülmesine, hacimsel türbülanslı birikim diskine, Doppler kaymasına, foton halkasına ve `ACESFilmicToneMapping` + `UnrealBloomPass` HDR işlemeye sahip karadelik.
- **Nebula (`nebula`)**: Parlayan yıldız kümeleri ve renkli uzay bulutsuları.

### Özellikler
- Yıldız düğümlerine veya merkez karadeliğe (`CLAUDE.md`) fareyle gelince bilgi kartı gösterir; tıklayınca ilgili notu açar.
- `P` tuşuyla animasyonu duraklatıp devam ettirebilirsiniz.
