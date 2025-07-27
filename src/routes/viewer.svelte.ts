import { browser, dev } from '$app/environment';
import { untrack } from 'svelte';
import {
	BufferAttribute,
	Camera,
	Color,
	GridHelper,
	InterleavedBufferAttribute,
	Loader,
	Material,
	PerspectiveCamera,
	Points,
	PointsMaterial,
	Scene,
	WebGLRenderer
} from 'three';
import { MapControls, OrbitControls, PCDLoader } from 'three/examples/jsm/Addons.js';
import { colorMaps, type ColorMaps } from './colorMap';

export class Manager {
	public element = $state<HTMLCanvasElement>();
	public viewSize = $state<{ w: number; h: number }>({ w: 0, h: 0 });

	public realScene = new Scene();
	public scene = new Scene();

	public cameraType = $state<'3D' | '2D'>('3D');
	public camera: Camera | undefined;

	public controllerType = $state<'map' | 'orbit'>('orbit');
	public controller: MapControls | OrbitControls | undefined;

	public renderer = $state<WebGLRenderer>();
	constructor({
		camera = '3D',
		controller = 'map',
		alpha = false
	}: {
		camera?: '3D' | '2D';
		controller?: 'map' | 'orbit';
		alpha?: boolean;
	} = {}) {
		this.scene.rotation.set(Math.PI / 2, Math.PI, 0);
		this.realScene.add(this.scene);
		this.cameraType = camera;
		this.controllerType = controller;

		// renderer初始化
		$effect(() => {
			if (!this.element) return;
			const r = (this.renderer = new WebGLRenderer({
				canvas: this.element,
				antialias: true,
				alpha: alpha
			}));
			return () => {
				r.dispose();
				if (this.renderer === r) this.renderer = undefined;
			};
		});

		// camera初始化
		$effect(() => {
			if (!this.element) return;
			if (this.cameraType === '3D') {
				const aspect = this.viewSize.w / this.viewSize.h;
				const camera = new PerspectiveCamera(75, aspect, 0.1, 1000);
				camera.position.z = 5;
				this.camera = camera;
				this.realScene.add(camera);
				return () => {
					this.realScene.remove(camera);
					if (camera === this.camera) this.camera = undefined;
				};
			} else if (this.cameraType === '2D') {
				// TODO: 2D camera
				throw new Error('2D camera not implemented yet');
			} else {
				throw new Error('Invalid camera type:' + this.cameraType);
			}
		});

		// controller初始化
		$effect(() => {
			if (!this.camera || !this.renderer) return;
			const t = this.controllerType;
			if (t === 'map' || t === 'orbit') {
				const c = new (t === 'map' ? MapControls : OrbitControls)(
					this.camera,
					this.renderer.domElement
				);
				if (this.cameraType === '2D') {
					c.minPolarAngle = 0;
					c.maxPolarAngle = 0;
				}
				c.addEventListener('change', () => this.render());
				this.controller = c;
				return () => {
					c.dispose();
					if (c === this.controller) this.controller = undefined;
				};
			} else {
				throw new Error('Invalid controller type:' + t);
			}
		});

		// 自适应渲染尺寸
		$effect(() => {
			if (!this.camera || !this.renderer || !(this.viewSize.h > 0) || !(this.viewSize.w > 0))
				return;
			const pixelRatio = window.devicePixelRatio;
			const w = this.viewSize.w * pixelRatio;
			const h = this.viewSize.h * pixelRatio;
			this.renderer.setSize(w, h, false);
			this.renderer.setPixelRatio(pixelRatio);
			this.render();
		});

		// 基础物体渲染
		$effect(() => {
			if (!this.realScene) return;
			{
				// grid
				const gridHelper = new GridHelper(10, 10);
				gridHelper.position.y = -0.5;
				this.realScene.add(gridHelper);
			}
		});
	}

	public render() {
		console.log('渲染');
		untrack(() => {
			if (!this.renderer || !this.camera) return;
			this.renderer.render(this.realScene, this.camera);
		});
	}

	public switchCamera() {
		if (this.cameraType === '3D') {
			this.cameraType = '2D';
		} else {
			this.cameraType = '3D';
		}
	}
	public switchController() {
		if (this.controllerType === 'orbit') {
			this.controllerType = 'map';
		} else {
			this.controllerType = 'orbit';
		}
	}
}

export class LoaderBox {
	/** 加载进度: undefined表示不在加载中; null表示加载失败; [now,total]之间的数表示加载进度 */
	public progress = $state<[number, number | undefined] | null | undefined>(undefined);
	public error = $state<unknown>();

