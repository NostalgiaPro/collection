/* People in Mall Santa Dash are 16-bit sprites (see pixels.js), not meshes.
   pose() flips the nearest-filtered frame. Props can share the same billboards. */
export function createCast(T) {
  const Pix = window.MSDPix;
  const N = 11;
  const texCache = new Map();

  function texOf(canvas) {
    if (texCache.has(canvas)) return texCache.get(canvas);
    const t = new T.CanvasTexture(canvas);
    t.magFilter = T.NearestFilter;
    t.minFilter = T.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
    texCache.set(canvas, t);
    return t;
  }

  // Camera-facing planes, not THREE.Sprite. Mobile Chrome drops the sprite
  // shader (the mall meshes still draw), which hid the hero and every shopper.
  const geoFoot = new T.PlaneGeometry(1, 1);
  geoFoot.translate(0, 0.5, 0);
  const geoMid = new T.PlaneGeometry(1, 1);
  const _camQ = new T.Quaternion();
  const _parentQ = new T.Quaternion();
  const _roll = new T.Quaternion();
  const _zAxis = new T.Vector3(0, 0, 1);
  function faceCamera(mesh) {
    mesh.onBeforeRender = function (renderer, scene, camera) {
      camera.getWorldQuaternion(_camQ);
      const parent = mesh.parent;
      if (parent) {
        parent.getWorldQuaternion(_parentQ);
        _parentQ.invert();
        mesh.quaternion.copy(_parentQ).multiply(_camQ);
      } else mesh.quaternion.copy(_camQ);
      const lean = parent ? parent.rotation.z : 0;
      const sway = mesh.userData.sway || 0;
      if (lean || sway) {
        _roll.setFromAxisAngle(_zAxis, lean + sway);
        mesh.quaternion.multiply(_roll);
      }
    };
  }
  function makeQuad(map, height, aspect, anchor) {
    const mat = new T.MeshBasicMaterial({
      map: map, transparent: true, alphaTest: 0.12, depthWrite: true, fog: false, side: T.DoubleSide
    });
    const mesh = new T.Mesh(anchor === "mid" ? geoMid : geoFoot, mat);
    mesh.scale.set(height * aspect, height, 1);
    mesh.userData.h = height;
    faceCamera(mesh);
    return mesh;
  }
  function billboard(canvas, height, anchor) {
    const aspect = canvas.width / canvas.height;
    return makeQuad(texOf(canvas), height, aspect, anchor);
  }

  const SHOP = {
    "#7a3fd0": "shopper-front", "#2fb0a0": "shopper-teal", "#ff3fa4": "shopper-pink",
    "#3f7fd0": "shopper-blue", "#e0662a": "shopper-orange", "#1d2b53": "shopper-blue", "#5a6670": "shopper-teal"
  };
  function artName(o, view) {
    const back = (view || o.view) === "back";
    if (o.tee) return back ? "hero-back" : "hero-front";
    if (o.beard || o.hat === "santa") return back ? "santa-back" : "santa-front";
    if (o.vest) return back ? "clerk-back" : "clerk-front";
    const front = SHOP[String(o.shirt || "").toLowerCase()] || "shopper-front";
    if (!back) return front;
    if (front === "shopper-front") return "shopper-back";
    return "shopper-back-" + front.slice("shopper-".length);
  }
  function texOfImage(img) {
    if (texCache.has(img)) return texCache.get(img);
    // Upload through a canvas. Some phone GPUs drop HTMLImageElement textures
    // for these PNGs, which made every person invisible while the mall stayed.
    const w = img.naturalWidth || img.width || 1;
    const h = img.naturalHeight || img.height || 1;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, w, h);
    const t = new T.CanvasTexture(c);
    t.magFilter = T.NearestFilter;
    t.minFilter = T.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
    texCache.set(img, t);
    return t;
  }
  function framesFor(o, view) {
    const img = window.XmasArt && window.XmasArt[artName(o, view)];
    if (img) {
      const t = texOfImage(img);
      const out = [];
      for (let i = 0; i < N; i++) out.push(t);
      return { frames: out, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, art: true };
    }
    if (view === "back" && o.view !== "back") return null;
    const drawn = Object.assign({}, o, { view: view || o.view || "front" });
    const out = [];
    for (let i = 0; i < N; i++) out.push(texOf(Pix.frame(drawn, i)));
    const role = Pix.roleOf(drawn);
    return { frames: out, w: role === "santa" ? Pix.SW : Pix.W, h: role === "santa" ? Pix.SH : Pix.H, art: false };
  }

  function person(o) {
    o = Object.assign({}, o || {});
    const frontPack = framesFor(o, "front");
    const backPack = framesFor(o, "back");
    const startBack = o.view === "back" && backPack;
    const pack = startBack ? backPack : frontPack;
    const frames = pack.frames;
    const h = 1.82 * (o.scale || 1);
    const aspect = pack.w / pack.h;
    // Height is the world size. Width follows the painting, so Santa is never squashed.
    const sprite = makeQuad(frames[0], h, aspect, "foot");
    const root = new T.Group();
    root.add(sprite);
    const emissive = new T.Color(0x2fd0ff);
    const dummyQ = { copy: function () {} };
    const P = {
      g: root, sprite: sprite, frames: frames, opts: o, phase: Math.random() * 6,
      shoeId: "plain",
      shoeL: { material: [{ emissive: emissive }] },
      shoeR: { material: [{ emissive: emissive }] },
      wheels: [{ visible: false }, { visible: false }, { visible: false }],
      grip: new T.Group(),
      head: new T.Group(),
      F: {
        hand: [
          { position: { x: -0.2, y: 0.9, z: 0.1 }, quaternion: dummyQ },
          { position: { x: 0.22, y: 0.9, z: 0.15 }, quaternion: dummyQ }
        ],
        body: { scale: { x: 1 } }
      }
    };
    root.add(P.grip);
    P.lockedArt = pack.art;
    P.frontPack = frontPack;
    P.backPack = backPack;
    P.view = startBack ? "back" : "front";
    P.applyView = function (view) {
      const want = view === "back" && P.backPack ? "back" : "front";
      if (P.view === want) return;
      const next = want === "back" ? P.backPack : P.frontPack;
      if (!next) return;
      P.view = want;
      P.frames = next.frames;
      sprite.material.map = next.frames[0];
      const hh = sprite.scale.y;
      sprite.scale.x = hh * (next.w / next.h);
    };
    P.setShoes = function (id) {
      P.shoeId = id || "plain";
      if (P.lockedArt) return;
      const col = id === "strap" ? "#ff3fa4" : id === "skates" ? "#9bff3f" : id === "lightup" ? "#3ff0ff" : "#eceae2";
      const sole = id === "plain" ? "#c2304a" : "#241c16";
      function bake(color, skates) {
        return framesFor(Object.assign({}, o, { shoes: color, sole: sole, skates: !!skates })).frames;
      }
      if (id === "lightup") {
        P.lightA = bake("#3ff0ff", false);
        P.lightB = bake("#ff3fa4", false);
        P.frames = P.lightA;
      } else {
        P.lightA = P.lightB = null;
        P.frames = bake(col, id === "skates");
      }
      sprite.material.map = P.frames[0];
    };
    return P;
  }

  function pose(P, kind, ph, t) {
    if (!P || !P.frames) return;
    const map = {
      idle: [0, 1], stand: [0, 1],
      walk: [2, 3, 4, 5], run: [2, 3, 4, 5], skate: [2, 3, 4, 5], mop: [2, 3, 4, 5],
      jump: [6], cheer: [7], wave: [7], spray: [7],
      start: [8], slump: [9], sit: [10], throne: [10]
    };
    let idx;
    if (!kind || kind === "idle" || kind === "stand") {
      idx = Math.sin((t || 0) * 1.4 + (P.phase || 0)) > 0.93 ? 1 : 0;
    } else {
      const a = map[kind] || map.idle;
      if (a.length === 1) idx = a[0];
      else {
        const u = ((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        idx = a[Math.floor((u / (Math.PI * 2)) * a.length) % a.length];
      }
    }
    let set = P.frames;
    if (P.shoeId === "lightup" && P.lightA) {
      set = P.shoeL.material[0].emissive.getHex() === 0xff3fa4 ? P.lightB : P.lightA;
    }
    if (P.sprite.material.map !== set[idx]) {
      P.sprite.material.map = set[idx];
      P.sprite.material.needsUpdate = true;
    }
    const moving = kind === "run" || kind === "walk" || kind === "skate" || kind === "mop";
    P.sprite.position.y = moving ? Math.abs(Math.sin((ph || 0) * 2)) * 0.045 : 0;
    P.sprite.userData.sway = moving ? Math.sin(ph || 0) * 0.04 : 0;
  }

  function pho(col) { return new T.MeshBasicMaterial({ color: new T.Color(col) }); }
  function wear(col) { return pho(col); }
  function rb(w, h, d) { return new T.BoxGeometry(w, h, d); }
  function chunk(parent, geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(m);
    return m;
  }

  return { person: person, pose: pose, pho: pho, wear: wear, rb: rb, chunk: chunk, billboard: billboard };
}
