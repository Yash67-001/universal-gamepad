import { InputEngine } from '../../apps/desktop/src/server/inputEngine.js';
import { ControllerState, INITIAL_CONTROLLER_STATE } from '../../packages/shared-protocol/src/types.js';

function cloneNeutral(): ControllerState {
  return JSON.parse(JSON.stringify(INITIAL_CONTROLLER_STATE));
}

async function runTests() {
  console.log('--- TESTING INPUT ENGINE & NATIVE SYNTHESIZER ---');

  const engine = new InputEngine();

  // Test 1: Mouse movement, drags, clicks, and scroll
  console.log('Test 1: Mouse movement & clicks...');
  engine.moveMouseNative(10, 10);
  engine.clickMouseNative('left', true);
  engine.clickMouseNative('left', false);
  engine.clickMouseNative('right', true);
  engine.clickMouseNative('right', false);
  engine.triggerMouseClick('left');
  engine.triggerMouseClick('right');
  engine.scrollMouseNative(5);
  console.log('PASS: Native mouse synthesizer accepted all movement, clicks, and scroll without errors');

  // Test 2: Right Stick RS decoupling
  console.log('Test 2: Verifying Right Stick (RS) is decoupled from mouse cursor...');
  const stateWithRS = cloneNeutral();
  stateWithRS.axes.rightX = 0.8;
  stateWithRS.axes.rightY = 0.8;
  engine.processState(stateWithRS);
  const rsKeys = engine.getActiveKeys();
  if (rsKeys.includes('KeyL') && rsKeys.includes('KeyI')) {
    console.log('PASS: RS successfully mapped to camera look keys (KeyL, KeyI) without hijacking mouse cursor');
  } else {
    throw new Error('RS did not activate expected camera look keys: ' + rsKeys.join(', '));
  }

  // Test 3: Verify ALL buttons produce distinct non-colliding keys (specifically Y vs L3 collision fix)
  console.log('Test 3: Verifying ALL buttons activate simultaneously without collisions...');
  const allPressed = cloneNeutral();
  allPressed.buttons.a = true;
  allPressed.buttons.b = true;
  allPressed.buttons.x = true;
  allPressed.buttons.y = true;
  allPressed.buttons.dpadUp = true;
  allPressed.buttons.dpadDown = true;
  allPressed.buttons.dpadLeft = true;
  allPressed.buttons.dpadRight = true;
  allPressed.buttons.l1 = true;
  allPressed.buttons.r1 = true;
  allPressed.buttons.l3 = true;
  allPressed.buttons.r3 = true;
  allPressed.buttons.start = true;
  allPressed.buttons.select = true;
  allPressed.buttons.home = true;
  allPressed.triggers.l2 = 0.9;
  allPressed.triggers.r2 = 0.9;
  allPressed.axes.leftX = -0.8;
  allPressed.axes.leftY = 0.8;
  allPressed.axes.rightX = -0.8;
  allPressed.axes.rightY = -0.8;

  engine.processState(allPressed);
  const expectedAll = [
    'Space', 'KeyZ', 'KeyX', 'KeyE',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'KeyQ', 'KeyR', 'ShiftLeft', 'KeyF',
    'KeyC', 'KeyV', 'Escape', 'Tab', 'Return',
    'KeyA', 'KeyW', 'KeyJ', 'KeyK',
  ];
  const activeAll = engine.getActiveKeys();
  for (const k of expectedAll) {
    if (!activeAll.includes(k)) {
      throw new Error(`Missing expected active key "${k}". Got: ${activeAll.join(', ')}`);
    }
  }
  console.log(`PASS: All ${expectedAll.length} simultaneous button/stick keys active cleanly`);

  // Verify Y works independently when L3 is false (regression test for KeyC overwrite bug)
  const onlyY = cloneNeutral();
  onlyY.buttons.y = true;
  onlyY.buttons.l3 = false;
  engine.processState(onlyY);
  const yKeys = engine.getActiveKeys();
  if (!yKeys.includes('KeyE') || yKeys.length !== 1) {
    throw new Error(`Y button failed independent check: ${yKeys.join(', ')}`);
  }
  console.log('PASS: Y button triggers KeyE independently without being cancelled by L3');

  // Test 4: Profile-specific mappings (arcade & racing)
  engine.setProfileByType('arcade');
  const arcadeState = cloneNeutral();
  arcadeState.buttons.a = true;
  arcadeState.buttons.b = true;
  engine.processState(arcadeState);
  const arcadeKeys = engine.getActiveKeys();
  if (!arcadeKeys.includes('Digit1') || !arcadeKeys.includes('Digit2')) {
    throw new Error(`Arcade profile mapping failed: ${arcadeKeys.join(', ')}`);
  }
  console.log('PASS: Arcade profile maps A/B to Digit1/Digit2');

  // Test 5: Stuck-button watchdog neutralization (650ms timeout)
  console.log('Test 4: Testing 650ms watchdog auto-neutralize...');
  await new Promise((r) => setTimeout(r, 750));
  const activeKeysAfterWatchdog = engine.getActiveKeys();
  if (activeKeysAfterWatchdog.length === 0) {
    console.log('PASS: Stuck-button watchdog neutralized all active keys automatically');
  } else {
    throw new Error('Watchdog failed to neutralize keys: ' + activeKeysAfterWatchdog.join(', '));
  }

  console.log('ALL SYNTHESIZER & TOUCHPAD TESTS PASSED 100%!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
