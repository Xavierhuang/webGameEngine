// The islands are centred at x = 0, 12, 24, 36 and extend five units
// either way. Run three units past the centre before jumping. Wall time
// is unreliable when software WebGL renders below the physics frame cap.
export async function jumpToSkyStep(page, stepNumber) {
  const takeoffX = (stepNumber - 1) * 12 + 3;
  await page.waitForFunction((target) => {
    const state = document.querySelector('[data-testid="game-runtime-state"]')?.dataset;
    if (state?.outcomeState === 'lost') throw Error('Fell before takeoff');
    return state?.onRaisedPlatform === 'true' && Number(state.playerX) >= target;
  }, takeoffX, { timeout: 10000 });
  await page.keyboard.press('Space', { delay: 150 });
}
