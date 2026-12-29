<script lang="ts">
	import { inView } from '$lib/inView';
	import { MediaQuery } from 'svelte/reactivity';
	import CountUp from './CountUp.svelte';

	const sections = [
		{
			title: 'Computer vision tracking',
			tag: 'from game film',
			blurb: 'NBA-style player tracking, pulled from broadcast film.',
			points: [
				'Turns game film into tracking data — every player’s spot on the floor, every frame',
				'Pose models, jersey-number reads, and team colors put a name on every player',
				'Rebuilt to run 9× faster, so a full D1 season can be tracked in the cloud'
			],
			stat: { v: 'x / y', l: 'every player, every frame' }
		},
		{
			title: 'Roster construction',
			tag: 'the flagship',
			blurb: 'NBA front-office process, applied to college rosters.',
			points: [
				'NBA front-office process and predictive analytics, applied to college rosters',
				'Coaches and GMs target the right players for the roster they’re actually building',
				'The tool the programs below run their rosters through'
			],
			stat: { v: 'NBA', l: 'process, college rosters' }
		},
		{
			title: 'Strengths & weaknesses',
			tag: 'team intelligence',
			blurb: 'A season of stats, turned into a to-do list.',
			points: [
				'Analyzes a full season of team stats',
				'Calls out the strengths to lean on and the weaknesses to fix',
				'Built for coaching staffs — answers, not dashboards'
			],
			stat: { v: '+/−', l: 'what to lean on, what to fix' }
		},
		{
			title: 'Frontend redesign',
			tag: 'the new face',
			blurb: 'Rebuilt the entire UI from the ground up.',
			points: [
				'Ground-up redesign of the entire frontend',
				'Modern, polished aesthetic to match the analytics underneath',
				'Every screen on the platform, rebuilt'
			],
			stat: { v: '100%', l: 'of the UI, rebuilt' }
		}
	];

	const dates = 'Mar 2026 – present';

	const programs = [
		{ src: '/logos/houston.svg', alt: 'Houston Cougars' },
		{ src: '/logos/olemiss.svg', alt: 'Ole Miss Rebels' },
		{ src: '/logos/baylor.svg', alt: 'Baylor Bears' },
		{ src: '/logos/okstate.svg', alt: 'Oklahoma State Cowboys' },
		{ src: '/logos/oklahoma.svg', alt: 'Oklahoma Sooners' }
	];

	let wrapEl: HTMLElement | undefined = $state();
	let progress = $state(0);
	// scroll-tied letter draw over the approach: starts as the letter peeks in,
	// hits 1 exactly when the wrap top reaches the viewport top (pin lock-in)
	let drawP = $state(0);
	function onScroll() {
		if (!wrapEl) return;
		const total = wrapEl.offsetHeight - window.innerHeight;
		const r = wrapEl.getBoundingClientRect();
		progress = Math.min(1, Math.max(0, -r.top / total));
		drawP = Math.min(1, Math.max(0, 1 - r.top / (window.innerHeight * 0.7)));
	}
	$effect(() => {
		if (wrapEl) onScroll();
	});
	// the active stat counts up again each time the card comes back on screen
	let onScreen = $state(false);
	$effect(() => {
		if (!wrapEl) return;
		return inView(
			wrapEl,
			() => (onScreen = true),
			() => (onScreen = false),
			0.01
		);
	});
	// mobile gets a 5th scrub step: the programs strip (desktop shows it as a footer)
	const mobile = new MediaQuery('(max-width: 767px)');
	const steps = $derived(sections.length + (mobile.current ? 1 : 0));
	const active = $derived(Math.min(steps - 1, Math.floor(progress * steps)));

	function jumpTo(i: number) {
		if (!wrapEl) return;
		const total = wrapEl.offsetHeight - window.innerHeight;
		window.scrollTo({
			top: wrapEl.offsetTop + (i / steps) * total + 10,
			behavior: 'smooth'
		});
	}

	// the rail line runs dot center to dot center (measured, since row heights vary), and its fill
	// lands on each dot the moment that dot turns active
	let railEl: HTMLElement | undefined = $state();
	let railTop = $state(0);
	let railLen = $state(0);
	$effect(() => {
		const rail = railEl;
		if (!rail) return;
		const measure = () => {
			const dots = rail.querySelectorAll<HTMLElement>('.rail-row .dot');
			if (dots.length < 2) return;
			const center = (d: HTMLElement) => d.offsetTop + d.offsetHeight / 2;
			railTop = center(dots[0]);
			railLen = center(dots[dots.length - 1]) - railTop;
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(rail);
		return () => ro.disconnect();
	});
	const railFill = $derived(Math.min(1, (progress * sections.length) / (sections.length - 1)));
</script>

<svelte:window onscroll={onScroll} />

<!-- pin wrap: panel sticks while scroll scrubs through what got built -->
<div bind:this={wrapEl} class="wrap">
	<div class="pin sticky top-0 flex h-svh items-center">
		<!-- ghost W pins along with the panel -->
		<svg class="ghost" viewBox="0 0 100 110" fill="none" aria-hidden="true">
			<path
				class="draw"
				pathLength="1"
				style="stroke-dashoffset: {1 - drawP}"
				d="M6 6 L24 6 L34 61 L43 22 L57 22 L66 61 L76 6 L94 6 L77 104 L60 104 L50 69 L40 104 L23 104 Z"
			/>
		</svg>

		<div class="panel dock-right relative w-full p-6 md:p-12">
			<div class="grid gap-5 md:grid-cols-[1.1fr_1.6fr] md:gap-10">
				<!-- left: company + section rail -->
				<div>
					<h3
						class="text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.1] font-semibold tracking-[-0.025em]"
					>
						<span class="silver">Wisely Optimize</span>
					</h3>
					<!-- phones: role and dates on one compact line, in place of the row below -->
					<p class="mt-1.5 text-[13px] leading-[1.4] md:hidden">
						Basketball Engineer, part-time · <span class="whitespace-nowrap">{dates}</span>
					</p>
					<p class="mt-3 text-[14px] leading-[1.5] text-[color:var(--text-3)] max-md:mt-2">
						Basketball intelligence for Division 1 programs.
						<!-- phones: the line above already says part-time, and the card is short on height -->
						<span class="max-md:hidden">
							Part-time alongside Zoovu — year-round, deep in the sport.
						</span>
					</p>
					<div class="mt-4 hidden items-baseline gap-3 md:flex">
						<span class="dot-solo"></span>
						<span class="text-[14px] font-medium">Basketball Engineer · part-time</span>
						<span class="ml-auto text-[12px] whitespace-nowrap text-[color:var(--text-4)]">
							{dates}
						</span>
					</div>
					<!-- mobile: the rail collapses to tappable dots + the same progress line -->
					<div class="dots mt-1 md:hidden">
						{#each [...sections.map((s) => s.title), 'Programs on it'] as t, i}
							<button
								class="dot-btn"
								class:active={i === active}
								class:passed={i < active}
								aria-label="{t} ({i + 1} of {steps})"
								aria-current={i === active}
								onclick={() => jumpTo(i)}
							>
								<span class="dot"></span>
							</button>
						{/each}
						<div class="dots-line" style="--p: {progress}" aria-hidden="true"></div>
					</div>
					<div class="rail mt-8" bind:this={railEl}>
						{#each sections as s, i}
							<button
								class="rail-row"
								class:active={i === active}
								class:passed={i < active}
								onclick={() => jumpTo(i)}
							>
								<span class="dot"></span>
								<span class="rail-title">{s.title}</span>
								<span class="rail-dates">{s.tag}</span>
							</button>
						{/each}
						<div
							class="rail-line"
							style="--p: {railFill}; top: {railTop}px; height: {railLen}px"
						></div>
					</div>
					<p class="mt-3 md:mt-6">
						<a
							href="https://wiselyoptimize.com"
							target="_blank"
							rel="noopener"
							class="cta text-[14px]"
						>
							wiselyoptimize.com ›
						</a>
					</p>
				</div>

				<!-- right: active section slide (fixed height — no layout shift) -->
				<div>
					<!-- all slides share one grid cell — the tallest sets the height, so
					     nothing overlaps and there's no layout shift between sections -->
					<div class="slide relative">
						{#each sections as s, i}
							<div class="slide-card" class:active={i === active}>
								<div class="flex items-baseline justify-between gap-4">
									<h4
										class="silver text-[clamp(1.2rem,2.4vw,1.8rem)] font-semibold tracking-[-0.02em]"
									>
										{s.title}
									</h4>
									<span class="text-[12px] whitespace-nowrap text-[color:var(--text-4)]">
										{i + 1} / {steps}
									</span>
								</div>
								<p class="mt-2 text-[15px] text-[color:var(--text-3)]">{s.blurb}</p>
								<div class="mt-4 flex flex-col gap-2.5 md:mt-6 md:gap-3">
									{#each s.points as p, j}
										<div class="point" style="--d: {j * 70}ms">{p}</div>
									{/each}
								</div>
								<div class="stat">
									<span class="stat-v grad-num"
										><CountUp value={s.stat.v} play={onScreen && i === active} /></span
									>
									<span class="stat-l">{s.stat.l}</span>
								</div>
							</div>
						{/each}
						<!-- mobile: programs are the 5th step of the scrub — a full-card logo wall -->
						<div class="slide-card brands-card md:hidden" class:active={active === sections.length}>
							<div class="flex items-baseline justify-between gap-4">
								<h4
									class="silver text-[clamp(1.2rem,2.4vw,1.8rem)] font-semibold tracking-[-0.02em]"
								>
									Some of the programs on it
								</h4>
								<span class="text-[12px] whitespace-nowrap text-[color:var(--text-4)]">
									{steps} / {steps}
								</span>
							</div>
							<p class="mt-2 text-[15px] text-[color:var(--text-3)]">
								Division 1 rosters, built through the platform.
							</p>
							<div class="brand-wall">
								{#each programs as p, j}
									<div class="logo-tile" style="--d: {j * 70}ms">
										<!-- name is shown right below, so the img is decorative -->
										<img src={p.src} alt="" class="logo" loading="lazy" />
										<span class="logo-name">{p.alt}</span>
									</div>
								{/each}
							</div>
						</div>
					</div>
					<!-- desktop: programs inside the card; mobile scrubs to them as the 5th step -->
					<div class="mt-6 hidden border-t pt-5 md:block" style="border-color: var(--line-soft)">
						<div
							class="text-[11px] font-medium tracking-[0.12em] uppercase text-[color:var(--text-4)]"
						>
							Some of the programs on it
						</div>
						<div class="mt-4 flex flex-wrap items-center gap-x-7 gap-y-3">
							{#each programs as p}
								<img src={p.src} alt={p.alt} class="logo h-9 w-auto" loading="lazy" />
							{/each}
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</div>

<style>
	.wrap {
		/* ~25vh of scrub per section — matches the XGen pace */
		height: 200vh;
	}

	.panel {
		background: var(--bg);
		margin-left: max(2rem, 9vw);
		border-radius: 16px 0 0 16px;
		animation: from-right 0.9s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-timeline: view();
		/* entry-based only — cover ranges freeze while the panel is pinned */
		animation-range: entry 20% entry 95%;
	}
	@keyframes from-right {
		from {
			opacity: 0;
			transform: translateX(140px) scale(0.96);
			filter: blur(6px);
		}
		to {
			opacity: 1;
			transform: none;
			filter: blur(0);
		}
	}

	/* ---- ghost W ---- */
	.ghost {
		position: absolute;
		top: 50%;
		left: -2.5rem;
		width: clamp(14rem, 28vw, 24rem);
		transform: translateY(-50%);
		pointer-events: none;
		user-select: none;
	}
	/* dash offset driven by approach scroll (inline style) — fully drawn at lock-in */
	.draw {
		stroke: #ffffff1a;
		stroke-width: 0.55;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
	}

	/* ---- section rail ---- */
	.rail {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-left: 2px;
	}
	.rail-row {
		display: grid;
		grid-template-columns: 14px 1fr;
		grid-template-areas: 'dot title' '. dates';
		align-items: baseline;
		column-gap: 12px;
		padding: 8px 0;
		text-align: left;
		background: none;
		border: none;
		cursor: pointer;
		color: inherit;
	}
	.dot {
		grid-area: dot;
		width: 9px;
		height: 9px;
		border-radius: 999px;
		background: var(--line);
		align-self: center;
		transition:
			background 0.3s,
			box-shadow 0.3s;
		/* positioned so it actually sits above the line */
		position: relative;
		z-index: 1;
	}
	.rail-row.active .dot,
	.dot-btn.active .dot {
		/* solid color under the gradient so the fade to "passed" never turns see-through */
		background: linear-gradient(135deg, var(--accent), var(--accent-2)) var(--accent);
		/* a gap of panel color (masks the line), a crisp tinted ring, then a soft glow */
		box-shadow:
			0 0 0 3px var(--bg),
			0 0 0 4.5px color-mix(in srgb, var(--accent) 55%, var(--bg)),
			0 0 16px 5px color-mix(in srgb, var(--accent) 40%, transparent);
	}
	.rail-row.passed .dot,
	.dot-btn.passed .dot {
		/* mixed toward the panel, not transparent, so the line doesn't show through */
		background: color-mix(in srgb, var(--accent) 67%, var(--bg));
	}
	.rail-title {
		grid-area: title;
		font-size: 14px;
		font-weight: 500;
		color: var(--text-3);
		transition: color 0.3s;
	}
	.rail-row.active .rail-title {
		color: var(--text);
	}
	.rail-dates {
		grid-area: dates;
		font-size: 11.5px;
		color: var(--text-4);
	}
	.rail-line {
		position: absolute;
		/* centered under the dots: 2px rail padding + half the 9px dot, less half the line */
		left: 5.75px;
		width: 1.5px;
		background: var(--line);
		z-index: 0;
	}
	/* the docked edge: a 4px bar of the accent gradient (a box-shadow can't take one) */
	.panel::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		right: 0;
		width: 4px;
		background: linear-gradient(180deg, var(--accent), var(--accent-2));
		pointer-events: none;
	}
	.rail-line::after {
		content: '';
		position: absolute;
		inset: 0;
		transform-origin: top;
		transform: scaleY(var(--p, 0));
		background: linear-gradient(180deg, var(--accent), var(--accent-2));
	}

	/* ---- slide ---- */
	.slide {
		/* all cards stacked in one grid cell — tallest sets the height */
		display: grid;
	}
	.slide-card {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		opacity: 0;
		visibility: hidden;
		transform: translateY(14px);
		pointer-events: none;
		transition:
			opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1),
			transform 0.45s cubic-bezier(0.16, 1, 0.3, 1),
			visibility 0.45s;
	}
	.slide-card.active {
		opacity: 1;
		visibility: visible;
		transform: none;
		pointer-events: auto;
	}
	/* the logo wall — the 5th mobile step has little content, so the program
	   logos go big and spread through the card instead of leaving dead space */
	/* the logo wall — uniform tiles (echoing the point cards) so different logo
	   aspect ratios read at the same visual weight, filling the card's height */
	.brand-wall {
		flex: 1;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin-top: 1rem;
	}
	.logo-tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		padding: 0.9rem 0.6rem;
		background: linear-gradient(180deg, #18181b 0%, #121214 60%);
		border: 1px solid #ffffff0f;
		box-shadow:
			inset 0 1px 0 #ffffff12,
			0 1px 2px #00000066;
		border-radius: 8px;
		opacity: 0;
		transform: translateY(14px);
		transition:
			opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
			transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.logo-tile:last-child {
		/* 5th tile sits alone on the bottom row — centered, same width as the others */
		grid-column: 1 / -1;
		justify-self: center;
		width: calc(50% - 5px);
	}
	.logo-tile img {
		height: 2.6rem;
		width: 100%;
		object-fit: contain;
	}
	.logo-name {
		font-size: 11.5px;
		line-height: 1.2;
		text-align: center;
		color: var(--text-4);
	}
	.slide-card.active .logo-tile {
		opacity: 1;
		transform: none;
		transition-delay: var(--d, 0ms);
	}

	.slide-card .stat {
		/* anchored to the card bottom — same spot on every slide, the slack sits
		   between points and stat instead of stretching below the card */
		margin-top: auto;
		padding-top: 1.25rem;
	}
	.point {
		display: flex;
		align-items: center;
		min-height: 62px;
		padding: 10px 14px;
		background: linear-gradient(180deg, #18181b 0%, #121214 60%);
		border: 1px solid #ffffff0f;
		box-shadow:
			inset 0 1px 0 #ffffff12,
			0 1px 2px #00000066;
		border-radius: 8px;
		font-size: 14px;
		line-height: 1.45;
		color: var(--text-2);
		opacity: 0;
		transform: translateY(14px);
		transition:
			opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
			transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.slide-card.active .point {
		opacity: 1;
		transform: none;
		transition-delay: var(--d, 0ms);
	}

	/* ---- mobile dots (the rail, collapsed) ---- */
	.dots {
		position: relative;
		display: flex;
		max-width: 15rem;
	}
	@media (min-width: 768px) {
		.dots,
		.brands-card {
			/* component display:flex would beat the md:hidden utility */
			display: none;
		}
	}
	.dot-btn {
		position: relative;
		z-index: 1;
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 44px; /* touch target */
		padding: 0;
		background: none;
		border: none;
		cursor: pointer;
	}
	.dots-line {
		/* ponytail: 5 dots → first/last centers at 10% / 90%; recompute if count changes */
		position: absolute;
		left: 10%;
		right: 10%;
		top: 50%;
		height: 1.5px;
		margin-top: -0.75px;
		background: var(--line);
	}
	.dots-line::after {
		content: '';
		position: absolute;
		inset: 0;
		transform-origin: left;
		transform: scaleX(var(--p, 0));
		background: var(--accent-grad);
	}

	@media (max-width: 767px) {
		/* fit the pinned panel inside a phone viewport: rail → dots, tighter panel,
		   pin content clears the sticky nav. The pin always allows internal scroll —
		   invisible when the card fits, and larger accessibility text sizes can never
		   clip content. view() entrance is off (the pin becomes the scroll root). */
		.rail {
			display: none;
		}
		.pin {
			padding-top: 3rem;
			align-items: safe center;
			overflow: hidden auto;
		}
		.panel {
			animation: none;
			margin-left: 1rem;
			padding: 1.2rem 1.3rem;
		}
		.point {
			min-height: 0;
			padding: 9px 12px;
		}
		.stat-v {
			font-size: 26px;
		}
		.wrap {
			/* 5 steps instead of 4 — scrub distance is height - 100vh, so
			   225vh keeps the same ~25vh per step */
			height: 225vh;
		}
	}
	/* short md+ viewports (landscape phones): same internal-scroll safety net */
	@media (min-width: 768px) and (max-height: 620px) {
		.pin {
			align-items: safe center;
			overflow: hidden auto;
		}
		.panel {
			animation: none;
			padding: 1.25rem 1.5rem;
		}
	}

	.stat {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}
	.stat-v {
		font-size: 38px;
		line-height: 1;
		font-weight: 600;
		letter-spacing: -0.03em;
		/* room for descenders: the gradient only paints inside the box */
		padding-bottom: 0.12em;
		margin-bottom: -0.12em;
	}
	.stat-l {
		font-size: 14px;
		color: var(--text-3);
	}

	.logo {
		/* dark crimson/green marks need a nudge against the near-black panel */
		filter: brightness(1.15);
	}
	.dot-solo {
		width: 6px;
		height: 6px;
		border-radius: 999px;
		background: var(--accent);
		align-self: center;
		flex-shrink: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.panel {
			animation: none;
		}
		.slide-card,
		.point,
		.logo-tile {
			transition: none;
		}
		.draw {
			/* beats the inline scroll-driven offset */
			stroke-dashoffset: 0 !important;
		}
	}
</style>
