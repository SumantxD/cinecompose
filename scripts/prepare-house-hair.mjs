import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { SimplifyModifier } from 'three/examples/jsm/modifiers/SimplifyModifier.js'

const root = path.resolve(process.argv[2] || `${process.env.HOME}/.cache/cine-compose/head-authoring`)
const styles = [
  { id: 'player', file: 'Casual_Male.gltf', fileId: '1rrj82IYNaSWj5ySxR6fW9oojyHFiW7_r' },
  { id: 'mother', file: 'Casual2_Female.gltf', fileId: '1ou-CadwWpR_ita6L96e169IrVUFCqWBN' },
  { id: 'girl', file: 'Casual3_Female.gltf', fileId: '1fjKYtYFGqBsfgCwRxRc3Zp4blfxXFSRu' },
  { id: 'boy', file: 'Ninja_Male_Hair.gltf', fileId: '1EAtWWv16jy0mZc_31sq2OlwOpuEZLbSk' },
]
globalThis.FileReader ??= class { result = null; onloadend = null; async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.() } }
globalThis.ProgressEvent ??= class extends Event { constructor(type, init = {}) { super(type); Object.assign(this, init) } }
const loader = new GLTFLoader(), exporter = new GLTFExporter(), group = new THREE.Group(), metadata = []
group.name = 'house-head-proxies'

for (const style of styles) {
  const sourceName = path.basename(style.file, '.gltf'), source = fs.readFileSync(`${root}/source/${style.file}`)
  const gltf = await loader.parseAsync(source.toString('utf8'), `${root}/source/`)
  gltf.scene.updateMatrixWorld(true)
  const meshes = []
  gltf.scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    if (materials.some(material => material.name === 'Hair')) meshes.push(node)
  })
  assert.equal(meshes.length, 1, `${style.file}: expected one Hair primitive`)
  const sourceMesh = meshes[0]
  let geometry = sourceMesh.geometry.clone()
  if (sourceMesh.isSkinnedMesh) {
    const positions = geometry.attributes.position, normals = geometry.attributes.normal
    const point = new THREE.Vector3(), normal = new THREE.Vector4()
    for (let i = 0; i < positions.count; i++) {
      sourceMesh.getVertexPosition(i, point); positions.setXYZ(i, point.x, point.y, point.z)
      normal.fromBufferAttribute(normals, i); sourceMesh.applyBoneTransform(i, normal)
      const length = Math.hypot(normal.x, normal.y, normal.z) || 1
      normals.setXYZ(i, normal.x / length, normal.y / length, normal.z / length)
    }
  }
  geometry.applyMatrix4(sourceMesh.matrixWorld)
  geometry.deleteAttribute('skinIndex'); geometry.deleteAttribute('skinWeight'); geometry.clearGroups()
  geometry = await new SimplifyModifier().modify(geometry, Math.floor(geometry.attributes.position.count * 0.78))
  geometry.computeVertexNormals(); geometry.computeBoundingBox()
  const before = geometry.boundingBox.getSize(new THREE.Vector3())
  assert(before.toArray().every(value => Number.isFinite(value) && value > 0))
  const bounds = geometry.boundingBox, center = bounds.getCenter(new THREE.Vector3())
  const scale = 0.224 / before.x
  geometry.translate(-center.x, -bounds.max.y, -center.z).scale(scale, scale, scale).translate(0, 0.197, 0)
  geometry.computeBoundingBox(); geometry.computeBoundingSphere()
  const triangles = (geometry.index?.count ?? geometry.attributes.position.count) / 3
  assert(triangles > 20 && triangles < 2000, `${style.file}: hair budget`)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: '#30271f', roughness: 0.88, metalness: 0 }))
  mesh.name = `house_${style.id}_cap`; mesh.castShadow = true; mesh.receiveShadow = true
  group.add(mesh)
  metadata.push({ role: style.id, sourceFile: style.file, sourceFileId: style.fileId, sourceSha256: crypto.createHash('sha256').update(source).digest('hex'), sourceSize: before.toArray(), vertices: geometry.attributes.position.count, triangles, normalizedBounds: { width: 0.224, topY: 0.197 }, simplification: 0.22, materialSelection: 'Hair', omitted: 'Body, head, face, skeleton, animation, source textures and all other materials' })
  console.log(style.id, { vertices: geometry.attributes.position.count, triangles, sourceSize: before.toArray() })
}
assert.equal(group.children.length, 4)
const output = 'public/models/head-proxies/house-hair.glb'
assert(!fs.existsSync(output), 'Use a new proxy version, never overwrite an approved asset')
fs.mkdirSync(path.dirname(output), { recursive: true })
const glb = await exporter.parseAsync(group, { binary: true, onlyVisible: false })
const check = await loader.parseAsync(glb, '')
let vertices = 0, triangles = 0
check.scene.traverse(node => { if (node.isMesh) { vertices += node.geometry.attributes.position.count; triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3 } })
assert.equal(triangles, metadata.reduce((sum, item) => sum + item.triangles, 0))
const provenance = { asset: output, application: 'THE HOUSE THAT CHOOSES film and application, not a standalone stock-asset pack', author: 'Quaternius', pack: 'Ultimate Animated Character Pack', packUrl: 'https://quaternius.com/packs/ultimatedanimatedcharacter.html', sourceFolder: 'https://drive.google.com/drive/folders/1sNi1AfenfPRrvRt5yfaj5QMMd6KKcUJ5?usp=sharing', license: 'QAL-1.0', licenseUrl: 'https://quaternius.com/license.html', licensingNote: 'The pack page also labels this release CC0. Current QAL explicitly permits original/modified assets inside a distributed completed film, game or application, while forbidding redistribution as a standalone stock asset/pack. This file is incorporated into the film application.', construction: 'Extract Hair-material primitives, preserve global source-transform orientation, remove skin bindings, normalize width and top in the existing normalized actor-head coordinates, replace material with rough matte shading.', height: 'The source body/head is discarded. Existing House head sizes, head scales and head poses remain in charge, including the children.', licenseChecked: '2026-11-22', sha256: crypto.createHash('sha256').update(Buffer.from(glb)).digest('hex'), vertices, triangles, styles: metadata, subjectiveArtApproval: false }
fs.writeFileSync(output, Buffer.from(glb))
fs.writeFileSync('public/models/head-proxies/provenance.json', JSON.stringify(provenance, null, 2) + '\n')
fs.copyFileSync(output, `${root}/source/house-hair.glb`, fs.constants.COPYFILE_EXCL)
console.log(JSON.stringify({ output, bytes: Buffer.byteLength(Buffer.from(glb)), vertices, triangles }, null, 2))
