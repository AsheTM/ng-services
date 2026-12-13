import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideWakeLock } from '@ashetm/ng-wake-lock';

import { AppComponent } from './app/app.component';


bootstrapApplication(AppComponent, {
  providers: [provideZonelessChangeDetection(), provideWakeLock()]
}).catch((error: unknown) => console.error(error));
