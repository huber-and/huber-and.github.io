# huber-and.github.io

The entry page for <https://huber-and.github.io/>.

GitHub serves a *user* Pages site from a repository named exactly `<username>.github.io`, at the
root of the domain. Project Pages — such as the documentation of
[docs-publisher](https://github.com/huber-and/docs-publisher) — are served from their own
repository under `/<repository>/` and are unaffected by this one.

| URL | Served from |
| :--- | :--- |
| `https://huber-and.github.io/` | this repository |
| `https://huber-and.github.io/docs-publisher/` | `huber-and/docs-publisher` |
| `https://huber-and.github.io/atlassian-tools/` | `huber-and/atlassian-tools` |
| `https://huber-and.github.io/nabuedit/` | `huber-and/nabuedit` |

## Structure

Plain static HTML, no build step. The entry page makes no external requests — no CDN fonts, no
badge images, no analytics — and loads exactly one file. The padel pages load Google Fonts.

- `index.html` — the whole page, styles inlined, light and dark via `prefers-color-scheme`
- `padel-regeln.html`, `americano.html` — padel rules and an Americano schedule (German)
- `padel-3d.html`, `padel-3d.js` — the rules as animated 3D scenes: page, controls and rendering
- `padel-3d-szenen.js` — scene data and ball trajectories, free of Three.js. Add a scene here
- `vendor/three.min.js` — tree-shaken bundle of [Three.js](https://threejs.org) 0.188.0 (MIT)
- `.nojekyll` — skips Jekyll processing, so the file is served verbatim

### 3D page

ES modules do not load from `file://`; preview with `python3 -m http.server`.

To update Three.js or export another class, run this in an empty directory and copy `three.min.js`
(and `node_modules/three/LICENSE` as `three.LICENSE`) to `vendor/`:

```bash
npm i three@0.188.0 esbuild@0.28.2
cat > entry.js <<'EOF'
export { AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer } from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
EOF
npx esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js
```

## Setup

Once, after pushing this repository:

*Settings → Pages → Build and deployment → Source* = **Deploy from a branch**, branch `main`,
folder `/ (root)`.

No workflow is needed; GitHub publishes the branch content directly.

## Adding a project

Copy one `<article class="card">` block in `index.html` and adjust it. The layout is a single
column, so any number of cards works without touching the CSS.
