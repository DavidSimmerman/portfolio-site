<script lang="ts">
	import './layout.css';
	import { onDestroy } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { fade } from 'svelte/transition';

	let { children } = $props();

	const navLinks = [
		{ label: 'Work', href: '/#work' },
		{ label: 'Skills', href: '/#skills' },
		{ label: 'Projects', href: '/#projects' },
		{ label: 'About', href: '/#about' },
		{ label: 'Contact', href: '/#contact' }
	];

	let menuOpen = $state(false);
	let burger: HTMLButtonElement;
	let active = $state('');

	// highlight the section currently in the middle band of the viewport. The dot
	// sticks to the last section entered (no flicker between sections); the hero is
	// observed too so scrolling back to the top clears it instead of it stuck on Work.
	// Re-observed after every navigation: the layout outlives the page, so leaving for
	// /resume and coming back rebuilds the sections, and an observer set up once would
	// keep watching the old, detached ones (the dot then never moves again).
	let io: IntersectionObserver | undefined;
	afterNavigate(() => {
		io?.disconnect();
		active = '';
		if (typeof IntersectionObserver === 'undefined') return;
		io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting) active = e.target.id === 'hero' ? '' : e.target.id;
				}
			},
			{ rootMargin: '-40% 0px -55% 0px' }
		);
		for (const id of [...navLinks.map((l) => l.href.slice(2)), 'hero']) {
			const el = document.getElementById(id);
			if (el) io.observe(el);
		}
	});
	onDestroy(() => io?.disconnect());

	// html.settled (layout.css) turns on smooth scrolling and scroll anchoring. It's off while
	// SvelteKit restores a scroll position — on reload it's simply not on yet, and back/forward
	// drops it — so you land exactly where you were instead of watching the page scroll there.
	// Links to a section (/#work etc.) keep it, so they still glide.
	beforeNavigate((nav) => {
		closeMenu();
		if (nav.type === 'popstate' || (nav.type === 'link' && !nav.to?.url.hash))
			document.documentElement.classList.remove('settled');
	});
	afterNavigate(async () => {
		// wait for the web fonts too: until they load, some text wraps onto fewer lines and the
		// page is shorter (see the padding note in layout.css)
		await document.fonts.ready;
		// two frames: past SvelteKit's scrollTo and the first paint at the restored position
		requestAnimationFrame(() =>
			requestAnimationFrame(() => document.documentElement.classList.add('settled'))
		);
	});

	// no page scroll behind the mobile menu
	$effect(() => {
		document.documentElement.classList.toggle('overflow-hidden', menuOpen);
		return () => document.documentElement.classList.remove('overflow-hidden');
	});

	// unlock synchronously so the anchor jump isn't swallowed by the scroll lock
	// (the $effect above runs on a microtask — after the browser's default nav)
	function closeMenu() {
		menuOpen = false;
		document.documentElement.classList.remove('overflow-hidden');
	}

	// the menu only exists below md: widening past it (rotating a phone) has to unlock the page too
	$effect(() => {
		const wide = window.matchMedia('(min-width: 768px)');
		wide.addEventListener('change', closeMenu);
		return () => wide.removeEventListener('change', closeMenu);
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !menuOpen) return;
		closeMenu();
		burger.focus();
	}
</script>

