<script lang="ts">
	import { XMark } from '@steeze-ui/heroicons';
	import { Icon, type IconSource } from '@steeze-ui/svelte-icon';
	import type { Snippet } from 'svelte';

	let {
		expand = $bindable(false),

		icon,
		onopen = () => (expand = true),

		title,
		children,
		onclose = () => (expand = false),

		onclick
	}: {
		expand?: boolean;

		/** 在非展开状态时是否显示图标 */
		icon?: IconSource | false | null;
		onopen?: (() => void) | null;

		title?: string | number;
		children?: Snippet;
		onclose?: (() => void) | null;

		onclick?: (() => void) | null;
	} = $props();
</script>

{#if expand}
	<div
		class="m-2 flex flex-col overflow-hidden rounded-md text-white opacity-95"
		style:pointer-events="all"
	>
		<div
			class="flex w-full items-center justify-between p-2"
			style="background-color:rgb(39, 39, 43);"
		>
			<span class="flex-1">{title ?? ''}</span>
			<Icon class="size-5 cursor-pointer" onclick={onclose} src={XMark} />
		</div>
		{#if children}
			<div
				class="h-80 max-h-80 w-80 flex-1 overflow-auto p-2 text-sm"
				style="background-color: rgb(18, 18, 23);"
			>
				{@render children()}
			</div>
		{/if}
	</div>
{:else if icon}
	<button
		class={[
			'm-2 size-9 cursor-pointer rounded-md bg-gray-700 p-2 text-white',
			expand ? 'hidden' : undefined
		]}
		onclick={onclick ?? onopen}
		style:pointer-events="all"
	>
		<Icon src={icon} class="size-5" />
	</button>
{/if}
