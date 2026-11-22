import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { Box3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Node's EventTarget needs the DOM event used by embedded GLTF resources.
if (!globalThis.ProgressEvent) globalThis.ProgressEvent = class extends Event {
  constructor(type, init = {}) { super(type); Object.assign(this, init) }
}
const file = await readFile('public/models/head-proxies/house-hair.glb')
const provenance = JSON.parse(await readFile('public/models/head-proxies/provenance.json', 'utf8'))
assert.equal(createHash('sha256').update(file).digest('hex'), provenance.sha256)
const model = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '')
const counts = []
for (const role of ['player', 'mother', 'girl', 'boy']) {
  const mesh = model.scene.getObjectByName(`house_${role}_cap`)
  assert(mesh?.isMesh && !mesh.isSkinnedMesh, `${role}: one rigid attachment`)
  assert(!mesh.geometry.attributes.skinIndex && !mesh.geometry.attributes.skinWeight)
  const bounds = new Box3().setFromObject(mesh), width = bounds.max.x - bounds.min.x
  assert(Math.abs(width - 0.224) < 0.00001 && Math.abs(bounds.max.y - 0.197) < 0.00001, role)
  const triangles = (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3
  assert(Number.isInteger(triangles) && triangles < 2000, `${role}: lightweight silhouette`)
  counts.push({ role, triangles })
}
assert.equal(counts.reduce((sum, cap) => sum + cap.triangles, 0), provenance.triangles)
console.log(`House hair: four rigid low-poly attachments, valid GLB round-trip; ${provenance.triangles.toLocaleString()} triangles / ${file.byteLength.toLocaleString()} bytes. No donor faces or skeletons.`)
