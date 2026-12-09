import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { switchMap, take } from 'rxjs';
import { CodeInputComponent } from '@shared/components/code-input/code-input.component';
import { AlertComponent } from '@shared/components/alert/alert.component';
import {
  AppError, AuthData, CodeInputType, getSoleAccess
} from '@app/app.interfaces';
import { Router } from '@angular/router';
import { BackendService } from '@app/backend.service';
import { MainDataService } from '@shared/services/maindata/maindata.service';
import { AsyncPipe } from '@angular/common';
import { CustomtextPipe } from '@shared/pipes/customtext/customtext.pipe';
import { AssetService } from '@shared/services/asset.service';
import { BruteForceProtectionService } from '@app/brute-force-protection.service';

@Component({
  imports: [
    CodeInputComponent,
    AlertComponent,
    AsyncPipe,
    CustomtextPipe
  ],
  template: `
    <div class="form" role="main" [class.full-width]="inputType === 'keypad-symbols-alt'">
      @if (insecureContext()) {
        <tc-alert data-cy="login-insecure-context" level="error" [text]="insecureContextMessage"></tc-alert>
      }
      <tc-code-input [inputType]="inputType" [length]="length" [problemText]="problemText"
                     [disabled]="loading || insecureContext()"
                     (submitCode)="onSubmit($event)">
        @if (inputType !== 'keypad-symbols-alt') {
          <div class="intro-text">
            <h2>{{ 'login_codeInputTitle' | customtext:'login_codeInputTitle' | async }}</h2>
            <p>{{ 'Welche Symbole stehen auf deinem Zettel?' | customtext:'login_codeInputPrompt' | async }}</p>
          </div>
        }
      </tc-code-input>
    </div>
    <div class="illustration" role="region" [class.hidden]="inputType === 'keypad-symbols-alt'">
      @if (illustrationImageSrc){
        <img [src]="illustrationImageSrc" alt="Code input illustration">
      } @else {
        <div class="form"></div>
      }
    </div>
  `,
  styleUrl: 'code-login.component.scss',
  host: {
    '[class.alt-styling]': 'inputType === "keypad-symbols-alt"'
  }
})
export class CodeLoginComponent {
  inputType: CodeInputType = 'text-field';
  length: number | undefined; // only used for keypad input
  problemText = '';
  problemCode = 0;
  loading = false;
  protected illustrationImageSrc?: string;
  private bruteForceProtectionService = inject(BruteForceProtectionService);
  readonly insecureContext = toSignal(this.bruteForceProtectionService.isUnavailable$('person'),
                                      { initialValue: false });
  readonly insecureContextMessage = BruteForceProtectionService.insecureContextMessage;

  constructor(private router: Router, private bs: BackendService, private mds: MainDataService,
              public assetService: AssetService) {
    const authData = this.mds.getAuthData();
    this.inputType = authData?.viewSettings.codeInput?.type || 'text-field';
    this.length = authData?.viewSettings.codeInput?.length;
    this.assetService.assetSlots$.subscribe(() => {
      this.illustrationImageSrc = this.assetService.getAssetSrc('codeInputIllustration');
    });
  }

  protected onSubmit(code: string) {
    if (!code) return;
    this.loading = true;
    this.problemText = '';
    this.problemCode = 0;

    this.bruteForceProtectionService.isActive$('person')
      .pipe(
        take(1),
        switchMap(isActive => (isActive ?
          this.bruteForceProtectionService.createSession({ code }) :
          this.bs.codeLogin(code)))
      )
      .subscribe(this.loginObserver);
  }

  private loginObserver = {
    next: (authData: AuthData) => {
      this.mds.setAuthData(authData);
      const test = getSoleAccess(authData, 'test');
      if (test) {
        this.bs.startTest(test.id).subscribe(testId => {
          void this.router.navigate(['/t', testId]);
        });
      } else {
        void this.router.navigate(['/r']);
      }
    },
    error: (error: AppError) => {
      this.loading = false;
      this.problemCode = error.code || 777;
      if (error.code === 400) {
        this.problemText = 'Der Code ist leider nicht gültig. Bitte noch einmal versuchen';
      } else if (error.code === 429) {
        this.problemText = 'Zu viele Fehlversuche! Probieren Sie es zu einem späteren Zeitpunkt noch einmal.';
      } else {
        this.problemText = 'Problem bei der Anmeldung.';
        throw error;
      }
    }
  };
}
