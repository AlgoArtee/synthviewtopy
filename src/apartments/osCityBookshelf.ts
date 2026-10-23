import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';

/** Shallow reading shelf on the west wall above the floating lounge furniture. */
export function createOsCityBookshelf() {
  const group = new THREE.Group();
  group.name = 'Lounge bookshelf · liminality and systems';
  group.position.set(-4.61, 2.25, 2.335);
  group.rotation.y = Math.PI / 2;
  const pearl = new THREE.MeshStandardMaterial({ color: '#dce7ec', roughness: .3, metalness: .24 });
  const metal = new THREE.MeshStandardMaterial({ color: '#869da9', roughness: .24, metalness: .8 });
  const pages = new THREE.MeshStandardMaterial({ color: '#e7e2d2', roughness: .95 });
  const cyan = new THREE.MeshBasicMaterial({ color: '#88cbd6', toneMapped: false });
  const box = (name: string, size: number[], position: number[], material: THREE.Material, parent: THREE.Object3D = group, radius = .004) => {
    const mesh = new THREE.Mesh(new CityRoundedBoxGeometry(size[0], size[1], size[2], 2, radius), material);
    mesh.name = name;
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  box('Shelf · satin pearl slab', [1.65, .044, .36], [0, 0, 0], pearl, group, .012);
  box('Shelf · flush wall mounting rail', [1.48, .10, .018], [0, .012, -.181], metal);
  for (const x of [-.57, .57]) box('Shelf · recessed underside bracket', [.035, .06, .29], [x, -.042, -.026], metal);
  box('Shelf · recessed cyan reading line', [1.46, .003, .006], [0, -.023, .127], cyan, group, .001);

  const books = [
    { title: 'LIMINALITY', subtitle: 'IN-BETWEEN STATES', color: '#c7d9d8', ink: '#253e49', width: .105, height: .34 },
    { title: 'THRESHOLDS', subtitle: 'SPACE / TRANSITION', color: '#526678', ink: '#edf0df', width: .085, height: .30 },
    { title: 'BETWEEN SPACES', subtitle: 'FIELD NOTES', color: '#d7c8b8', ink: '#474c55', width: .102, height: .32 },
    { title: 'SYSTEMS THINKING', subtitle: 'RELATIONS / PATTERNS', color: '#dce2dc', ink: '#304b53', width: .116, height: .355 },
    { title: 'CYBERNETICS', subtitle: 'SIGNAL / CONTROL', color: '#334d60', ink: '#b9e5eb', width: .094, height: .326 },
    { title: 'EMERGENCE', subtitle: 'ORDER / COMPLEXITY', color: '#9fbbb9', ink: '#263d4c', width: .09, height: .29 },
  ];
  const createBook = (title: string, subtitle: string, color: string, ink: string, width: number, height: number) => {
    const book = new THREE.Group();book.name = 'Book · ' + title;
    const cover = new THREE.MeshStandardMaterial({ color, roughness: .77 });
    const depth = .225;
    box('Book · ivory page block', [width - .012, height - .014, depth - .018], [0, height / 2, -.004], pages, book, .001);
    for (const x of [-width / 2 + .0025, width / 2 - .0025]) {
      box('Book · cloth cover', [.005, height, depth], [x, height / 2, 0], cover, book, .001);
    }
    box('Book · bound spine', [width, height, .009], [0, height / 2, depth / 2 - .003], cover, book, .003);
    const canvas = document.createElement('canvas');canvas.width = 192;canvas.height = 768;
    const c = canvas.getContext('2d')!;
    c.fillStyle = color;c.fillRect(0, 0, 192, 768);
    c.strokeStyle = ink;c.lineWidth = 2;
    for (const y of [38, 52, 704]) { c.beginPath();c.moveTo(27, y);c.lineTo(165, y);c.stroke(); }
    c.save();c.translate(96, 382);c.rotate(-Math.PI / 2);c.fillStyle = ink;c.textAlign = 'center';
    c.font = '600 37px sans-serif';c.fillText(title, 0, -7, 578);
    c.font = '17px monospace';c.fillText(subtitle, 0, 28, 560);c.restore();
    c.fillStyle = ink;c.font = '20px monospace';c.textAlign = 'center';c.fillText('NC / 08', 96, 742);
    const map = new THREE.CanvasTexture(canvas);map.colorSpace = THREE.SRGBColorSpace;map.anisotropy = 4;
    const spine = new THREE.Mesh(new THREE.PlaneGeometry(width - .006, height - .006), new THREE.MeshStandardMaterial({ map, roughness: .8 }));
    spine.name = 'Book · readable title · ' + title;spine.position.set(0, height / 2, depth / 2 + .002);book.add(spine);
    return book;
  };
  let x = -.57;
  for (const book of books) {
    const volume = createBook(book.title, book.subtitle, book.color, book.ink, book.width, book.height);
    volume.position.set(x + book.width / 2, .022, .015);group.add(volume);x += book.width + .007;
  }
  // Two horizontal volumes give the row a relaxed, inhabited rhythm.
  for (const [i, title] of ['FEEDBACK LOOPS', 'THE OBSERVER'].entries()) {
    const book = createBook(title, i ? 'PERCEPTION / CONTEXT' : 'DYNAMICS / CHANGE', i ? '#c8b9bb' : '#59777e', i ? '#38434f' : '#e1e9df', .055, .31 - i * .025);
    book.rotation.z = -Math.PI / 2;book.position.set(.245 + i * .012, .0495 + i * .055, .008 - i * .012);group.add(book);
  }
  for (const x of [-.601, .077]) {
    box('Shelf · slim metal bookend', [.012, .20, .19], [x, .122, .008], metal);
  }
  group.userData.bookshelf = { topics: ['liminality', 'systems'], titles: [...books.map(book => book.title), 'FEEDBACK LOOPS', 'THE OBSERVER'], mountedAbove: 'Floating lounge chair and radio table', bottom: group.position.y - .072 };
  return group;
}
