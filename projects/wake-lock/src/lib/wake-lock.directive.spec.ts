import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WAKE_LOCK_API } from './wake-lock.api';
import { WakeLockDirective } from './wake-lock.directive';
import { WakeLockMock } from './wake-lock.mock';
import { WakeLockService } from './wake-lock.service';


@Component({
  imports: [WakeLockDirective],
  template: `
    @if (shown()) {
      <div [ashetmWakeLock]="enabled()"></div>
    }
    <span ashetmWakeLock #ref="ashetmWakeLock">{{ ref.wakeLock.isLocked() }}</span>
  `
})
class TestComponent {
  readonly shown: WritableSignal<boolean> = signal(true);
  readonly enabled: WritableSignal<boolean> = signal(true);
}

@Component({
  imports: [WakeLockDirective],
  template: `<div [ashetmWakeLock]="enabled()"></div>`
})
class SingleComponent {
  readonly enabled: WritableSignal<boolean> = signal(true);
}

@Component({
  imports: [WakeLockDirective],
  template: `<div ashetmWakeLock [ashetmWakeLockAutoRelease]="50"></div>`
})
class AutoReleaseComponent {}

describe('WakeLockDirective', () => {

  let api: WakeLockMock;

  async function settle<T>(fixture: ComponentFixture<T>): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));
    fixture.detectChanges();
  }

  beforeEach(() => {
    api = new WakeLockMock();
    TestBed.configureTestingModule({ providers: [{ provide: WAKE_LOCK_API, useValue: api }] });
  });

  it('should lock with the bare attribute', async () => {
    // GIVEN
    const fixture = TestBed.createComponent(TestComponent);

    // WHEN
    await settle(fixture);

    // THEN
    expect(TestBed.inject(WakeLockService).isLocked()).toBeTrue();
    expect(fixture.nativeElement.querySelector('span').textContent).toBe('true');
  });

  it('should release when the input becomes false', async () => {
    // GIVEN
    const fixture = TestBed.createComponent(SingleComponent);

    await settle(fixture);

    // WHEN
    fixture.componentInstance.enabled.set(false);
    await settle(fixture);

    // THEN
    expect(TestBed.inject(WakeLockService).isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

  it('should lock again when the input becomes true again', async () => {
    // GIVEN
    const fixture = TestBed.createComponent(SingleComponent);

    await settle(fixture);
    fixture.componentInstance.enabled.set(false);
    await settle(fixture);

    // WHEN
    fixture.componentInstance.enabled.set(true);
    await settle(fixture);

    // THEN
    expect(TestBed.inject(WakeLockService).isLocked()).toBeTrue();
  });

  it('should release its share when its element is destroyed', async () => {
    // GIVEN
    const fixture = TestBed.createComponent(SingleComponent);

    await settle(fixture);

    // WHEN
    fixture.destroy();
    await new Promise((resolve: (value: unknown) => void) => setTimeout(resolve));

    // THEN
    expect(TestBed.inject(WakeLockService).isLocked()).toBeFalse();
  });

  it('should keep the lock while another element requests it', async () => {
    // GIVEN
    const fixture = TestBed.createComponent(TestComponent);

    await settle(fixture);

    // WHEN
    fixture.componentInstance.shown.set(false);
    await settle(fixture);

    // THEN
    expect(TestBed.inject(WakeLockService).isLocked()).toBeTrue();
    expect(api.sentinels.length).toBe(1);
  });

  it('should release after ashetmWakeLockAutoRelease', async () => {
    // GIVEN
    const fixture: ComponentFixture<AutoReleaseComponent> = TestBed.createComponent(AutoReleaseComponent);
    const service: WakeLockService = TestBed.inject(WakeLockService);
    // no whenStable(): it would wait for the autoRelease timer too
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));

    // THEN
    expect(service.isLocked()).toBeTrue();

    // WHEN
    await new Promise((resolve) => setTimeout(resolve, 100));

    // THEN
    expect(service.isLocked()).toBeFalse();
    expect(api.active.length).toBe(0);
  });

});
