import { expect, test } from '@playwright/test';

test('home page renders hero, sections, and working links', async ({ page }) => {
	await page.goto('/');

	// hero
	await expect(page.locator('h1')).toContainText('David');
	await expect(page.locator('h1')).toContainText('Simmerman');

	// nav
	const nav = page.locator('nav');
	await expect(nav.getByText('Resume')).toBeVisible();

	// section anchors exist
	for (const id of ['work', 'skills', 'projects', 'about', 'contact']) {
		await expect(page.locator(`#${id}`)).toHaveCount(1);
	}

	// key external links
	await expect(page.getByRole('link', { name: /wiselyoptimize\.com/ })).toHaveAttribute(
		'href',
		'https://wiselyoptimize.com'
	);
	await expect(page.locator('#contact').getByRole('link', { name: /GitHub/ })).toHaveAttribute(
		'href',
		'https://github.com/DavidSimmerman'
	);

	// real screenshots load (no broken images)
	const cbbShot = page.locator('img[src="/images/shot-cbb.png"]');
	await cbbShot.scrollIntoViewIfNeeded();
	await expect(cbbShot).toBeVisible();
	await expect
		.poll(() => cbbShot.evaluate((el: HTMLImageElement) => el.naturalWidth))
		.toBeGreaterThan(0);
});

test('narrow phones: the whole last name shows, and contact links stay on one line', async ({
	page
}) => {
	await page.goto('/');
	const line = page.locator('h1 .rise').nth(1);
	const name = line.locator('.silver');

	for (const width of [280, 320, 344, 360, 390]) {
		await page.setViewportSize({ width, height: 700 });
		await expect(page.locator('html')).toHaveClass(/settled/);

		// the name ends inside its own line, so nothing is left over to cut off
		const spare = await line.evaluate(
			(el) => el.getBoundingClientRect().right - el.firstElementChild!.getBoundingClientRect().right
		);
		expect(spare, `room after the name at ${width}px`).toBeGreaterThanOrEqual(0);

		// ordinary phones keep the full-size name
		if (width >= 360) await expect(name).toHaveCSS('font-size', '54.4px');

		// each contact link is one line of text, arrow included, and on screen
		for (const link of await page.locator('#contact .cta').all()) {
			const box = (await link.boundingBox())!;
			expect(box.height, `contact link height at ${width}px`).toBeLessThan(30);
			expect(box.x + box.width).toBeLessThanOrEqual(width);
		}
	}

	// a letter that pokes past the line is still painted once the entrance animation ends
	await line.evaluate((el) => ((el as HTMLElement).style.width = '270px'));
	await line.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
	const box = (await line.boundingBox())!;
	const past = { x: box.x + box.width, y: box.y, width: 10, height: box.height };
	const painted = await page.screenshot({ clip: past });
	await name.evaluate((el) => (el.style.visibility = 'hidden'));
	expect(painted.equals(await page.screenshot({ clip: past }))).toBe(false);
});

test('other-projects gallery shows every project with its links', async ({ page }) => {
	await page.goto('/');

	// one card per project, each with a GitHub link
	const cards = page.locator('.gallery article');
	expect(await cards.count()).toBeGreaterThanOrEqual(5);
	for (const name of ['Bid War', 'Movie SZN', 'Discovery', 'Giddey']) {
		const card = cards.filter({ hasText: name }).first();
		await expect(card.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', /github\.com/);
	}

	// the next arrow scrolls the rail; previous starts disabled
	await page.setViewportSize({ width: 1440, height: 900 });
	const rail = page.locator('.gallery');
	await rail.scrollIntoViewIfNeeded();
	await expect(page.getByRole('button', { name: 'Previous project' })).toBeDisabled();
	await page.getByRole('button', { name: 'Next project' }).click();
	await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
});

test('about section has posey gallery and resume-style work entries', async ({ page }) => {
	await page.goto('/');

	// both employers, no personal projects in work band
	const work = page.locator('#work');
	await expect(work).toContainText('Wisely Optimize');
	await expect(work).toContainText('XGen AI');
	await expect(work).not.toContainText('CBB Composite');

	// posey gallery photos (scoped — review cards are figures too, and load flakily)
	const gallery = page.locator('.stage figure');
	expect(await gallery.count()).toBe(5);
});

test('skills section lists all six groups below work', async ({ page }) => {
	await page.goto('/');

	const skills = page.locator('#skills');
	for (const group of [
		'AI & vision',
		'Frontend & mobile',
		'Backend & data',
		'Testing & code quality',
		'Hardware & self-hosting',
		'Beyond the code'
	]) {
		await expect(skills).toContainText(group);
	}

	// sits directly after the work band
	const order = await page.evaluate(() => {
		const work = document.getElementById('work');
		const skills = document.getElementById('skills');
		return !!(
			work &&
			skills &&
			work.compareDocumentPosition(skills) & Node.DOCUMENT_POSITION_FOLLOWING
		);
	});
	expect(order).toBe(true);
});

for (const [width, height] of [
	[667, 375],
	[844, 340],
	[568, 320]
]) {
	test(`skills appear on a phone held sideways, ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');

		const rows = page.locator('#skills .row');
		await expect(rows).toHaveCount(6);
		// the rows fade out once the script takes over, so wait until the last one has
		await expect(rows.last()).toHaveCSS('opacity', '0');

		for (const row of await rows.all()) {
			await row.scrollIntoViewIfNeeded();
			await expect(row).toHaveCSS('opacity', '1');
		}
	});

	test(`skills appear when the menu jumps there, ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/#skills');
		await expect(page.locator('#skills .wrap')).toHaveClass(/anim-ready/);
		await page.waitForTimeout(1000); // the rows take a moment to fade out once hidden

		// any row already on screen can be read (stacked, the rows start further down)
		for (const row of await page.locator('#skills .row').all()) {
			const top = await row.evaluate((el) => el.getBoundingClientRect().top);
			if (top < height) await expect(row).toHaveCSS('opacity', '1');
		}
	});
}

