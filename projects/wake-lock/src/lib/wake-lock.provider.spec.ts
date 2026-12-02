import { TestBed } from '@angular/core/testing';

import { provideWakeLock } from './wake-lock.provider';
import { WAKE_LOCK_CONFIG } from './wake-lock.token';


describe('provideWakeLock', () => {

  it('should default reacquireOnVisible to true without provideWakeLock()', () => {
    // GIVEN
    TestBed.configureTestingModule({});

    // WHEN
    const config = TestBed.inject(WAKE_LOCK_CONFIG);

    // THEN
    expect(config).toEqual({ reacquireOnVisible: true });
  });

  it('should default reacquireOnVisible to true with an empty config', () => {
    // GIVEN
    TestBed.configureTestingModule({ providers: [provideWakeLock()] });

    // WHEN
    const config = TestBed.inject(WAKE_LOCK_CONFIG);

    // THEN
    expect(config).toEqual({ reacquireOnVisible: true });
  });

  it('should keep the given options', () => {
    // GIVEN
    TestBed.configureTestingModule({ providers: [provideWakeLock({ reacquireOnVisible: false })] });

    // WHEN
    const config = TestBed.inject(WAKE_LOCK_CONFIG);

    // THEN
    expect(config).toEqual({ reacquireOnVisible: false });
  });

});
