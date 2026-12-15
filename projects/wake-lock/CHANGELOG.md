# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [20.2.1] - 2026-12-15

### Changed

- `homepage` points to the live demo, https://npm-ng-wake-lock.netlify.app/, also linked in the README ([#265](https://github.com/AsheTM/ng-services/issues/265)).

## [20.2.0] - 2026-12-11

### Added

- `injectWakeLock({ when })`: requests while `when()` is `true`, releases when it becomes `false` ([#248](https://github.com/AsheTM/ng-services/issues/248)).
- `request({ autoRelease })`: releases the request after a delay, in milliseconds ([#249](https://github.com/AsheTM/ng-services/issues/249)).
- `[ashetmWakeLockAutoRelease]` input on the directive ([#250](https://github.com/AsheTM/ng-services/issues/250)).

## [20.1.0] - 2026-12-09

### Added

- `@ashetm/ng-wake-lock/testing`: `provideWakeLockTesting()` and `WakeLockTestingController`, a fake Screen Wake Lock API for your specs ([#237](https://github.com/AsheTM/ng-services/issues/237)).

## [20.0.1] - 2026-12-06

### Fixed

- A repeated `request()` of `injectWakeLock()` or `[ashetmWakeLock]` requests the lock again when it was lost (released by the browser, or after a failed request), still counting the caller once ([#217](https://github.com/AsheTM/ng-services/issues/217)).
- Standard `repository` field in `package.json`: `npm publish` no longer rewrites it ([#218](https://github.com/AsheTM/ng-services/issues/218)).

---

## [20.0.0] - 2026-12-02

### Added

- First version, for Angular 20 and above ([#213](https://github.com/AsheTM/ng-services/issues/213)).
- ``provideWakeLock()``, ``WAKE_LOCK_CONFIG`` and the ``reacquireOnVisible`` option ([#208](https://github.com/AsheTM/ng-services/issues/208)).
- ``WakeLockService``: ``isSupported``, ``isLocked``, ``status`` and ``error`` signals, counted ``request()`` / ``release()``, lock requested again when the page becomes visible, safe during server-side rendering ([#209](https://github.com/AsheTM/ng-services/issues/209)).
- ``injectWakeLock()``: the wake lock for one caller, released when it's destroyed ([#210](https://github.com/AsheTM/ng-services/issues/210)).
- ``[ashetmWakeLock]`` directive ([#211](https://github.com/AsheTM/ng-services/issues/211)).
