import * as THREE from 'three';

/** A small terry hand towel, folded over the curved chrome rail. Metres throughout. */
export function createOsCityTowel(rail: THREE.CatmullRomCurve3): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Bathroom · white terry hand towel';
  const width = .31, frontDrop = .44, backDrop = .36;
  const radius = .0175, halfThickness = .003, crownLength = Math.PI * radius;
  const length = backDrop + crownLength + frontDrop;

  // A repeating, fine loop pile gives the cloth soft grain without the old
  // oversized plaster bump. UVs use physical metres so the crown cannot stretch it.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#909090'; ctx.fillRect(0, 0, 512, 512);
  let seed = 4291;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (let row = 0; row < 64; row++) for (let col = 0; col < 64; col++) {
    const x = col * 8 + random() * 3, y = row * 8 + random() * 3;
    const shade = 155 + Math.floor(random() * 70);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 1.5 + random() * .7;
    ctx.beginPath(); ctx.ellipse(x, y, 2 + random() * .6, 3, (random() - .5) * .7, .2, Math.PI * 1.8); ctx.stroke();
  }
  const height = ctx.getImageData(0, 0, 512, 512).data;
  const normals = new Uint8Array(512 * 512 * 4), albedo = new Uint8Array(normals.length);
  const h = (x:number,y:number) => height[(((y + 512) % 512) * 512 + (x + 512) % 512) * 4] / 255;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const index = (y * 512 + x) * 4;
    const n = new THREE.Vector3((h(x - 1,y) - h(x + 1,y)) * 3, (h(x,y - 1) - h(x,y + 1)) * 3, 1).normalize();
    normals[index] = (n.x * .5 + .5) * 255;
    normals[index + 1] = (n.y * .5 + .5) * 255;
    normals[index + 2] = (n.z * .5 + .5) * 255; normals[index + 3] = 255;
    albedo[index] = albedo[index + 1] = albedo[index + 2] = 233 + h(x,y) * 22;
    albedo[index + 3] = 255;
  }
  const pile = new THREE.DataTexture(normals, 512, 512), white = new THREE.DataTexture(albedo, 512, 512);
  white.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [pile, white]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8;
    texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true; texture.needsUpdate = true;
  }
  const cotton = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 1, metalness: 0,
    sheen: .65, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 1,
    map: white, normalMap: pile, normalScale: new THREE.Vector2(.6,.6), vertexColors: true,
    emissive: '#fffefd', emissiveIntensity: .12,
  });
  cotton.name = 'White terry cotton · matte loop pile';

  const across = 64;
  // Resolve each cloth column against the actual rail, including its bow toward
  // the room. A straight folded sheet would otherwise float above the handle.
  const supports = Array.from({length: across + 1}, (_, i) => {
    const z = -1.71 + (i / across - .5) * width;
    let low = 1 / 3, high = 2 / 3;
    for (let n = 0; n < 24; n++) {
      const mid = (low + high) / 2;
      if (rail.getPoint(mid).z < z) low = mid; else high = mid;
    }
    return rail.getPoint((low + high) / 2);
  });
  // Dense arc rows keep the fold round; the free panels need fewer samples.
  const rows: number[] = [];
  for (let j = 0; j <= 48; j++) rows.push(backDrop * j / 48);
  for (let j = 1; j <= 24; j++) rows.push(backDrop + crownLength * j / 24);
  for (let j = 1; j <= 56; j++) rows.push(backDrop + crownLength + frontDrop * j / 56);
  const positions: number[] = [], uvs: number[] = [], colors: number[] = [], indices: number[] = [];
  const stride = across + 1, layerSize = stride * rows.length;
  for (let side = 0; side < 2; side++) for (const s of rows) for (let i = 0; i <= across; i++) {
    const u = i / across, support = supports[i];
    let x: number, y: number, nx: number, ny = 0, depth = 0;
    const front = s > backDrop + crownLength;
    if (s < backDrop || front) {
      depth = front ? (s - backDrop - crownLength) / frontDrop : (backDrop - s) / backDrop;
      nx = front ? -1 : 1;
      const pleat = Math.sin(u * Math.PI * 7 + .35 + depth * .5) * .011
        + Math.sin(u * Math.PI * 13 - depth * .8) * .003;
      const relaxation = Math.pow(depth, .8);
      const hem = .0008 * Math.exp(-Math.pow((1 - depth) * (front ? frontDrop : backDrop) / .004, 2));
      x = support.x + nx * (radius + relaxation * (.015 + pleat) + hem);
      y = support.y - depth * (front ? frontDrop : backDrop)
        + depth * depth * (.003 * Math.sin(u * Math.PI * 3 + .4) + .002 * Math.cos(u * Math.PI * 7));
    } else {
      const angle = (s - backDrop) / radius;
      nx = Math.cos(angle); ny = Math.sin(angle);
      x = support.x + radius * nx; y = support.y + radius * ny;
    }
    const shell = side === 0 ? halfThickness : -halfThickness;
    positions.push(x + nx * shell, y + ny * shell,
      support.z + (u - .5) * .006 * Math.sin(depth * Math.PI) + .0015 * depth * Math.sin(u * Math.PI * 4));
    uvs.push(u * width / .06, s / .06);
    // A quiet woven border near each hem, following the same relaxed cloth.
    const hemDistance = Math.min(s, length - s);
    const tone = 1 - .09 * Math.exp(-Math.pow((hemDistance - .027) / .008, 8));
    colors.push(tone, tone, tone);
  }
  for (let side = 0; side < 2; side++) for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < across; i++) {
    const a = side * layerSize + j * stride + i, b = a + 1, c = a + stride, d = c + 1;
    if (side === 0) indices.push(a, c, b, b, c, d); else indices.push(a, b, c, b, d, c);
  }
  // Close the four fabric edges, leaving a real narrow thickness at both hems.
  const border: number[] = [];
  for (let i = 0; i <= across; i++) border.push(i);
  for (let j = 1; j < rows.length; j++) border.push(j * stride + across);
  for (let i = across - 1; i >= 0; i--) border.push((rows.length - 1) * stride + i);
  for (let j = rows.length - 2; j > 0; j--) border.push(j * stride);
  for (let i = 0; i < border.length; i++) {
    const a = border[i], b = border[(i + 1) % border.length];
    indices.push(a, b, a + layerSize, b, b + layerSize, a + layerSize);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const cloth = new THREE.Mesh(geometry, cotton);
  cloth.name = 'Hand towel · continuous over-rail cloth';
  cloth.castShadow = cloth.receiveShadow = true; group.add(cloth);
  group.userData.towel = {width, frontDrop, backDrop, thickness: halfThickness * 2, fabric: 'white terry cotton'};
  return group;
}
