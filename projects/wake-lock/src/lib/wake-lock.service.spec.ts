import { TestBed } from '@angular/core/testing';

import { WAKE_LOCK_API } from './wake-lock.api';
import { setVisibilityMock, WakeLockMock } from './wake-lock.mock';
import { provideWakeLock } from './wake-lock.provider';
import { WakeLockService } from './wake-lock.service';
import { WakeLockConfig } from './wake-lock.type';


describe('WakeLockService', () => {

  let api: WakeLockMock;
  let restoreVisibility: () => void = () => undefined;

  function setUp(config?: WakeLockConfig, wakeLock: WakeLockMock | null = api): WakeLockService {
    TestBed.configureTestingModule({
      providers: [
        provideWakeLock(config),
        { provide: WAKE_LOCK_API, useValue: wakeLock }
      ]
    });

    return TestBed.inject(WakeLockService);
  }

  beforeEach(() => api = new WakeLockMock());

  afterEach(() => restoreVisibility());

  describe('without the API (old browser, server-side rendering)', () => {

    it('should be unsupported', async () => {
      // GIVEN
      const service = setUp(undefined, null);

      // WHEN
      const locked = await service.request();

      // THEN
      expect(locked).toBeFalse();
      expect(service.isSupported()).toBeFalse();
      expect(service.isLocked()).toBeFalse();
      expect(service.status()).toBe('unsupported');
    });

    it('should do nothing on release()', async () => {
      // GIVEN
      const service = setUp(undefined, null);

      // WHEN
      await service.release();

      // THEN
      expect(service.status()).toBe('unsupported');
    });

  });

  it('should start released', () => {
    // GIVEN
    const service = setUp();

    // THEN
    expect(service.isSupported()).toBeTrue();
    expect(service.isLocked()).toBeFalse();
    expect(service.status()).toBe('released');
    expect(service.error()).toBeNull();
  });

  it('should lock the screen on request()', async () => {
    // GIVEN
    const service = setUp();

    // WHEN
    const request = service.request();

    // THEN
    expect(service.status()).toBe('pending');
    expect(await request).toBeTrue();
    expect(service.isLocked()).toBeTrue();
    expect(service.status()).toBe('locked');
    expect(api.active.length).toBe(1);
  });

  it('should release the screen on release()', async () => {
    // GIVEN
    const service = setUp();

    await service.request();

    // WHEN
    await service.release();

    // THEN
    expect(service.isLocked()).toBeFalse();
    expect(service.status()).toBe('released');
    expect(api.active.length).toBe(0);
  });

  it('should share one lock between requests and release it after the last release()', async () => {
    // GIVEN
    const service = setUp();

    await Promise.all([service.request(), service.request()]);
    await service.request();

    // WHEN
    await service.release();
    await service.release();

    // THEN
    expect(api.sentinels.length).toBe(1);
    expect(service.isLocked()).toBeTrue();

    // WHEN
    await service.release();

    // THEN
    expect(service.isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

  it('should ignore release() without request()', async () => {
    // GIVEN
    const service = setUp();

    await service.release();

    // WHEN
    await service.request();

    // THEN
    expect(service.isLocked()).toBeTrue();
  });

  it('should keep the error of a failed request, without throwing', async () => {
    // GIVEN
    const service = setUp();
    const error = new DOMException('The page is not visible', 'NotAllowedError');

    api.error = error;

    // WHEN
    const locked = await service.request();

    // THEN
    expect(locked).toBeFalse();
    expect(service.error()).toBe(error);
    expect(service.status()).toBe('released');
  });

  it('should clear the error after a successful request', async () => {
    // GIVEN
    const service = setUp();

    api.error = new Error('failed');
    await service.request();
    api.error = null;

    // WHEN
    await service.request();

    // THEN
    expect(service.error()).toBeNull();
    expect(service.isLocked()).toBeTrue();
  });

  it('should follow a release by the browser', async () => {
    // GIVEN
    const service = setUp();

    await service.request();

    // WHEN
    await api.sentinels[0].release();

    // THEN
    expect(service.isLocked()).toBeFalse();
    expect(service.status()).toBe('released');
  });

  it('should release the lock when release() comes while the request is pending', async () => {
    // GIVEN
    const service = setUp();
    const request = service.request();

    // WHEN
    await service.release();

    // THEN
    expect(await request).toBeFalse();
    expect(service.status()).toBe('released');
    expect(api.active.length).toBe(0);
  });

  describe('when the page becomes visible again', () => {

    it('should lock again while requested', async () => {
      // GIVEN
      const service = setUp();

      await service.request();
      await api.sentinels[0].release();

      // WHEN
      restoreVisibility = setVisibilityMock('visible');
      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

      // THEN
      expect(api.sentinels.length).toBe(2);
      expect(service.isLocked()).toBeTrue();
    });

    it('should lock again after a failed request', async () => {
      // GIVEN
      const service = setUp();

      api.error = new Error('hidden');
      await service.request();
      api.error = null;

      // WHEN
      restoreVisibility = setVisibilityMock('visible');
      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

      // THEN
      expect(service.isLocked()).toBeTrue();
    });

    it('should not lock again without request', async () => {
      // GIVEN
      const service = setUp();

      await service.request();
      await service.release();

      // WHEN
      restoreVisibility = setVisibilityMock('visible');
      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

      // THEN
      expect(api.sentinels.length).toBe(1);
      expect(service.isLocked()).toBeFalse();
    });

    it('should not lock again with reacquireOnVisible false', async () => {
      // GIVEN
      const service = setUp({ reacquireOnVisible: false });

      await service.request();
      await api.sentinels[0].release();

      // WHEN
      restoreVisibility = setVisibilityMock('visible');
      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

      // THEN
      expect(api.sentinels.length).toBe(1);
      expect(service.isLocked()).toBeFalse();
    });

    it('should not lock while the page is hidden', async () => {
      // GIVEN
      const service = setUp();

      await service.request();
      await api.sentinels[0].release();

      // WHEN
      restoreVisibility = setVisibilityMock('hidden');
      await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

      // THEN
      expect(api.sentinels.length).toBe(1);
      expect(service.isLocked()).toBeFalse();
    });

  });

  it('should release the lock and stop listening when destroyed', async () => {
    // GIVEN
    const service = setUp();

    await service.request();

    // WHEN
    TestBed.resetTestingModule();
    await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));
    restoreVisibility = setVisibilityMock('visible');
    await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

    // THEN
    expect(api.active.length).toBe(0);
    expect(api.sentinels.length).toBe(1);
  });

});
