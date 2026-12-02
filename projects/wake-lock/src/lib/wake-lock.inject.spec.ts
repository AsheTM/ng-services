import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { WAKE_LOCK_API } from './wake-lock.api';
import { injectWakeLock } from './wake-lock.inject';
import { WakeLockMock } from './wake-lock.mock';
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

});
