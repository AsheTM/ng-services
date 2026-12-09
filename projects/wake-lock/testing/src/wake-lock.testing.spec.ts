import { TestBed } from '@angular/core/testing';
import { WakeLockService, provideWakeLock } from '@ashetm/ng-wake-lock';

import { WakeLockTestingController, provideWakeLockTesting } from './wake-lock.testing';


describe('provideWakeLockTesting', () => {
  let service: WakeLockService;
  let controller: WakeLockTestingController;

  function setup(options?: Parameters<typeof provideWakeLockTesting>[0]): void {
    TestBed.configureTestingModule({ providers: [provideWakeLock(), provideWakeLockTesting(options)] });
    service = TestBed.inject(WakeLockService);
    controller = TestBed.inject(WakeLockTestingController);
  }

  it('should lock and release with the fake browser', async () => {
    // GIVEN
    setup();

    // WHEN
    const locked: boolean = await service.request();

    // THEN
    expect(locked).toBeTrue();
    expect(service.status()).toBe('locked');
    expect(controller.active).toBeTrue();
    expect(controller.requests).toBe(1);

    // WHEN
    await service.release();

    // THEN
    expect(controller.active).toBeFalse();
  });

  it('should be unsupported with supported: false', () => {
    // GIVEN
    // WHEN
    setup({ supported: false });

    // THEN
    expect(service.status()).toBe('unsupported');
  });

  it('should fail with the given error, until fail(null)', async () => {
    // GIVEN
    const error: Error = new Error('NotAllowedError');
    setup({ error });

    // WHEN
    const locked: boolean = await service.request();

    // THEN
    expect(locked).toBeFalse();
    expect(service.error()).toBe(error);

    // WHEN
    controller.fail(null);
    await service.release();

    // THEN
    expect(await service.request()).toBeTrue();
  });

  it('should simulate the browser releasing the lock, and lock again when the page is visible', async () => {
    // GIVEN
    setup();
    await service.request();

    // WHEN
    controller.setVisibility('hidden');
    await controller.release();

    // THEN
    expect(service.status()).toBe('released');

    // WHEN
    controller.setVisibility('visible');
    await new Promise((resolve) => setTimeout(resolve));

    // THEN
    expect(service.status()).toBe('locked');
    expect(controller.requests).toBe(2);
  });
});
