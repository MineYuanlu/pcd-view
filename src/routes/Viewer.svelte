<script lang="ts">
	import { PCDLoader } from 'three/examples/jsm/loaders/PCDLoader.js';
	import { LoaderBox, Manager, PointCloudManager } from './viewer.svelte';
	import Ctrl from './Ctrl.svelte';
	import {
		Camera as IconCamera,
		CubeTransparent as IconCubeTransparent,
		CursorArrowRays as IconCursorArrowRays
	} from '@steeze-ui/heroicons';
	import { colorMaps } from './colorMap';

	const manager = new Manager();
	const lbox = new LoaderBox();
	const pcm = new PointCloudManager(manager, lbox, '/rmul2025.pcd');
</script>

<div
	class="relative h-screen w-screen"
	bind:clientHeight={manager.viewSize.h}
	bind:clientWidth={manager.viewSize.w}
>
	<canvas class="viewer absolute top-0 left-0 h-full w-full" bind:this={manager.element}></canvas>
	{#if lbox.progress !== undefined}
		<div class="absolute top-0 left-0 flex h-full w-full flex-col items-center justify-center">
			{#if lbox.progress === null}
				<!-- Error -->
				<div class="text-center text-lg text-red-500">无法加载文件</div>
				<div class="text-center text-red-500">{lbox.error}</div>
			{:else if lbox.progress}
				{@const [now, total] = lbox.progress}
				<!-- Progress -->
				<div class="text-center text-lg text-gray-500">正在加载文件</div>
				<div class="relative w-full">
					{#if typeof total === 'number'}
						<div class="absolute top-0 left-0 h-full w-full bg-gray-200">
							<div class="h-full bg-blue-500" style="width: {(now / total) * 100}%;"></div>
						</div>
					{/if}
					<div class="text-center text-gray-500">
						{now} / {total}
						{#if typeof total === 'number'}
							({(now / total) * 100.0}%)
						{/if}
					</div>
				</div>
			{/if}
		</div>
	{/if}
	<!-- 控制项 -->
	<div class="pointer-events-none absolute top-0 right-0 flex h-full flex-col items-end">
		<Ctrl icon={IconCubeTransparent}>
			<h4>点大小</h4>
			<input
				class="w-full"
				type="range"
				min={1e-6}
				max={1}
				step={1e-6}
				bind:value={pcm.point_size}
			/>
			<h4>颜色映射</h4>
			<div class="flex w-full">
				<div class="flex flex-1 flex-col">
					<select class="w-full rounded-md bg-gray-800" bind:value={pcm.colorDim}>
						<option value="">无</option>
						{#each pcm.colorDims as dim}
							<option value={dim}>{dim}</option>
						{/each}
					</select>
				</div>
				<div class="flex flex-1 flex-col">
					<select class="w-full rounded-md bg-gray-800" bind:value={pcm.colorMap}>
						<option value="">无</option>
						{#each Object.keys(colorMaps) as name}
							<option value={name}>{name}</option>
						{/each}
					</select>
				</div>
			</div>
		</Ctrl>
		<Ctrl icon={IconCamera} onopen={() => manager.switchCamera()} />
		<Ctrl icon={IconCursorArrowRays} onclick={() => manager.switchController()} />
	</div>
</div>