<svelte:head>
	<!-- silver DS over the blue→cyan underline: SVG for modern browsers, .ico for the ones
	     (and crawlers) that only ask for /favicon.ico, full-bleed PNG for iOS home screens -->
	<link rel="icon" href="/favicon.ico" sizes="32x32" />
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<title>David Simmerman — Software Engineer</title>
	<meta
		name="description"
		content="Software engineer. AI platforms, basketball analytics, and one animatronic fish."
	/>
	<!-- link previews (Slack/iMessage/LinkedIn) -->
	<meta property="og:type" content="website" />
	<meta property="og:title" content="David Simmerman — Software Engineer" />
	<meta
		property="og:description"
		content="Software engineer. AI platforms, basketball analytics, and one animatronic fish."
	/>
	<meta property="og:url" content="https://simmerman.tech" />
	<!-- animated where the app plays GIFs (Discord, Slack, Telegram); the rest show frame one,
	     which is the finished card. Regenerate with `node scripts/og.mjs` -->
	<meta property="og:image" content="https://simmerman.tech/images/og.gif" />
	<meta property="og:image:type" content="image/gif" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<!-- popstate: going back between sections of one page (/#work → /) never reaches beforeNavigate -->
<svelte:window {onkeydown} onpopstate={closeMenu} />

<div class="grain pointer-events-none fixed inset-0 z-50" aria-hidden="true"></div>

<nav
	class="sticky top-0 z-40 border-b border-white/[0.06] backdrop-blur-xl"
	style="background: color-mix(in srgb, var(--bg) 65%, transparent)"
>
	<div
		class="relative flex items-center justify-between px-6 py-3.5 text-[12px] md:justify-center md:gap-9"
	>
		<a href="/" class="font-semibold tracking-tight" onclick={closeMenu}>David Simmerman</a>
		{#each navLinks as l}
			<a
				href={l.href}
				class="nav-link hidden md:inline"
				class:is-active={active === l.href.slice(2)}
			>
				{l.label}
			</a>
		{/each}
		<a href="/resume" class="cta hidden font-semibold md:inline">Resume</a>
		<button
			bind:this={burger}
			class="burger -mr-2 md:hidden"
			aria-expanded={menuOpen}
			aria-label={menuOpen ? 'Close menu' : 'Open menu'}
			onclick={() => (menuOpen = !menuOpen)}
		>
			<span></span>
			<span></span>
		</button>
	</div>
	<div class="scroll-progress" aria-hidden="true"></div>
</nav>

{#if menuOpen}
	<div
		class="m-overlay fixed inset-0 z-30 flex flex-col overflow-y-auto px-8 md:hidden"
		transition:fade={{ duration: 180 }}
	>
		{#each [...navLinks, { label: 'Resume', href: '/resume' }] as l, i}
			<a href={l.href} class="m-link" style="--i: {i}" onclick={closeMenu}>
				{l.label}
			</a>
		{/each}
	</div>
{/if}

<!-- inert: Tab and screen readers stay out of the page while the menu covers it -->
<div class="contents" inert={menuOpen}>
	{@render children()}
</div>

<style>
	.nav-link {
		color: var(--text-2);
		transition: color 0.25s;
	}
	.nav-link:hover {
		color: var(--text);
	}
	.nav-link.is-active {
		color: var(--text);
	}
	/* a small accent tick under the active section's link */
	.nav-link {
		position: relative;
	}
	.nav-link::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: -6px;
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: var(--accent);
		translate: -50% 0;
		opacity: 0;
		transition: opacity 0.25s;
	}
	.nav-link.is-active::after {
		opacity: 1;
	}

	/* reading-progress hairline (scroll-driven; simply absent elsewhere) */
	.scroll-progress {
		position: absolute;
		inset: auto 0 -1px 0;
		height: 1px;
		background: var(--accent-grad);
		transform-origin: left;
		transform: scaleX(0);
	}
	@supports (animation-timeline: scroll()) {
		.scroll-progress {
			animation: progress-grow linear both;
			animation-timeline: scroll();
		}
	}
	@keyframes progress-grow {
		from {
			transform: scaleX(0);
		}
		to {
			transform: scaleX(1);
		}
	}

	/* hamburger — two lines that fold into an X */
	.burger {
		display: flex;
		flex-direction: column;
		gap: 5px;
		padding: 10px 8px;
		cursor: pointer;
	}
	@media (min-width: 768px) {
		.burger {
			/* component display:flex would beat the md:hidden utility */
			display: none;
		}
	}
	.burger span {
		width: 18px;
		height: 1.5px;
		background: var(--text);
		transition:
			rotate 0.3s cubic-bezier(0.16, 1, 0.3, 1),
			translate 0.3s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.burger[aria-expanded='true'] span:first-child {
		translate: 0 3.25px;
		rotate: 45deg;
	}
	.burger[aria-expanded='true'] span:last-child {
		translate: 0 -3.25px;
		rotate: -45deg;
	}

	/* mobile menu — frosted, links rise in with a stagger */
	.m-overlay {
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		backdrop-filter: blur(24px);
		-webkit-backdrop-filter: blur(24px);
		/* the nav sits on top of the overlay: start, and scroll focused links, below it */
		padding-top: var(--nav-h);
		scroll-padding-top: var(--nav-h);
	}
	/* centered while the links fit; on a short screen the margins drop to 0 and the list
	   scrolls from the top (justify-content: center would push the first links out of reach) */
	.m-link:first-child {
		margin-top: auto;
	}
	.m-link:last-child {
		margin-bottom: auto;
	}
	.m-link {
		padding: 0.55rem 0;
		font-size: 2.4rem;
		font-weight: 600;
		letter-spacing: -0.03em;
		opacity: 0;
		translate: 0 18px;
		animation: m-in 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
		animation-delay: calc(var(--i, 0) * 55ms);
	}
	@keyframes m-in {
		to {
			opacity: 1;
			translate: 0 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.m-link {
			animation-duration: 0.01s;
			animation-delay: 0s;
		}
	}
</style>
