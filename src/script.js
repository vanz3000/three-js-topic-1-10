import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as dat from 'lil-gui'

/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()
const doorColorTexture = textureLoader.load('/textures/door/color.jpg')
const doorAlphaTexture = textureLoader.load('/textures/door/alpha.jpg')
const doorAOTexture = textureLoader.load('/textures/door/ambientOcclusion.jpg')
const doorHeightTexture = textureLoader.load('/textures/door/height.jpg')
const doorNormalTexture = textureLoader.load('/textures/door/normal.jpg')
const doorMetalnessTexture = textureLoader.load('/textures/door/metalness.jpg')
const doorRoughnessTexture = textureLoader.load('/textures/door/roughness.jpg')
const matcapTexture = textureLoader.load('/textures/matcaps/1.png')
const gradientTexture = textureLoader.load('/textures/gradients/3.jpg')

// Optimize toon gradient for sharp steps
gradientTexture.minFilter = THREE.NearestFilter
gradientTexture.magFilter = THREE.NearestFilter
gradientTexture.generateMipmaps = false

/**
 * Materials (start with PBR)
 */
let material = new THREE.MeshStandardMaterial()
material.metalness = 0.45
material.roughness = 0.65
material.map = doorColorTexture
material.aoMap = doorAOTexture
material.aoMapIntensity = 1
material.displacementMap = doorHeightTexture
material.displacementScale = 0.05
material.metalnessMap = doorMetalnessTexture
material.roughnessMap = doorRoughnessTexture
material.normalMap = doorNormalTexture
material.normalScale.set(0.5, 0.5)
material.alphaMap = doorAlphaTexture
material.transparent = true

// Prepare alternates (within topic list)
const materials = {
    Standard: () => {
        const m = new THREE.MeshStandardMaterial()
        m.metalness = 0.45
        m.roughness = 0.65
        m.map = doorColorTexture
        m.aoMap = doorAOTexture; m.aoMapIntensity = 1
        m.displacementMap = doorHeightTexture; m.displacementScale = 0.05
        m.metalnessMap = doorMetalnessTexture; m.roughnessMap = doorRoughnessTexture
        m.normalMap = doorNormalTexture; m.normalScale.set(0.5, 0.5)
        m.alphaMap = doorAlphaTexture; m.transparent = true
        return m
    },
    Basic: () => new THREE.MeshBasicMaterial({ map: doorColorTexture, alphaMap: doorAlphaTexture, transparent: true, side: THREE.DoubleSide }),
    Normal: () => { const m = new THREE.MeshNormalMaterial(); m.flatShading = true; return m },
    Matcap: () => new THREE.MeshMatcapMaterial({ matcap: matcapTexture }),
    Depth: () => new THREE.MeshDepthMaterial(),
    Lambert: () => new THREE.MeshLambertMaterial(),
    Phong: () => new THREE.MeshPhongMaterial({ shininess: 100, specular: new THREE.Color(0x1188ff) }),
    Toon: () => new THREE.MeshToonMaterial({ gradientMap: gradientTexture })
}

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.x = 1
camera.position.y = 1
camera.position.z = 2
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

/**
 * Objects
 */
const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), material)
sphere.position.x = -1.5

const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 100, 100), material)

const torus = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.2, 16, 32), material)
torus.position.x = 1.5

// Duplicate UVs for AO and displacement support
sphere.geometry.setAttribute('uv2', new THREE.BufferAttribute(sphere.geometry.attributes.uv.array, 2))
plane.geometry.setAttribute('uv2', new THREE.BufferAttribute(plane.geometry.attributes.uv.array, 2))
torus.geometry.setAttribute('uv2', new THREE.BufferAttribute(torus.geometry.attributes.uv.array, 2))

scene.add(sphere, plane, torus)

/**
 * Lights (for light-reactive materials)
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
scene.add(ambientLight)
const pointLight = new THREE.PointLight(0xffffff, 0.5)
pointLight.position.set(2, 3, 4)
scene.add(pointLight)

/**
 * Debug UI
 */
const gui = new dat.GUI()

let metalCtrl, roughCtrl, dispCtrl
function rebuildControls() {
    if (metalCtrl) { gui.remove(metalCtrl); metalCtrl = undefined }
    if (roughCtrl) { gui.remove(roughCtrl); roughCtrl = undefined }
    if (dispCtrl) { gui.remove(dispCtrl); dispCtrl = undefined }
    if ('metalness' in material) metalCtrl = gui.add(material, 'metalness').min(0).max(1).step(0.0001)
    if ('roughness' in material) roughCtrl = gui.add(material, 'roughness').min(0).max(1).step(0.0001)
    if ('displacementScale' in material) dispCtrl = gui.add(material, 'displacementScale').min(0).max(0.2).step(0.0001).name('dispScale')
}

rebuildControls()

/**
 * Animate
 */
const clock = new THREE.Clock()

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()

    // Update controls
    controls.update()

    // Rotate objects
    sphere.rotation.y = plane.rotation.y = torus.rotation.y = 0.1 * elapsedTime
    sphere.rotation.x = plane.rotation.x = torus.rotation.x = 0.15 * elapsedTime

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()