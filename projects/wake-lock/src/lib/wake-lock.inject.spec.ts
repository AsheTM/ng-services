import { createEnvironmentInjector, EnvironmentInjector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { WAKE_LOCK_API } from './wake-lock.api';
import { injectWakeLock } from './wake-lock.inject';
import { WakeLockMock } from './wake-lock.mock';
import { provideWakeLock } from './wake-lock.provider';
import { WakeLockService } from './wake-lock.service';


describe('injectWakeLock', () => {

  let api: WakeLockMock;

  function createInjector(): EnvironmentInjector {
    return createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
  }

  beforeEach(() => {
    api = new WakeLockMock();
    TestBed.configureTestingModule({ providers: [{ provide: WAKE_LOCK_API, useValue: api }] });
  });

  it('should throw outside an injection context without injector', () => {
    // THEN
    expect(() => injectWakeLock()).toThrowError(/injection context/);
  });

  it('should work in an injection context', async () => {
    // GIVEN
    const wakeLock = TestBed.runInInjectionContext(() => injectWakeLock());

    // WHEN
    const locked = await wakeLock.request();

    // THEN
    expect(locked).toBeTrue();
    expect(wakeLock.isLocked()).toBeTrue();
    expect(wakeLock.status()).toBe('locked');
    expect(wakeLock.isSupported()).toBeTrue();
    expect(wakeLock.error()).toBeNull();
  });

  it('should share the signals of WakeLockService', () => {
    // GIVEN
    const wakeLock = injectWakeLock({ injector: createInjector() });
    const service = TestBed.inject(WakeLockService);

    // THEN
    expect(wakeLock.isLocked).toBe(service.isLocked);
    expect(wakeLock.status).toBe(service.status);
  });

  it('should count repeated requests of one caller once', async () => {
    // GIVEN
    const wakeLock = injectWakeLock({ injector: createInjector() });

    await wakeLock.request();
    await wakeLock.request();

    // WHEN
    await wakeLock.release();

    // THEN
    expect(wakeLock.isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

  it('should request the lock again after it was lost, still counted once', async () => {
    // GIVEN
    TestBed.configureTestingModule({ providers: [provideWakeLock({ reacquireOnVisible: false })] });
    const wakeLock = injectWakeLock({ injector: createInjector() });

    await wakeLock.request();
    await api.sentinels[0].release();

    // WHEN
    const locked = await wakeLock.request();

    // THEN
    expect(locked).toBeTrue();
    expect(wakeLock.isLocked()).toBeTrue();
    expect(api.sentinels.length).toBe(2);

    // WHEN
    await wakeLock.release();

    // THEN
    expect(wakeLock.isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

  it('should request the lock again after a failed request', async () => {
    // GIVEN
    const wakeLock = injectWakeLock({ injector: createInjector() });

    api.error = new Error('failed');
    await wakeLock.request();
    api.error = null;

    // WHEN
    const locked = await wakeLock.request();

    // THEN
    expect(locked).toBeTrue();
    expect(api.sentinels.length).toBe(1);
  });

  it('should return false on a repeated request without the API', async () => {
    // GIVEN
    TestBed.overrideProvider(WAKE_LOCK_API, { useValue: null });
    const wakeLock = injectWakeLock({ injector: createInjector() });

    await wakeLock.request();

    // WHEN
    const locked = await wakeLock.request();

    // THEN
    expect(locked).toBeFalse();
  });

  it('should keep the lock while another caller still requests it', async () => {
    // GIVEN
    const first = injectWakeLock({ injector: createInjector() });
    const second = injectWakeLock({ injector: createInjector() });

    await first.request();
    await second.request();

    // WHEN
    await first.release();
    await first.release();

    // THEN
    expect(second.isLocked()).toBeTrue();
  });

  it('should release when the caller is destroyed', async () => {
    // GIVEN
    const injector = createInjector();
    const wakeLock = injectWakeLock({ injector });

    await wakeLock.request();

    // WHEN
    injector.destroy();
    await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

    // THEN
    expect(wakeLock.isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

  it('should request while when() is true and release when it becomes false', async () => {
    // GIVEN
    const playing = signal(false);
    const wakeLock = injectWakeLock({ injector: createInjector(), when: () => playing() });
    TestBed.tick();

    // THEN
    expect(api.active.length).toBe(0);

    // WHEN
    playing.set(true);
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));

    // THEN
    expect(wakeLock.isLocked()).toBeTrue();

    // WHEN
    playing.set(false);
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));

    // THEN
    expect(wakeLock.isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

});
