# @ashetm/ng-wake-lock

[![npm version](https://img.shields.io/npm/v/@ashetm/ng-wake-lock.svg)](https://www.npmjs.com/package/@ashetm/ng-wake-lock)
[![npm downloads](https://img.shields.io/npm/dm/@ashetm/ng-wake-lock.svg)](https://www.npmjs.com/package/@ashetm/ng-wake-lock)

``@ashetm/ng-wake-lock`` keeps the screen on in Angular with the [Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API): a service, an ``inject`` function and a directive, with signals, safe during server-side rendering.

Useful for videos, recipes, presentations, maps, video calls, games: any page the user watches without touching it.

## Compatibility Table

| Angular Version     | @ashetm/ng-wake-lock Version | Support |
|---------------------|------------------------------|---------|
| Angular 20.x and +  | @ashetm/ng-wake-lock 20.x    | ✅      |

The version follows the Angular version it starts from: **20.x** supports Angular 20 and above.

## Browser support

Chrome and Edge 84+, Safari 16.4+, Firefox 126+ ([caniuse](https://caniuse.com/wake-lock)).

* The API only exists in a secure context: **HTTPS**, or ``localhost`` during development.
* The browser releases the lock when the page is hidden (other tab, minimized window, locked device): see [``reacquireOnVisible``](#providewakelock).
* A request can fail (battery saver, permission policy, page hidden): the error is in the ``error`` signal, nothing is thrown.

Where the API is missing, ``isSupported()`` is ``false`` and requests do nothing.

## Install

```bash
npm install @ashetm/ng-wake-lock
```

## Usage

### The directive

```ts
import { Component, signal } from '@angular/core';
import { WakeLockDirective } from '@ashetm/ng-wake-lock';

@Component({
  selector: 'app-player',
  imports: [WakeLockDirective],
  template: `
    <!-- the screen stays on while this element is displayed -->
    <video ashetmWakeLock src="movie.mp4"></video>

    <!-- only while it plays -->
    <video [ashetmWakeLock]="playing()" (play)="playing.set(true)" (pause)="playing.set(false)"></video>
  `
})
export class PlayerComponent {
  readonly playing = signal(false);
}
```

The lock is released when the input becomes ``false`` or the element is destroyed.

### The signals

```ts
import { Component } from '@angular/core';
import { injectWakeLock } from '@ashetm/ng-wake-lock';

@Component({
  selector: 'app-recipe',
  template: `
    @if (wakeLock.isSupported()) {
      <button (click)="toggle()">{{ wakeLock.isLocked() ? 'Let the screen sleep' : 'Keep the screen on' }}</button>
    }
    @if (wakeLock.error(); as error) { <p>{{ error.message }}</p> }
  `
})
export class RecipeComponent {

  readonly wakeLock = injectWakeLock();

  toggle(): void {
    void (this.wakeLock.isLocked() ? this.wakeLock.release() : this.wakeLock.request());
  }

}
```

The request of ``injectWakeLock()`` is released automatically when the component is destroyed.

## API

### provideWakeLock

```ts
provideWakeLock(config?: WakeLockConfig): EnvironmentProviders

interface WakeLockConfig {
  reacquireOnVisible?: boolean;  // default true
}
```

Optional: without it, the defaults apply.

* ``reacquireOnVisible``: request the lock again when the page becomes visible again, if it's still requested (the browser releases it when the page is hidden).

```ts
bootstrapApplication(AppComponent, {
  providers: [provideWakeLock({ reacquireOnVisible: false })]
});
```

### WakeLockService

One lock for the whole application, shared by every caller.

| Member          | Type                          | Description                                                            |
|-----------------|-------------------------------|------------------------------------------------------------------------|
| ``isSupported`` | ``Signal<boolean>``           | whether the browser has the API (``false`` during server-side rendering) |
| ``isLocked``    | ``Signal<boolean>``           | whether the screen is kept on                                          |
| ``status``      | ``Signal<WakeLockStatus>``    | ``'unsupported'``, ``'released'``, ``'pending'`` or ``'locked'``       |
| ``error``       | ``Signal<Error \| null>``     | the error of the last failed request, ``null`` after a successful one |
| ``request()``   | ``Promise<boolean>``          | asks to keep the screen on; resolves whether it is; never throws       |
| ``release()``   | ``Promise<void>``             | releases one ``request()``                                             |

Requests are counted: each ``request()`` must be matched by a ``release()``, and the lock is released when none is left. A failed request still counts, so that the lock is tried again when the page becomes visible.

Prefer ``injectWakeLock()`` or the directive: they count each caller once and release it when it's destroyed.

### injectWakeLock

```ts
injectWakeLock(options?: { injector?: Injector, when?: () => boolean }): WakeLockRef

// WakeLockRef
request(options?: { autoRelease?: number }): Promise<boolean>
```

The same signals, ``request()`` and ``release()`` as ``WakeLockService``, for one caller:

* calling ``request()`` again before ``release()`` counts once
* its request is released when the caller (component, directive, service) or the given ``injector`` is destroyed
* ``when``: requests while ``when()`` is ``true``, releases when it becomes ``false`` (read in an effect, so a signal works)
* ``request({ autoRelease })``: releases this request after the delay, in milliseconds; a new ``request()`` restarts it, ``release()`` clears it

```ts
readonly playing = signal(false);
readonly wakeLock = injectWakeLock({ when: () => this.playing() });

// or by hand, for 30 minutes at most
await this.wakeLock.request({ autoRelease: 30 * 60_000 });
```

Must be called in an injection context, unless an ``injector`` is given.

### WakeLockDirective

```html
<div ashetmWakeLock></div>
<div [ashetmWakeLock]="condition"></div>
<div ashetmWakeLock #lock="ashetmWakeLock">{{ lock.wakeLock.isLocked() }}</div>
```

| Input              | Type        | Default  | Description                                 |
|--------------------|-------------|----------|---------------------------------------------|
| ``ashetmWakeLock`` | ``boolean`` | ``true`` | ``true`` keeps the screen on, ``false`` releases it |
| ``ashetmWakeLockAutoRelease`` | ``number`` | none | releases after this delay (milliseconds), restarted each time ``ashetmWakeLock`` becomes ``true`` |

Exported as ``ashetmWakeLock``, with its ``wakeLock: WakeLockRef``.

## Testing

`@ashetm/ng-wake-lock/testing` replaces the browser API with a fake, so your specs don't need a real wake lock.

```ts
import { WakeLockTestingController, provideWakeLockTesting } from '@ashetm/ng-wake-lock/testing';

TestBed.configureTestingModule({ providers: [provideWakeLockTesting()] });
const controller = TestBed.inject(WakeLockTestingController);
```

| API | Description |
| --- | --- |
| `provideWakeLockTesting({ supported?, error? })` | The fake browser API. `supported: false`: a browser without it. `error`: every request fails with it |
| `controller.active` | Whether the fake browser holds a lock |
| `controller.requests` | How many lock requests the browser received |
| `controller.release()` | The browser releases the lock itself (e.g. battery saver) |
| `controller.fail(error)` | The next requests fail with `error`, until `fail(null)` |
| `controller.setVisibility(state)` | The page becomes `'hidden'` or `'visible'` |

## Server-side rendering

Nothing runs on the server: ``isSupported()`` is ``false``, ``status()`` is ``'unsupported'`` and ``request()`` resolves ``false``. The lock is requested once the page runs in the browser.

## Sample

Live demo: https://npm-ng-wake-lock.netlify.app/

A sample app shows the three ways to keep the screen on: by hand, with `when`, and with the directive. From the repository root:

```bash
npx ng build wake-lock
npx ng serve sample-wake-lock
```

## Issue

LOOKING FOR MAINTAINER OR IF THERE IS AN ISSUE OR ANY IDEA TO ADD. PLEASE CREATE ISSUE IN GITHUB REPOSITORY.