for (const [width, height] of [
	[390, 844],
	[390, 664],
	[320, 568],
	[667, 375],
	[568, 320],
	[844, 340],
	[1440, 900]
]) {
	test(`the skills stack opens on screen, not below it, ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		await expect(page.locator('#skills .row').last()).toHaveCSS('opacity', '0');

		// scroll down in small steps until the layers start to part
		const at = await page.evaluate(async () => {
			const block = document.querySelector('#skills .wrap')!;
			const scene = block.querySelector('.scene')!;
			const gap = () => getComputedStyle(block.querySelector('.slab')!).getPropertyValue('--gap');
			const closed = gap();
			const top = block.getBoundingClientRect().top + window.scrollY - window.innerHeight;
			for (let y = 0; y < block.clientHeight; y += 10) {
				window.scrollTo({ top: top + y, behavior: 'instant' });
				await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
				if (gap() !== closed) {
					const box = scene.getBoundingClientRect();
					return { top: box.top, bottom: box.bottom };
				}
			}
			return null;
		});
		expect(at, 'the stack opens').not.toBeNull();
		expect(at!.top).toBeLessThanOrEqual(height);
		// stacked above the rows, all of it is in view, clear of the nav
		if (width < 768) {
			expect(at!.top).toBeGreaterThan(57);
			expect(at!.bottom).toBeLessThanOrEqual(height);
		}
	});
}

test('climb to director matches the job dates in the story and skills', async ({ page }) => {
	await page.goto('/');

	// Nov 2020 to Feb 2023, as the work section says
	const milestone = page.locator('.ms').filter({ hasText: 'Developer to director' });
	await expect(milestone.locator('.sr-only')).toHaveText('2 years');
	await expect(milestone).toContainText('director in just over two years');
	await expect(page.locator('#skills').getByText('Team leadership')).toHaveAttribute(
		'title',
		'dev to director in just over two years'
	);

	// the number people see counts up to the same figure
	await milestone.scrollIntoViewIfNeeded();
	await page.evaluate(() => {
		const wrap = document.querySelector('.story-wrap') as HTMLElement;
		const top = wrap.getBoundingClientRect().top + window.scrollY;
		window.scrollTo(0, top + wrap.offsetHeight - window.innerHeight);
	});
	await expect(milestone.locator('.ms-num > span').first()).toHaveText('2');
});

test('accent token is applied from layout.css', async ({ page }) => {
	await page.goto('/');
	const accent = await page.evaluate(() =>
		getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
	);
	expect(accent).toBe('#0a84ff');
});

test('mobile menu opens, navigates, and closes', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');

	const burger = page.getByRole('button', { name: 'Open menu' });
	await expect(burger).toBeVisible();
	await burger.click();

	const overlay = page.locator('.m-overlay');
	await expect(overlay).toBeVisible();
	for (const label of ['Work', 'Skills', 'Projects', 'About', 'Contact', 'Resume']) {
		await expect(overlay.getByRole('link', { name: label })).toBeVisible();
	}

	await overlay.getByRole('link', { name: 'Contact' }).click();
	await expect(overlay).toBeHidden();
	await expect(page.locator('#contact')).toBeInViewport();
});

test('mobile menu closes when the logo or Back changes the page', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 664 });
	const overlay = page.locator('.m-overlay');
	const html = page.locator('html');
	const burger = page.locator('.burger');
	const logo = page.locator('nav').getByRole('link', { name: 'David Simmerman' });

	// the logo, from another page
	await page.goto('/resume');
	await burger.click();
	await expect(overlay).toBeVisible();
	await logo.click();
	await expect(page).toHaveURL('/');
	await expect(overlay).toBeHidden();
	await expect(html).not.toHaveClass(/overflow-hidden/);

	// the logo, already on that page
	await burger.click();
	await expect(overlay).toBeVisible();
	await logo.click();
	await expect(overlay).toBeHidden();

	// Back to another page
	await burger.click();
	await overlay.getByRole('link', { name: 'Resume' }).click();
	await expect(page).toHaveURL('/resume');
	await expect(overlay).toBeHidden();
	await burger.click();
	await expect(overlay).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL('/');
	await expect(overlay).toBeHidden();
	await expect(html).not.toHaveClass(/overflow-hidden/);

	// Back to another section of the same page (SvelteKit doesn't count it as a navigation)
	await burger.click();
	await overlay.getByRole('link', { name: 'Contact' }).click();
	await expect(page).toHaveURL('/#contact');
	await expect(overlay).toBeHidden();
	await burger.click();
	await expect(overlay).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL('/');
	await expect(overlay).toBeHidden();
});

test('widening the window past the mobile menu unlocks the page', async ({ page }) => {
	await page.setViewportSize({ width: 700, height: 900 });
	await page.goto('/');
	await page.locator('.burger').click();
	await expect(page.locator('.m-overlay')).toBeVisible();

	await page.setViewportSize({ width: 900, height: 700 });
	await expect(page.locator('html')).not.toHaveClass(/overflow-hidden/);
	await page.mouse.move(450, 350);
	await page.mouse.wheel(0, 600);
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('mobile menu on a short landscape screen: every link can be reached', async ({ page }) => {
	await page.setViewportSize({ width: 667, height: 375 });
	await page.goto('/');
	await page.locator('.burger').click();

	const overlay = page.locator('.m-overlay');
	const work = overlay.getByRole('link', { name: 'Work' });
	const resume = overlay.getByRole('link', { name: 'Resume' });
	const navBottom = await page
		.locator('nav')
		.evaluate((el) => Math.floor(el.getBoundingClientRect().bottom));

	// the first link starts clear of the nav (polled: the links rise into place)
	await expect.poll(async () => (await work.boundingBox())!.y).toBeGreaterThanOrEqual(navBottom);

	// and the list scrolls down to the last one
	await page.mouse.move(333, 250);
	await page.mouse.wheel(0, 600);
	await expect(resume).toBeInViewport({ ratio: 1 });
	await resume.click();
	await expect(page).toHaveURL('/resume');
});

test('mobile menu keeps keyboard focus off the page behind it', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const burger = page.locator('.burger');
	await burger.click();

	const overlay = page.locator('.m-overlay');
	await expect(overlay).toBeVisible();
	const behind = () =>
		page.evaluate(() => {
			const el = document.activeElement;
			return !!el && el !== document.body && !el.closest('nav, .m-overlay');
		});
	for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
	await expect(overlay.getByRole('link', { name: 'Resume' })).toBeFocused();
	await page.keyboard.press('Tab');
	expect(await behind()).toBe(false);

	// Escape hands focus back to the button that opened it, and the page is usable again
	await page.keyboard.press('Escape');
	await expect(overlay).toBeHidden();
	await expect(burger).toBeFocused();
	await page.keyboard.press('Tab');
	expect(await behind()).toBe(true);
});

test('work section mobile: pinned scrub, dots indicator, no overlap', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');

	const wrap = page.locator('#work .wrap').first();
	await wrap.scrollIntoViewIfNeeded();

	// rail collapses to the dots indicator on mobile
	await expect(wrap.locator('.dots')).toBeVisible();
	await expect(wrap.locator('.rail')).toBeHidden();

	const scrollToProgress = (frac: number) =>
		page.evaluate((f) => {
			const w = document.querySelector('#work .wrap') as HTMLElement;
			const total = w.offsetHeight - window.innerHeight;
			window.scrollTo(0, w.offsetTop + f * total + 10);
		}, frac);

	// mobile scrub has 5 steps: 4 roles + the brands strip as the finale
	await expect(wrap.locator('.dot-btn')).toHaveCount(5);
	await scrollToProgress(0);
	await expect(wrap.locator('.slide-card').first()).toHaveClass(/active/);
	await scrollToProgress(0.9);
	await expect(wrap.locator('.slide-card').nth(4)).toHaveClass(/active/);
	await expect(wrap.locator('.slide-card').nth(4)).toContainText('In production for');
	await expect(wrap.locator('.dot-btn').nth(4)).toHaveClass(/active/);

	// tapping a dot jumps back to that slide
	await wrap.locator('.dot-btn').first().click();
	await expect(wrap.locator('.slide-card').first()).toHaveClass(/active/);

	// while pinned, the card sits fully on screen — clear of the nav, with breathing
	// room at the bottom (brands are a scrub step on mobile, not a pinned footer)
	await scrollToProgress(0.5);
	const fit = await wrap.evaluate((w) => {
		const p = w.querySelector('.panel')!.getBoundingClientRect();
		return { top: p.top, bottom: p.bottom, vh: window.innerHeight };
	});
	expect(fit.top).toBeGreaterThan(40);
	expect(fit.bottom).toBeLessThan(fit.vh);

	// the Wisely role line is trimmed on mobile
	await expect(page.locator('#work .dot-solo')).toBeHidden();

	// nothing overflows sideways
	expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(
		0
	);
});

test('work section mobile: every job shows when it was held, and the card still fits', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await page.goto('/');

	const xgen = page.locator('#work .wrap').first();
	const jobs = [
		['Integrations Developer', 'Nov 2020 – 2022'],
		['VP of Integrations', '2022 – Feb 2023'],
		['Director of Frontend Development', 'Feb 2023 – May 2026'],
		['Senior Software Engineer · Zoovu', 'May 2026 – present']
	];
	for (const [i, [title, dates]] of jobs.entries()) {
		await xgen.evaluate((w, step) => {
			const total = (w as HTMLElement).offsetHeight - window.innerHeight;
			const top = w.getBoundingClientRect().top + window.scrollY;
			window.scrollTo(0, top + ((step + 0.5) / 5) * total);
		}, i);
		const slide = xgen.locator('.slide-card').nth(i);
		await expect(slide).toHaveClass(/active/);
		await expect(slide.getByRole('heading', { name: title })).toBeInViewport({ ratio: 1 });
		await expect(slide.getByText(dates, { exact: true })).toBeInViewport({ ratio: 1 });
	}

	// the dates must not push the pinned card past the screen
	const overflow = await xgen
		.locator('.pin')
		.evaluate((pin) => pin.scrollHeight - pin.clientHeight);
	expect(overflow).toBe(0);

	// Wisely is one job, so its role and dates sit under the company name
	const wisely = page.locator('#work .wrap').nth(1);
	await wisely.scrollIntoViewIfNeeded();
	await expect(
		wisely.getByText('Basketball Engineer, part-time · Mar 2026 – present')
	).toBeVisible();
});

test('work section desktop keeps the role rail', async ({ page }) => {
	await page.goto('/');
	const wrap = page.locator('#work .wrap').first();
	await wrap.scrollIntoViewIfNeeded();
	await expect(wrap.locator('.rail')).toBeVisible();
	await expect(wrap.locator('.dots')).toBeHidden();
	// brands stay inside the card as a footer on desktop, and the role line shows
	await expect(wrap.locator('.border-t')).toBeVisible();
	await expect(page.locator('#work .dot-solo')).toBeVisible();
});

test('my story counts up to the real numbers after a reload partway through', async ({ page }) => {
	const story = page.locator('.story-wrap');
	const scrollToProgress = (frac: number) =>
		story.evaluate((w, f) => {
			const total = (w as HTMLElement).offsetHeight - window.innerHeight;
			const top = w.getBoundingClientRect().top + window.scrollY;
			window.scrollTo({ top: top + f * total, behavior: 'instant' }); // not the page's smooth scroll
		}, frac);

	for (const size of [
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 }
	]) {
		await page.setViewportSize(size);
		await page.goto('/');
		for (const reloadAt of [0.05, 0.5, 0.8]) {
			// the numbers are only final before the script takes over, so wait until it has
			await expect(story.locator('.armed')).toBeVisible();
			await scrollToProgress(reloadAt);
			await page.reload();
			await expect(story.locator('.armed')).toBeVisible();
			await expect(story).toBeInViewport(); // the browser put the scroll position back

			await scrollToProgress(1);
			await expect(story.locator('.ms-num > [aria-hidden]:first-child')).toHaveText([
				'12',
				'19',
				'5',
				'2026'
			]);
			// and the row stops with the last milestone on screen, not slid past it
			await expect(story.locator('.ms').last()).toBeInViewport({ ratio: 1 });
		}
	}
});

test('contact email CTA renders and resume CTA points at the resume page', async ({ page }) => {
	await page.goto('/');

	// giant mail CTA points at the real address
	await expect(page.locator('.mega-mail')).toHaveAttribute('href', 'mailto:david@simmerman.tech');

	// contact band fills the final screen and links to /resume
	await expect(page.locator('#contact').getByRole('link', { name: /Resume/ })).toHaveAttribute(
		'href',
		'/resume'
	);
});