	private logError: boolean;
	private logProgress: boolean;
	constructor({
		logError = dev,
		logProgress = dev
	}: {
		logError?: boolean;
		logProgress?: boolean;
	} = {}) {
		this.logError = logError;
		this.logProgress = logProgress;
	}

	public load<L extends Loader>(
		loader: L,
		...[data, onLoad, onProgress, onError]: Parameters<L['load']>
	) {
		if (!browser) return; // 非浏览器环境不加载资源
		return loader.load(
			data,
			(ret) => {
				this.progress = undefined;
				this.error = undefined;
				onLoad(ret);
			},
			(p) => {
				this.progress = [p.loaded, p.lengthComputable ? p.total : undefined];
				if (this.logProgress)
					console.log(
						'加载进度:',
						data,
						p.loaded,
						p.total,
						p.lengthComputable ? ((p.loaded / p.total) * 100).toFixed(2) + '%' : undefined
					);
				onProgress?.(p);
			},
			(e) => {
				this.progress = null;
				this.error = e;
				if (this.logError) console.error('无法加载资源:', loader, data, e);
				onError?.(e);
			}
		);
	}
}

type ColorMap = (s: number) => [number, number, number];

export class PointCloudManager {
	public pointCloud = $state<Points>();
	private points = $state.raw<Points>();

	public point_size = $state(0.01);

	private colorDims_ = $state.raw<string[]>([]);
	public colorDim = $state.raw<string>();
	public colorMap = $state.raw<ColorMaps>();
	private readonly parsedCM = $derived.by((): [string, number, ColorMaps] | undefined => {
		let dim = this.colorDim;
		const map = this.colorMap;
		if (!dim || !map) return undefined;
		let idx = 0;
		['x', 'y', 'z'].forEach((d, i) => {
			if (d === dim) {
				idx = i;
				dim = 'position';
			}
		});
		return [dim, idx, map];
	});
	private lastPCM: [string, number] | undefined;

	constructor(manager: Manager, loader: LoaderBox, datapath: string) {
		loader.load(new PCDLoader(), datapath, (points) => {
			this.points = points;
		});
		$effect(() => {
			const points = this.points;
			if (!points) return;

			{
				const dims = [];
				const kPos = 'position';
				const kCol = 'color';
				if (points.geometry.hasAttribute(kPos)) dims.push('x', 'y', 'z');
				Object.keys(points.geometry.attributes)
					.filter((k) => k !== kPos && k !== kCol)
					.map((k) => dims.push(k));
				this.colorDims_ = dims;
			}

			if (this.parsedCM) {
				const [dim, idx, mapName] = this.parsedCM;
				const geo = points.geometry;
				if (
					!this.lastPCM ||
					this.lastPCM[0] !== dim ||
					this.lastPCM[1] !== idx ||
					!geo.hasAttribute('color')
				) {
					const buffer = geo.attributes[dim];
					const minVal = this.reduceBufferAttr(buffer, idx, Math.min);
					const maxVal = this.reduceBufferAttr(buffer, idx, Math.max);
					const count = buffer.count;

					const colors = new Float32Array(count * 3);
					const map = colorMaps[mapName];
					for (let i = 0; i < count; i++) {
						const val = buffer.array[i * buffer.itemSize + idx];
						const s = (val - minVal) / (maxVal - minVal);
						const [r, g, b] = map(s);
						colors[i * 3 + 0] = r;
						colors[i * 3 + 1] = g;
						colors[i * 3 + 2] = b;
					}
					const colorAttr = new BufferAttribute(colors, 3);
					geo.setAttribute('color', colorAttr);
				}
			}
			const material = new PointsMaterial({ vertexColors: !!this.parsedCM, size: this.point_size });
			points.material = material;

			manager.scene.add(points);
			manager.render();
			return () => {
				manager.scene.remove(points);
				material.dispose();
			};
		});
		$effect(() => {
			const points = this.points;
			if (!points) return;
			manager.scene.add(points);
			return () => manager.scene.remove(points);
		});
	}
	private reduceBufferAttr(
		buffer: BufferAttribute | InterleavedBufferAttribute,
		dim: number,
		func: (a: number, b: number) => number,
		defaultVal = 0
	): number {
		if (buffer.itemSize <= dim) throw new Error('dim out of range');
		const arr = buffer.array;
		let val = defaultVal;
		for (let i = dim; i < arr.length; i += buffer.itemSize) val = func(val, arr[i]);
		return val;
	}
	public get colorDims() {
		return this.colorDims_;
	}
}
